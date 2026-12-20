#!/bin/sh
set -eu

VERSION="v1.0"
POLICY_URL="https://losdwind.github.io/no-claude-crawlers/#policy"
BEGIN_MARKER="# BEGIN no-claude-crawlers"
END_MARKER="# END no-claude-crawlers"

MODE="strict"
TARGET_FILE=""
DRY_RUN=0
UNINSTALL=0

usage() {
  cat <<'EOF'
Usage: install.sh [options]

Options:
  --mode strict|training-only   Rule preset to apply (default: strict)
  --file <path>                 Explicit path to robots.txt
  --dry-run                     Print resulting content without writing files
  --uninstall                   Remove the no-claude-crawlers block
  -h, --help                    Show this help message
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --mode)
      if [ $# -lt 2 ]; then
        echo "Error: --mode requires a value (strict or training-only)." >&2
        exit 2
      fi
      MODE="$2"
      shift 2
      ;;
    --file)
      if [ $# -lt 2 ]; then
        echo "Error: --file requires a path." >&2
        exit 2
      fi
      TARGET_FILE="$2"
      shift 2
      ;;
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --uninstall)
      UNINSTALL=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Error: unknown option '$1'." >&2
      usage >&2
      exit 2
      ;;
  esac
done

case "$MODE" in
  strict|training-only) ;;
  *)
    echo "Error: invalid --mode '$MODE' (expected 'strict' or 'training-only')." >&2
    exit 2
    ;;
esac

print_nextjs_hint() {
  next_file="$1"
  echo "Detected Next.js App Router robots file: $next_file"
  echo "Skipping static robots.txt creation to avoid conflicting routes."
  echo ""
  echo "Add the rules below to $next_file:"
  echo ""
  if [ "$MODE" = "strict" ]; then
    cat <<'EOF'
const claudeCrawlers = [
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'Claude-Web',
];

// Inside rules: [ ... ]
...claudeCrawlers.map((userAgent) => ({
  userAgent,
  disallow: '/',
})),
EOF
  else
    cat <<'EOF'
const blockedClaudeCrawlers = ['ClaudeBot', 'anthropic-ai', 'Claude-Web'];
const allowedClaudeCrawlers = ['Claude-SearchBot', 'Claude-User'];

// Inside rules: [ ... ]
...blockedClaudeCrawlers.map((userAgent) => ({
  userAgent,
  disallow: '/',
})),
...allowedClaudeCrawlers.map((userAgent) => ({
  userAgent,
  allow: '/',
})),
EOF
  fi
}

render_block() {
  printf '%s (%s)\n' "$BEGIN_MARKER" "$VERSION"
  printf '# Mode: %s\n' "$MODE"
  printf '# Policy: %s\n' "$POLICY_URL"
  if [ "$MODE" = "strict" ]; then
    cat <<'EOF'
User-agent: ClaudeBot
Disallow: /

User-agent: Claude-SearchBot
Disallow: /

User-agent: Claude-User
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: Claude-Web
Disallow: /
EOF
  else
    cat <<'EOF'
User-agent: ClaudeBot
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: Claude-Web
Disallow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Claude-User
Allow: /
EOF
  fi
  printf '%s\n' "$END_MARKER"
}

detect_target_file() {
  # Prefer existing static robots.txt files first during --uninstall.
  for candidate in public/robots.txt static/robots.txt dist/robots.txt robots.txt; do
    if [ -f "$candidate" ]; then
      TARGET_FILE="$candidate"
      return 0
    fi
  done

  if [ "$UNINSTALL" -eq 0 ]; then
    for next_candidate in src/app/robots.ts src/app/robots.js app/robots.ts app/robots.js; do
      if [ -f "$next_candidate" ]; then
        print_nextjs_hint "$next_candidate"
        exit 0
      fi
    done

    if [ -d public ]; then
      TARGET_FILE="public/robots.txt"
    elif [ -d static ]; then
      TARGET_FILE="static/robots.txt"
    else
      TARGET_FILE="robots.txt"
    fi
  else
    echo "No existing robots.txt found. Nothing to uninstall."
    exit 0
  fi
}

if [ -z "$TARGET_FILE" ]; then
  detect_target_file
fi

TMP_BASE="$(mktemp "${TMPDIR:-/tmp}/ncc-base.XXXXXX")"
TMP_OUT="$(mktemp "${TMPDIR:-/tmp}/ncc-out.XXXXXX")"
cleanup() {
  rm -f "$TMP_BASE" "$TMP_OUT"
}
trap cleanup EXIT INT TERM

if [ -f "$TARGET_FILE" ]; then
  # Remove any existing fenced block and trim trailing blank lines.
  awk '
    /^# BEGIN no-claude-crawlers/ { skip = 1; next }
    skip && /^# END no-claude-crawlers/ { skip = 0; next }
    !skip { lines[++n] = $0 }
    END {
      while (n > 0 && lines[n] ~ /^[[:space:]]*$/) {
        n--
      }
      for (i = 1; i <= n; i++) {
        print lines[i]
      }
    }
  ' "$TARGET_FILE" > "$TMP_BASE"
else
  if [ "$UNINSTALL" -eq 1 ]; then
    echo "File not found: $TARGET_FILE. Nothing to uninstall."
    exit 0
  fi
  printf 'User-agent: *\nAllow: /\n' > "$TMP_BASE"
fi

if [ "$UNINSTALL" -eq 1 ]; then
  cp "$TMP_BASE" "$TMP_OUT"
else
  if [ -s "$TMP_BASE" ]; then
    cat "$TMP_BASE" > "$TMP_OUT"
    printf '\n' >> "$TMP_OUT"
  fi
  render_block >> "$TMP_OUT"
fi

if [ "$DRY_RUN" -eq 1 ]; then
  echo "# Dry run for: $TARGET_FILE"
  cat "$TMP_OUT"
  exit 0
fi

target_dir="$(dirname "$TARGET_FILE")"
if [ ! -d "$target_dir" ]; then
  mkdir -p "$target_dir"
fi
cp "$TMP_OUT" "$TARGET_FILE"

if [ "$UNINSTALL" -eq 1 ]; then
  echo "Removed no-claude-crawlers block from $TARGET_FILE"
else
  echo "Updated $TARGET_FILE (mode: $MODE, policy: $POLICY_URL)"
fi
