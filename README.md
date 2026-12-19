# mePod

A retro click-wheel music player for the web inspired by the **iPod Classic (6th generation)** and **iPod (5th generation U2 Special Edition)**, powered by YouTube Music.

<p align="center">
  <img src="https://raw.githubusercontent.com/keepsloading/mePod/master/public/mepod-demo.gif" alt="mePod Demo" />
</p>

<p align="center">
  <strong><a href="https://play.mepod.workers.dev">Try it live</a></strong>
</p>

## Overview

mePod is a web music player built around the feel of an iPod click wheel. You can use it without signing in, or connect your YouTube Music account for your own library.

## How it works

- **Click wheel and keyboard:** Scroll with `ArrowUp`/`ArrowDown`, select with the center button (`Enter`), go back with Menu (`Esc`), and long-press the center for playback options.
- **No sign-in needed:** Browse Discover, search YouTube Music with live suggestions, play tracks, albums and playlists, manage your **Up Next** queue, upload and organize **Local Files** offline, and save **Liked Songs** locally.
- **Google sign-in (optional):** Connect YouTube Music to get your own playlists, saved artists and albums, Cover Flow, and synced Likes.

## Features

- **Themes, back case, and games:** Silver, Black, Mnelia, and 5th-gen U2 Edition themes, a flippable 3D chrome back case (with a flip sound, haptics, and versioned model engraving), customizable device name, plus Brick, Solitaire, and Pac-Man with synthesized Web Audio sound effects.
- **Playback memory & Up Next:** Automatically remembers your last-played track, queue (cloud playlists and local files via IndexedDB), and timestamp across reloads, ready under **Last Played** (paused) on Home.
- **Shell toolbar & responsive zoom:** Built-in iPod-styled toolbar for zooming (`70%–130%`), toggling mouse-wheel control, and flipping to the 3D back case, with a collapsible chevron bar on mobile.
- **Native controls:** Hardware media keys, Android and desktop Media Session controls, mouse scroll-wheel support, click-wheel sounds, haptic feedback, playing speaker indicators, and a live network-aware battery indicator (red unplugged on disconnect).
- **Installable:** Works as a fullscreen web app (PWA) in any modern browser, or as an Android Trusted Web Activity (`android-twa`).

## Built with

YouTube Music and [iPod Classic JS](https://github.com/tvillarete/ipod-classic-js), an open-source iPod Classic simulator.

## Notes

**License:** MIT.

**Credits:** Originally inspired by [iPod Classic JS](https://github.com/tvillarete/ipod-classic-js), mePod has since evolved into a standalone web player powered by YouTube Music and local audio playback, adding mePod branding, a flippable 3D back case, custom device naming, Local Files support, Brick, Solitaire and Pac-Man with Web Audio sounds, click and flip sounds, mobile fullscreen and Android navigation, and reworked Cover Flow and playback controls.