#!/bin/sh
# macOS desktop notification for Claude Code in terminals that "auto" doesn't cover (Zed, VS Code, JetBrains...).
# iTerm2, Ghostty and kitty already notify via preferredNotifChannel=auto, so skip them to avoid duplicates. Rex is skipped at the user's request.
case "${TERM_PROGRAM-}" in iTerm.app|ghostty|rex) exit 0 ;; esac
[ -n "${KITTY_WINDOW_ID-}" ] && exit 0

input=$(cat)

# Skip if the app hosting this session (an ancestor process) is the frontmost app.
# shortcut: app-level only, so another tab/window of the same app still counts as focused.
front=$(lsappinfo info -only pid "$(lsappinfo front)" 2>/dev/null | sed 's/.*=//')
p=$$
while [ -n "$front" ] && [ "${p:-1}" -gt 1 ]; do
  [ "$p" = "$front" ] && exit 0
  p=$(ps -o ppid= -p "$p" | tr -d ' ')
done
msg=$(printf '%s' "$input" | jq -r '.message // empty' 2>/dev/null)
[ -z "$msg" ] && msg="Reply finished"
dir=$(basename "$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)")
# macOS forbids overriding the app icon, so attach the Claude logo as a thumbnail; osascript is the fallback.
if command -v terminal-notifier >/dev/null 2>&1; then
  terminal-notifier -title "Claude Code" -subtitle "$dir" -message "$msg" -sound Glass -contentImage "$HOME/.claude/hooks/claude-icon.png" >/dev/null 2>&1
  exit 0
fi
osascript -e 'on run argv' -e 'display notification (item 1 of argv) with title "Claude Code" subtitle (item 2 of argv) sound name "Glass"' -e 'end run' "$msg" "$dir" >/dev/null 2>&1
exit 0
