if [[ $OSTYPE == darwin* ]]; then # ghost-complete is only installed on macOS
# >>> ghost-complete initialize >>>
# !! Contents within this block are managed by 'ghost-complete install' !!
if [[ -f '/Users/aoriekhov/.config/ghost-complete/shell/init.zsh' ]]; then
  builtin source '/Users/aoriekhov/.config/ghost-complete/shell/init.zsh'
else
  echo "ghost-complete: init script missing: "'/Users/aoriekhov/.config/ghost-complete/shell/init.zsh' >&2
  echo "ghost-complete: run 'ghost-complete install' to restore it" >&2
fi
# <<< ghost-complete initialize <<<
fi
# https://jdhao.github.io/2021/03/24/zsh_history_setup/
# history setup
HISTFILE=$HOME/.zsh_history
export HISTSIZE=1000000   # the number of items for the internal history list
export SAVEHIST=1000000   # maximum number of items for the history file
export HOMEBREW_NO_AUTO_UPDATE=1

# The meaning of these options can be found in man page of `zshoptions`.
setopt HIST_IGNORE_ALL_DUPS  # do not put duplicated command into history list
setopt HIST_SAVE_NO_DUPS  # do not save duplicated command
setopt HIST_REDUCE_BLANKS  # remove unnecessary blanks
setopt INC_APPEND_HISTORY_TIME  # append command to history file immediately after execution
setopt EXTENDED_HISTORY  # record command start time
setopt SHARE_HISTORY


# autocompletion using arrow keys (based on history)
bindkey '\e[A' history-search-backward
bindkey '\e[B' history-search-forward

source ~/alias.zsh;
source ~/aws-alias.zsh;
source ~/secrets.zsh;
source ~/os-specific.zsh;

eval "$(starship init zsh)"
# eval "$(zoxide init zsh)"
eval "$(sheldon source)"

# Console editor
export EDITOR=micro

# fnm
eval "$(fnm env --use-on-cd --shell zsh)"

# source "$HOME/.rye/env"

# pyenv (required for okta)
export PYENV_ROOT="$HOME/.pyenv"
command -v pyenv >/dev/null || export PATH="$PYENV_ROOT/bin:$PATH"
# shims only; skip `pyenv init` rehash (~0.3s). Run `pyenv rehash` after installing Python/packages with CLIs
export PATH="$PYENV_ROOT/shims:$PATH"

source <(fzf --zsh)

export CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS=1
eval "$(zoxide init zsh)"

# pnpm
[[ $OSTYPE == darwin* ]] && export PNPM_HOME='/Users/aoriekhov/Library/pnpm'
case ":$PATH:" in
  *":$PNPM_HOME/bin:"*) ;;
  *) export PATH="$PNPM_HOME/bin:$PATH" ;;
esac
# pnpm end
# >>> ghost-complete shell integration >>>
# !! Contents within this block are managed by 'ghost-complete install' !!
# source '/Users/aoriekhov/.config/ghost-complete/shell/ghost-complete.zsh'
# <<< ghost-complete shell integration <<<

export PATH=$PATH:/Users/aoriekhov/.spicetify
