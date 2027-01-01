#!/bin/sh
# Print the kaniko --destination arguments for this pipeline.
# A push publishes the commit SHA, the package.json version and the branch tag.
# The weekly schedule rebuilds an already released version, so it must never touch
# a version tag: it publishes only `latest` and today's date.
# Runs in the kaniko image: busybox sh, no node.
set -eu

if [ "${CI_PIPELINE_SOURCE:-}" = "schedule" ]; then
  tags="latest $(date -u +%Y-%m-%d)"
else
  version="$(sed -n 's/^[[:space:]]*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' package.json | head -n 1)"
  if [ -z "$version" ]; then
    echo "package.json has no version" >&2
    exit 1
  fi
  tags="$CI_COMMIT_SHA $version"
  case "$CI_COMMIT_BRANCH" in
    main) tags="$tags latest" ;;
    dev) tags="$tags dev" ;;
  esac
fi

for tag in $tags; do
  printf '%s ' "--destination $CI_REGISTRY_IMAGE:$tag"
done
