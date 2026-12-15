# mePod

A retro click-wheel music player for the web inspired by the **iPod Classic (6th generation)** and powered by YouTube Music.

![mePod Demo](https://raw.githubusercontent.com/keepsloading/mePod/master/public/mepod-demo.gif)

**Links:** [Try it live](https://play.mepod.workers.dev)

## Overview

mePod is a web music player built around the feel of an iPod click wheel. You can use it without signing in, or connect your YouTube Music account for your own library.

## How it works

- **Click wheel and keyboard:** Scroll with `ArrowUp`/`ArrowDown`, select with the center button (`Enter`), go back with Menu (`Esc`), and long-press the center for playback options.
- **No sign-in needed:** Browse Discover, search YouTube Music, play tracks, albums and playlists, and save Liked Songs locally.
- **Google sign-in (optional):** Connect YouTube Music to get your own playlists, saved artists and albums, Cover Flow and synced Likes.

## Features

- **Themes, back case, and games:** Silver, Black and U2 Edition themes, a flippable 3D chrome back case (with flip sound & haptics), customizable device name, plus Brick and Solitaire.
- **Native controls:** Hardware media keys, Android and desktop Media Session controls, mouse scroll-wheel support, click-wheel sounds, haptic feedback, and an online/offline battery indicator.
- **Installable:** Works as a fullscreen web app (PWA) or in a Brave Trusted Web Activity (`android-twa`).

## Built with

YouTube Music and [iPod Classic JS](https://github.com/tvillarete/ipod-classic-js), an open-source iPod Classic simulator.

## Notes

**License:** MIT. The click wheel sound (`public/sounds/ipod_click.wav`) is by Aditya R under the 4-clause BSD License. See [THIRD_PARTY_NOTICES.md](https://github.com/keepsloading/mePod/blob/master/THIRD_PARTY_NOTICES.md).

**Credits:** mePod is based on iPod Classic JS. This fork adapts the player for YouTube Music and adds mePod branding, a flippable 3D back case, custom device naming, click and flip sounds, mobile fullscreen and Android navigation, and changes to Cover Flow and playback controls.
