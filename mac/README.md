# Mac

## Install

```shell
./mac-install.sh
brew "stow"
stow common
stow mac
brew bundle install
```

## Claude Code notifications

`stow mac` links `~/.claude/hooks/desktop-notify.sh`: a macOS notification (Glass sound, Claude logo via `terminal-notifier`) when Claude needs input or finishes a reply. It stays quiet when the terminal app is frontmost, and in iTerm2, Ghostty and kitty, which notify natively.

`~/.claude/settings.json` is not tracked (tools rewrite it), so register the hook once per machine:

```shell
f=~/.claude/settings.json; [ -f "$f" ] || echo '{}' > "$f"
jq '.hooks.Notification += [{"hooks":[{"type":"command","command":"~/.claude/hooks/desktop-notify.sh","timeout":5}]}]
  | .hooks.Stop += [{"hooks":[{"type":"command","command":"~/.claude/hooks/desktop-notify.sh","timeout":5}]}]' \
  "$f" > "$f.tmp" && mv "$f.tmp" "$f"
```

## List installed vscode extensions

https://github.com/antfu/vscode-settings

```shell
code --list-extensions > vscode/extensions.txt
```

## Package manager

[Homebrew/brew: 🍺 The missing package manager for macOS (or Linux)](https://github.com/Homebrew/brew)


[Brew Bundle Brewfile Tips](https://gist.github.com/ChristopherA/a579274536aab36ea9966f301ff14f3f)

```shell
brew doctor
brew cleanup

brew bundle install
brew bundle cleanup
```


[LnL7/nix-darwin: nix modules for darwin](https://github.com/LnL7/nix-darwin)

[Nix is my favorite package manager to use on macOS - YouTube](https://www.youtube.com/watch?v=Z8BL8mdzWHI)

```shell
mkdir -p ~/.config/nix-darwin                                                                                   
cd ~/.config/nix-darwin
nix flake init -t nix-darwin --extra-experimental-features "nix-command flakes"
sed -i '' "s/simple/$(scutil --get LocalHostName)/" flake.nix

nix run nix-darwin --extra-experimental-features "nix-command flakes" -- switch --flake ~/.config/nix-darwin#mbp

darwin-rebuild switch --flake ~/.config/nix-darwin#mbp --impure'  
```


## Finder context menu

[SzContext: Add context menu to macOS Finder](https://github.com/RoadToDream/SzContext)

## Window manager

[Magnet – Window manager for Mac](https://magnet.crowdcafe.com/)

[rcmd - Switch apps instantly using the ⌘ Right Command key](https://lowtechguys.com/rcmd/)

[Contexts - Radically simpler & faster window switcher for Mac](https://contexts.co/)



## File manager

[File manager for macOS with Support: FTP\SFTP, WebDav, Amazon S3, Google Drive, Dropbox etc.](https://commander-one.com/)

why: https://airtable.com/shrbhfzUtnDA2B6Al/tblJj2orYPqJeVg80

### Commander One and rcmd

Commander One hotkeys don't tell left ⌘ from right ⌘, and they catch the key before rcmd, so ⌘ + a bound letter breaks rcmd while Commander One is in front.

- rcmd: Commander One must not be in rcmd's ignored apps
- Commander One: removed ⌘E (Eject) and ⌘R (Reload) from its hotkeys. Still bound: ⌘A, D, F, I, K, L, N, T, Y
- To free another letter, remove it in Commander One's Hotkeys settings, or switch rcmd's Trigger to a key Commander One doesn't use (not right ⌥, rcmd uses it for tab search)

## Terminal

[iTerm2 - macOS Terminal Replacement](https://iterm2.com/)

why https://airtable.com/appIvSj1vJt6bL0rp/shrpQI57Sqy0zHPup

## System monitor

[stats: macOS system monitor in your menu bar](https://github.com/exelban/stats)
