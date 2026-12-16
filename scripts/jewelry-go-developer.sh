#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
model='opencode-go/glm-5.3-flash'
agent='jewelry-developer'

if [[ "${1:-}" == '--check' && "$#" -eq 1 ]]; then
  printf '%s\n' "$model"
  exit 0
fi
if [[ "$#" -ne 1 || -z "$1" ]]; then
  printf 'Usage: bash scripts/jewelry-go-developer.sh "approved task brief"\n' >&2
  exit 64
fi
if command -v opencode >/dev/null 2>&1; then
  cli="$(command -v opencode)"
elif [[ -x "$HOME/.opencode/bin/opencode" ]]; then
  cli="$HOME/.opencode/bin/opencode"
else
  printf 'BLOCKED: OpenCode CLI not found. No alternative model was used.\n' >&2
  exit 69
fi
if [[ ! -f "$root/.opencode/agents/$agent.md" ]]; then
  printf 'BLOCKED: OpenCode Developer agent was not found.\n' >&2
  exit 66
fi
printf 'Developer model: %s\n' "$model" >&2
exec "$cli" run --dir "$root" --agent "$agent" --model "$model" "Implement this authorized task only: $1"
