#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/../../.." && pwd)"
RSLINT_DIR="${REPO_DIR}/tools/rslint"
PATCH_DIR="${REPO_DIR}/pocs/rslint/patches"

if [ ! -d "${RSLINT_DIR}/.git" ] && [ ! -f "${RSLINT_DIR}/.git" ]; then
  echo "[error] rslint submodule is not initialized at ${RSLINT_DIR}" >&2
  echo "Run: git submodule update --init --recursive" >&2
  exit 1
fi

shopt -s nullglob
patches=("${PATCH_DIR}"/*.patch)
shopt -u nullglob

if [ ${#patches[@]} -eq 0 ]; then
  echo "[skip] no patches in ${PATCH_DIR}"
  exit 0
fi

for patch in "${patches[@]}"; do
  name="$(basename "${patch}")"

  if git -C "${RSLINT_DIR}" apply --reverse --check "${patch}" >/dev/null 2>&1; then
    echo "[skip] already applied: ${name}"
    continue
  fi

  git -C "${RSLINT_DIR}" apply "${patch}"
  echo "[apply] ${name}"
done
