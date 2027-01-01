#!/bin/sh
# Fail unless the package.json version tag is clearly free in the container registry.
# Free means: the project has no registry repository yet, or the tag lookup answers 404.
# Any other answer (auth error, server error, no connection) fails the job.
set -eu

version="$(node -p "require('./package.json').version")"
api="$CI_API_V4_URL/projects/$CI_PROJECT_ID/registry/repositories"

# Prints the response body, then the HTTP status on its own last line.
fetch() {
  curl -sS -w '\n%{http_code}' --header "JOB-TOKEN: $CI_JOB_TOKEN" "$1"
}

if ! response="$(fetch "$api")"; then
  echo "Could not reach the container registry API."
  exit 1
fi
status="$(printf '%s\n' "$response" | tail -n 1)"
body="$(printf '%s\n' "$response" | sed '$d')"
if [ "$status" != "200" ]; then
  echo "Could not list container registry repositories (HTTP $status)."
  exit 1
fi
if [ "$body" = "[]" ]; then
  echo "No container registry repository yet; release tag '$version' is available."
  exit 0
fi

repository_id="$(printf '%s' "$body" | grep -o '"id":[0-9]*' | head -n 1 | grep -o '[0-9]*' || true)"
if [ -z "$repository_id" ]; then
  echo "Could not read the container registry repository list."
  exit 1
fi

if ! response="$(fetch "$api/$repository_id/tags/$version")"; then
  echo "Could not reach the container registry API."
  exit 1
fi
status="$(printf '%s\n' "$response" | tail -n 1)"
case "$status" in
  404)
    echo "Container release tag '$version' is available."
    ;;
  200)
    echo "Container release tag '$version' already exists. Bump package.json before publishing another release image."
    exit 1
    ;;
  *)
    echo "Could not check container release tag '$version' (HTTP $status)."
    exit 1
    ;;
esac
