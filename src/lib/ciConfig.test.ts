import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Vitest runs from the repo root.
const read = (file: string) => readFileSync(path.resolve(file), "utf8");
// The public copy comes without this file.
const hasGitlabCi = existsSync(path.resolve(".gitlab-ci.yml"));
const pkg = JSON.parse(read("package.json")) as { version: string; scripts: Record<string, string> };

/** One top-level job of .gitlab-ci.yml, as text. */
function ciJob(name: string) {
  const [, rest] = read(".gitlab-ci.yml").split(`\n${name}:\n`);
  return rest.split(/\n(?=\S)/)[0];
}

describe("build and dev setup", () => {
  it("the dev server is not opened to the network", () => {
    expect(pkg.scripts.dev).not.toContain("--host");
  });

  it.skipIf(!hasGitlabCi)("the Dockerfile and both CI files use the same supported Node", () => {
    const versions = [
      ...read("Dockerfile").matchAll(/node:(\d+)/g),
      ...read(".gitlab-ci.yml").matchAll(/node:(\d+)/g),
      ...read(".github/workflows/pages.yml").matchAll(/node-version: (\d+)/g),
    ].map((match) => Number(match[1]));
    expect(versions).toHaveLength(4);
    expect(new Set(versions).size).toBe(1);
    expect(versions[0]).toBeGreaterThanOrEqual(24);
  });

  it("Vite is at a release with the dev server fixes", () => {
    const lock = JSON.parse(read("package-lock.json")) as { packages: Record<string, { version: string }> };
    const [major, minor, patch] = lock.packages["node_modules/vite"].version.split(".").map(Number);
    expect(major * 1_000_000 + minor * 1_000 + patch).toBeGreaterThanOrEqual(6_004_006);
  });

  it("the image follows the nginx stable branch instead of a fixed release", () => {
    expect(read("Dockerfile")).toMatch(/^FROM nginx:stable-alpine$/m);
  });

  it.skipIf(!hasGitlabCi)("the weekly rebuild runs the tests and only builds from main", () => {
    expect(ciJob("verify")).toContain("npm test");
    expect(ciJob("verify")).not.toContain("when: never");
    expect(ciJob("build")).toMatch(/"schedule" && \$CI_COMMIT_BRANCH != "main"'\n\s+when: never/);
  });

  it.skipIf(!hasGitlabCi).each([
    ["success_notification", "on_success"],
    ["failure_notification", "on_failure"],
  ])("%s runs on main and skips branches without the webhook address", (job, when) => {
    const rules = ciJob(job).split("\n  rules:\n")[1];
    expect(rules).toContain(`- if: '$WEBHOOK_URL || $CI_COMMIT_BRANCH == "main"'\n      when: ${when}`);
    expect(rules.match(/- if:/g)).toHaveLength(2);
  });

  it("the health check asks the IPv4 address nginx listens on", () => {
    expect(read("docker/nginx.conf")).toMatch(/^\s*listen 80;$/m);
    expect(read("docker-compose.yml")).toContain('"http://127.0.0.1/"');
  });
});

describe("scripts/image-destinations.sh", () => {
  it.each([
    ["push", "main", ["abc123", pkg.version, "latest"]],
    ["push", "dev", ["abc123", pkg.version, "dev"]],
    ["schedule", "main", ["latest", "DATE"]],
  ])("a %s on %s publishes the right tags", (source, branch, expected) => {
    const result = spawnSync("sh", ["scripts/image-destinations.sh"], {
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        CI_PIPELINE_SOURCE: source,
        CI_COMMIT_BRANCH: branch,
        CI_COMMIT_SHA: "abc123",
        CI_REGISTRY_IMAGE: "registry.example.com/game",
      },
    });
    expect(result.status).toBe(0);
    const matches = result.stdout.matchAll(/--destination registry\.example\.com\/game:(\S+)/g);
    const tags = [...matches].map((match) => match[1].replace(/^\d{4}-\d\d-\d\d$/, "DATE"));
    expect(tags).toEqual(expected);
  });
});

describe("scripts/registry-version-check.sh", () => {
  let bin = "";

  beforeAll(() => {
    bin = mkdtempSync(path.join(tmpdir(), "fake-curl-"));
    // Answers like `curl -w '\n%{http_code}'`; the status "down" is a failed connection.
    writeFileSync(
      path.join(bin, "curl"),
      `#!/bin/sh
case "$*" in
  */tags/*) body='{}'; status="$TAG_STATUS" ;;
  *) body="$LIST_BODY"; status="$LIST_STATUS" ;;
esac
[ "$status" = down ] && exit 7
printf '%s\\n%s' "$body" "$status"
`,
      { mode: 0o755 }
    );
  });

  afterAll(() => {
    rmSync(bin, { recursive: true, force: true });
  });

  const repos = '[{"id":12,"name":""}]';

  it.each([
    ["the tag is not found", "200", repos, "404", true],
    ["the project has no registry repository", "200", "[]", "", true],
    ["the tag exists", "200", repos, "200", false],
    ["the tag lookup is refused", "200", repos, "401", false],
    ["the tag lookup hits a server error", "200", repos, "500", false],
    ["the tag lookup cannot connect", "200", repos, "down", false],
    ["the repository list is refused", "403", "{}", "", false],
    ["the repository list cannot connect", "down", "", "", false],
    ["the repository list is not readable", "200", "<html>", "", false],
  ])("when %s", (_name, listStatus, listBody, tagStatus, free) => {
    const result = spawnSync("sh", ["scripts/registry-version-check.sh"], {
      encoding: "utf8",
      env: {
        PATH: `${bin}:${process.env.PATH}`,
        CI_API_V4_URL: "https://gitlab.example.com/api/v4",
        CI_PROJECT_ID: "1",
        CI_JOB_TOKEN: "made-up",
        LIST_STATUS: listStatus,
        LIST_BODY: listBody,
        TAG_STATUS: tagStatus,
      },
    });
    expect(result.status).toBe(free ? 0 : 1);
    expect(result.stdout.includes("is available")).toBe(free);
  });
});
