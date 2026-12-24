# YouTube Playlist CLI

[![CI](https://github.com/alincode/youtube-playlist-cli/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/alincode/youtube-playlist-cli/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/youtube-playlist-cli.svg)](https://www.npmjs.com/package/youtube-playlist-cli)
[![node version](https://img.shields.io/node/v/youtube-playlist-cli.svg)](https://nodejs.org)
[![npm downloads](https://img.shields.io/npm/dt/youtube-playlist-cli.svg)](https://www.npmjs.com/package/youtube-playlist-cli)
[![license](https://img.shields.io/npm/l/youtube-playlist-cli.svg)](LICENSE)

List YouTube playlists, save them as Markdown or JSON, and download their videos, from your terminal.

<img src="assets/reactive.png" width="437" alt="The ypr menu">

## Install

```sh
npm install -g youtube-playlist-cli
```

Needs Node.js 22 or later. Downloads on macOS and Linux also need Python 3.11 or later.

## Use

Run `ypr` and choose from the menu. Or use `yp` with an option, for example to download a video:

```sh
yp -D ZEH30xL2vg4
```

| Option             | What it does                                |
| ------------------ | ------------------------------------------- |
| `-D <video_id>`    | Download a video as MP4                     |
| `-d <playlist_id>` | Download every video of a playlist          |
| `-P <playlist_id>` | List the videos of a playlist               |
| `-C <channel_id>`  | List the playlists of a channel             |
| `-p <playlist_id>` | Save a playlist as Markdown                 |
| `-c <channel_id>`  | Save all playlists of a channel as Markdown |
| `-j <playlist_id>` | Save a playlist as JSON                     |
| `-u`               | Update yt-dlp, when downloads stop working  |

Files go to the current folder. To download somewhere else, set `DOWNLOAD_FOLDER`.

## API key

Downloads work without a key. Listing and saving need a YouTube Data API key ([how to get one](https://developers.google.com/youtube/v3/getting-started)):

```sh
export GOOGLE_API_KEY="YOUR_GOOGLE_API_KEY"
```

## More

- [Usage](docs/usage.md): examples with output, Windows, all settings
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [youtube-playlist-summary](https://github.com/alincode/youtube-playlist-summary): the YouTube API client behind `yp`

## License

MIT © [alincode](https://github.com/alincode)
