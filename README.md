# YouTube Playlist CLI

[![CI](https://github.com/alincode/youtube-playlist-cli/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/alincode/youtube-playlist-cli/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/youtube-playlist-cli.svg)](https://www.npmjs.com/package/youtube-playlist-cli)
[![node version](https://img.shields.io/node/v/youtube-playlist-cli.svg)](https://nodejs.org)
[![npm downloads](https://img.shields.io/npm/dt/youtube-playlist-cli.svg)](https://www.npmjs.com/package/youtube-playlist-cli)
[![license](https://img.shields.io/npm/l/youtube-playlist-cli.svg)](LICENSE)

A command-line tool for YouTube playlists: list them, save them as Markdown or JSON, and download their videos.

## Features

- **Download** a video or a whole playlist as `.mp4`, with a progress bar.
- **List** the playlists of a channel, or the videos of a playlist.
- **Save** a playlist, or every playlist of a channel, as a **Markdown** table.
- **Save** a playlist as **JSON**.

## Requirements

- Node.js 22 or later
- Python 3.11 or later available as `python3` (macOS and Linux only; needed by [yt-dlp](https://github.com/yt-dlp/yt-dlp), which `yp` uses to download)

yt-dlp and ffmpeg (which merges the video and audio streams) are installed automatically with this package.

## Install

```sh
npm install -g youtube-playlist-cli
```

### Set up

Listing and saving playlists uses the YouTube Data API v3, so it needs an API key ([how to get one](https://developers.google.com/youtube/v3/getting-started)). Downloads do not need a key.

| Variable          | Needed for                   | Default                                |
| ----------------- | ---------------------------- | -------------------------------------- |
| `GOOGLE_API_KEY`  | `-c`, `-C`, `-p`, `-P`, `-j` | none                                   |
| `DOWNLOAD_FOLDER` | `-d`, `-D`                   | the current folder                     |
| `YOUTUBE_DL_DIR`  | `-d`, `-D`, `-u`             | the yt-dlp installed with this package |

macOS and Linux (add the lines to `~/.zshrc` or `~/.bashrc` to keep them):

```sh
export GOOGLE_API_KEY="YOUR_GOOGLE_API_KEY"
export DOWNLOAD_FOLDER="$HOME/Downloads"
```

Windows (Command Prompt):

```bat
set GOOGLE_API_KEY=YOUR_GOOGLE_API_KEY
set DOWNLOAD_FOLDER=C:\Users\you\Downloads
```

## Usage

Run `yp` without options to see every option:

![](assets/cli.png)

| Option                                  | What it does                                           |
| --------------------------------------- | ------------------------------------------------------ |
| `-c, --channel <channel_id>`            | Write every playlist of a channel to `channel-<id>.md` |
| `-C, --output-channel <channel_id>`     | Print every playlist of a channel                      |
| `-p, --playlist <playlist_id>`          | Write one playlist to `playlist-<id>.md`               |
| `-P, --output-playlist <playlist_id>`   | Print one playlist                                     |
| `-j, --json <playlist_id>`              | Write one playlist to `<id>.json`                      |
| `-d, --download-playlist <playlist_id>` | Download every video of a playlist                     |
| `-D, --download-video <video_id>`       | Download one video                                     |
| `-u, --update`                          | Update yt-dlp                                          |

You can give several options, and repeat one. `yp` runs them in the order given:

```sh
yp -p PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu -j PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu
```

If a command fails, `yp` prints the error, still runs the rest, and exits with a non-zero code.

### List playlists and videos

Print the playlists of a channel:

```sh
yp -C UCJi9ZAuo99MqMuJUXiJjpsA
```

![](assets/output-channel.png)

Print the videos of a playlist:

```sh
yp -P PL5F7A2QkIJkoZnmsv4-vvd7KQst6YtJQL
```

![](assets/output-playlist.png)

### Save as Markdown or JSON

```sh
yp -p PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu   # playlist-<id>.md
yp -c UCJi9ZAuo99MqMuJUXiJjpsA             # channel-<id>.md, every playlist of the channel
yp -j PLy_eQQ6VGZFwHULlf-jY3HycTqY25kHty   # <id>.json
```

The JSON file:

![](assets/example2.png)

### Download videos

Files are saved as `<title> [<id>].mp4`. A playlist goes into a folder named after it.

Download one video:

```sh
yp -D ZEH30xL2vg4
```

![](assets/download-video.png)

Download a playlist. While downloading, each video shows a progress bar with its speed:

```sh
yp -d PL5F7A2QkIJkoZnmsv4-vvd7KQst6YtJQL
```

![](assets/download-playlist.png)

When it is done, `yp` prints a summary. Videos that are already in the folder are skipped (`↷ already downloaded`).

![](assets/download-playlist-done.png)

If downloads start failing, YouTube has probably changed something. Update yt-dlp and try again (use `sudo yp --update` if you installed `yp` with `sudo`):

```sh
yp --update
```

### Interactive mode

`ypr` can do everything `yp` can. Choose what to do, then answer its questions:

```sh
ypr
```

<img src="assets/reactive.png" width="437" alt="The ypr menu">

It asks for your API key only when the choice needs one, and hides it while you type. If `GOOGLE_API_KEY` is set, press Enter to use that key.

<img src="assets/reactive-done.png" width="495" alt="ypr saved a playlist as Markdown">

## Development

```sh
npm test          # offline tests (downloads use a stub yt-dlp)
npm run test:e2e  # real `yp` commands against the YouTube API, needs GOOGLE_API_KEY
npm run lint      # ESLint and Prettier
node cli.js -p PLy_eQQ6VGZFwHULlf-jY3HycTqY25kHty
```

## Release

Bump the version in `package.json` and `package-lock.json` with `npm version <version> --no-git-tag-version`, then create a GitHub release whose tag is that version with a `v` in front (for example `v2.2.0`). The `Publish` workflow checks that the tag matches `package.json`, runs lint and the tests, and publishes the package to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers).

A release marked as a pre-release is published under the `next` dist-tag, so `npm install -g youtube-playlist-cli` keeps installing the latest stable version. Install a pre-release with `npm install -g youtube-playlist-cli@next`.

## Changelog

### Unreleased

- `ypr` has a new look and can now do everything `yp` can: its menu adds listing a channel's playlists, saving as JSON, downloading a video or a playlist, and updating yt-dlp. It asks for the API key only when needed, and no longer shows it on screen.
- Errors say what went wrong (for example `GOOGLE_API_KEY is not set.` or `Playlist not found.`) instead of always blaming the ID, go to stderr, and no longer print a stack trace. `-P` and `-C` no longer crash on errors.
- `yp` with an argument that is not an option (for example `yp PLy_eQQ6VGZFwHULlf-jY3HycTqY25kHty` without `-p`) now prints `error: too many arguments` and exits with code 1. Before, it printed the help and exited with code 0.
- `yp` accepts several options at once and runs them in the order given, for example `yp -p <id> -j <id>` or `yp -D <id> -D <id>`. If one fails, the others still run and `yp` exits with code 1. Before, it ran one of them and ignored the rest.
- Fixed: `ypr` ignored the API key you typed when generating Markdown, or when `GOOGLE_API_KEY` was already set to another key.
- Fixed: a `[`, `]` or `\` in a title could break its link in the Markdown files.

### 2.1.0

- Downloads show `yp`'s own progress display instead of yt-dlp's log: one bar per video (video and audio together) with size, speed and time left, `1/5` numbers for playlists, `↷ already downloaded` for files that exist, and a summary at the end.
- `-p`, `-c` and `-j` say what they wrote: the playlist or channel title, how many videos (and playlists) and the full path of the file.
- Fixed: `yp` without options crashed instead of printing the help.
- Fixed: `yp --version` printed `0.0.1` instead of the package version.
- Fixed: `-j` reported success before the file was written, crashed on API errors, and exited with code 0 when writing failed.
- Clearer `yp --help` text.
- yt-dlp uses the Node.js that runs `yp` to solve YouTube's JavaScript challenges, so it no longer warns about a missing JavaScript runtime.

### 2.0.0

- **Breaking:** needs Node.js 22 or later. Downloads need Python 3.11 or later on macOS and Linux.
- **Breaking:** downloads use [yt-dlp](https://github.com/yt-dlp/yt-dlp) instead of youtube-dl, which no longer works with YouTube. Files are named `<title> [<id>].<ext>`; playlist downloads go into a folder named after the playlist.
- New: `yp --update` updates yt-dlp.
- ffmpeg is bundled (via ffmpeg-static), so downloads come out as one `.mp4` file (H.264 video, AAC audio) with sound that QuickTime and most players can open.
- `-c` and `-C` now include every playlist of a channel, not only the first 50.
- `-p` and `-c` report "done" only after the file is written, and failed commands exit with code 1.
- Clearer error messages, for example `Channel not found: <id>`.
- Markdown output is built in; the CLI no longer depends on youtube-playlist-markdown.

## Related projects

- [youtube-playlist-summary](https://github.com/alincode/youtube-playlist-summary): the YouTube API client `yp` uses

## License

MIT © [alincode](https://github.com/alincode/youtube-playlist-cli)
