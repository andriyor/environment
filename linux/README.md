# Linux

```shell
stow common
stow linux
ln -s ~/git/personal/environment/settings.json ~/.config/Code\ -\ Insiders/User/settings.json
```

Zed from Flatpak reads its config from its own folder, so link it to the shared files:

```shell
mkdir -p ~/.var/app/dev.zed.Zed/config/zed
ln -s ~/git/personal/environment/common/.config/zed/{settings,keymap}.json ~/.var/app/dev.zed.Zed/config/zed/
```

## Distro

[Manjaro](https://manjaro.org/)

`manjaro_package_list.txt` file conains packages installed by pacman

[pacman/Tips and tricks - ArchWiki](https://wiki.archlinux.org/title/pacman/Tips_and_tricks)

```shell
pacman -Q > linux/manjaro/packages/all.txt
pacman -Qe > linux/manjaro/packages/explicit.txt
pacman -Qent > linux/manjaro/packages/explicit_native.txt
pacman -Qttdq | pacman -Rs --print - > linux/manjaro/packages/optional.txt
flatpak list --columns=name --app > linux/manjaro/packages/flatpak.txt
```

```shell
flatpak list --columns=name --app
```

```shell
snap list
```

## Package manager

[flatpak/flatpak: Linux application sandboxing and distribution framework](https://github.com/flatpak/flatpak)

why: https://airtable.com/appIvSj1vJt6bL0rp/shrjEilTJsfL8ALNp

## Arch/AUR package manager

[yay: Yet another Yogurt - An AUR Helper written in Go](https://github.com/Jguer/yay)

why: https://airtable.com/appIvSj1vJt6bL0rp/shrd1Cz5WMMooxHFe

## KDE

[Home - KDE Community](https://kde.org/)

[plasma-applet-eventcalendar](https://github.com/Zren/plasma-applet-eventcalendar)

[plasma-applet-netspeed-widget: Plasma 5 widget that displays the currently used network bandwidth](https://github.com/dfaust/plasma-applet-netspeed-widget)

[plasma-applet-redshift-control: Plasma 5 applet for controlling redshift (screen temperature modifying). It allowes basic redshift settings and fast manual temperature control by mouse wheel.](https://github.com/kotelnik/plasma-applet-redshift-control)

## GNOME

[gnome-shell-extension-appindicator](https://github.com/ubuntu/gnome-shell-extension-appindicator) to show AppIndicator

[micheleg/dash-to-dock: A dock for the Gnome Shell. This extension moves the dash out of the overview transforming it in a dock for an easier launching of applications and a faster switching between windows and desktops.](https://github.com/micheleg/dash-to-dock)

[Just Perfection](https://gitlab.gnome.org/jrahmatzadeh/just-perfection) to customize notification position

[prateekmedia/netspeedsimplified: A Net Speed extension With Loads of Customization for GNOME shell.](https://github.com/prateekmedia/netspeedsimplified)

[marcinjahn/gnome-do-not-disturb-while-screen-sharing-or-recording-extension](https://github.com/marcinjahn/gnome-do-not-disturb-while-screen-sharing-or-recording-extension)

[GSConnect/gnome-shell-extension-gsconnect: KDE Connect implementation for GNOME](https://github.com/GSConnect/gnome-shell-extension-gsconnect)

[qwreey75/quick-settings-tweaks: Let's tweak gnome 43's quick settings! You can add Media Controls, Notifications, Volume Mixer on quick settings and remove useless buttons!](https://github.com/qwreey75/quick-settings-tweaks)

# GTK apps

[Uniform look for Qt and GTK applications](https://wiki.archlinux.org/title/Uniform_look_for_Qt_and_GTK_applications)

```shell
yay breeze-gtk
```

## Terminal

[tilix: A tiling terminal emulator for Linux using GTK+ 3](https://github.com/gnunn1/tilix)

why: https://airtable.com/shr69UHzvjEf3SOOZ

## System monitor

[plasma-systemmonitor: An interface for monitoring system sensors, process information and other system resources](https://github.com/KDE/plasma-systemmonitor)

## File manager

[Krusader - Twin panel file management for your desktop](https://krusader.org/)

why: https://airtable.com/shrbhfzUtnDA2B6Al/tblJj2orYPqJeVg80

### File icons

[linux-vs-code-icons](https://github.com/andriyor/linux-vs-code-icons)

## Bluetooth

[blueman: Blueman is a GTK+ Bluetooth Manager](https://github.com/blueman-project/blueman)

## Screenshot

[flameshot: Powerful yet simple to use screenshot software](https://github.com/flameshot-org/flameshot)

## Disk space usage

[Filelight](https://invent.kde.org/utilities/filelight)

[redshift: Redshift adjusts the color temperature of your screen according to your surroundings. This may help your eyes hurt less if you are working in front of the screen at night.](https://github.com/jonls/redshift)

## Video VA-API

[media-driver](https://github.com/intel/media-driver)

[libva-utils: Libva-utils is a collection of tests for VA-API (VIdeo Acceleration API)](https://github.com/intel/libva-utils)

https://gist.github.com/lbrame/1678c00213c2bd069c0a59f8733e0ee6#setting-up-va-api

## docker UI

[Container management software for Docker and Kubernetes](https://www.portainer.io/)
