<div align="center">

# mePod

**A retro click-wheel music player for the web, powered by YouTube Music.**

**[Try it live](https://ipod-classic.aceso-6c492cb62d.workers.dev/ipod)**

![mePod demo](./public/mepod-demo.gif)

</div>

---

## Features

- **Listen without sign-in:** Browse Discover, search YouTube Music, play tracks/albums/playlists, and save local Liked Songs.
- **Google Sign-in (optional):** Connect your YouTube account for personal playlists, saved artists/albums, Cover Flow, and synced Likes.
- **ClickWheel & Keyboard:** Scroll, scrub, long-press for options, hardware media keys, and classic click sound + haptics.
- **Themes & Games:** Silver, Black, and U2 themes plus Brick and Solitaire.

## Quick Start

```bash
pnpm install
pnpm dev
```

Open `http://127.0.0.1:3000/ipod`.

### Optional Google OAuth (for personal library)

Add to `.dev.vars` (or Cloudflare Worker secrets):

```dotenv
YOUTUBE_OAUTH_CLIENT_ID=your-client-id
YOUTUBE_OAUTH_CLIENT_SECRET=your-client-secret
```

Callback URI: `http://127.0.0.1:3000/ipod/api/youtube-music/callback`

## Deploy

```bash
pnpm cf-deploy
```

## License

MIT. Click wheel sound (`public/sounds/ipod_click.wav`) by Aditya R under the 4-clause BSD License — see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
