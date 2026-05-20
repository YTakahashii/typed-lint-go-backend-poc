#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/../../.." && pwd)"
OXC_DIR="${REPO_DIR}/tools/oxc"
TSGOLINT_DIR="${REPO_DIR}/tools/tsgolint"
TSGO_DIR="${TSGOLINT_DIR}/typescript-go"
PATCH_DIR="${REPO_DIR}/pocs/oxlint/patches"

ensure_submodule() {
  local name="$1"
  local dir="$2"
  if [ ! -d "${dir}/.git" ] && [ ! -f "${dir}/.git" ]; then
    echo "[error] ${name} submodule is not initialized at ${dir}" >&2
    echo "Run: git submodule update --init tools/oxc tools/tsgolint" >&2
    exit 1
  fi
}

apply_patch_if_needed() {
  local target_dir="$1"
  local patch="$2"
  local name
  name="$(basename "${patch}")"

  if git -C "${target_dir}" apply --reverse --check "${patch}" >/dev/null 2>&1; then
    echo "[skip] already applied: ${name}"
    return
  fi

  git -C "${target_dir}" apply "${patch}"
  echo "[apply] ${name}"
}

apply_mail_patch_if_needed() {
  local target_dir="$1"
  local patch="$2"
  local name
  name="$(basename "${patch}")"

  if git -C "${target_dir}" apply --reverse --check "${patch}" >/dev/null 2>&1; then
    echo "[skip] already applied: typescript-go/${name}"
    return
  fi

  git -C "${target_dir}" am --3way --no-gpg-sign "${patch}"
  echo "[apply] typescript-go/${name}"
}

ensure_submodule "oxc" "${OXC_DIR}"
ensure_submodule "tsgolint" "${TSGOLINT_DIR}"

if [ ! -d "${TSGO_DIR}/.git" ] && [ ! -f "${TSGO_DIR}/.git" ]; then
  echo "[init] tsgolint/typescript-go"
  git -C "${TSGOLINT_DIR}" submodule update --init typescript-go
fi

shopt -s nullglob
for patch in "${TSGOLINT_DIR}"/patches/*.patch; do
  apply_mail_patch_if_needed "${TSGO_DIR}" "${patch}"
done

mkdir -p "${TSGOLINT_DIR}/internal/collections"
find "${TSGO_DIR}/internal/collections" -type f ! -name '*_test.go' -exec cp {} "${TSGOLINT_DIR}/internal/collections/" \;
gofmt -w "${TSGOLINT_DIR}/internal/collections"/*.go

for patch in "${PATCH_DIR}"/0001-*.patch; do
  apply_patch_if_needed "${OXC_DIR}" "${patch}"
done

for patch in "${PATCH_DIR}"/0002-*.patch; do
  apply_patch_if_needed "${TSGOLINT_DIR}" "${patch}"
done
shopt -u nullglob
