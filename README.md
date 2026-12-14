# Youtube Playlist CLI

![GitHub package version](https://img.shields.io/github/package-json/v/alincode/youtube-playlist-cli.svg)
![node version](https://img.shields.io/node/v/youtube-playlist-cli.svg)
![npm downloads](https://img.shields.io/npm/dt/youtube-playlist-cli.svg)

It is a Youtube CLI tool to help you do many things.

### Feature

- It could help you quickly **download the videos**.
- It could help you quickly review playlist items information
- It could help you quickly generate **markdown** file.
- It could help you quickly generate **json** file.

### Requirements

- Node.js 22 or later
- Python 3.11 or later available as `python3` (macOS and Linux only; needed by [yt-dlp](https://github.com/yt-dlp/yt-dlp), which is used for downloading)

Downloads use yt-dlp and ffmpeg (to merge the video and audio streams), which are both installed automatically with this package. To use a yt-dlp you already installed, set `YOUTUBE_DL_DIR` to its folder. If `DOWNLOAD_FOLDER` is not set, files are saved to the current folder.

### Install

```sh
npm install -g youtube-playlist-cli
```

#### Set your Google API key

Playlist and channel commands use the YouTube Data API v3, so they need an API key ([how to get one](https://developers.google.com/youtube/v3/getting-started)). Downloads do not need a key.

macOS and Linux:

```sh
export GOOGLE_API_KEY="YOUR_GOOGLE_API_KEY"
export DOWNLOAD_FOLDER="$HOME/Downloads" # optional
```

Windows (Command Prompt):

```bat
set GOOGLE_API_KEY=YOUR_GOOGLE_API_KEY
set DOWNLOAD_FOLDER=C:\Users\you\Downloads
```

### Usage via command mode

![](assets/cli.png)

| Option                                  | What it does                                           |
| --------------------------------------- | ------------------------------------------------------ |
| `-c, --channel <channel_id>`            | Write every playlist of a channel to `channel-<id>.md` |
| `-C, --output-channel <channel_id>`     | Print every playlist of a channel                      |
| `-p, --playlist <playlist_id>`          | Write one playlist to `playlist-<id>.md`               |
| `-P, --output-playlist <playlist_id>`   | Print one playlist                                     |
| `-j, --json <playlist_id>`              | Write one playlist as JSON                             |
| `-d, --download-playlist <playlist_id>` | Download every video of a playlist                     |
| `-D, --download-video <video_id>`       | Download one video                                     |
| `-u, --update`                          | Update yt-dlp                                          |

If `-c`, `-p`, a download or `--update` fails, `yp` prints the error and exits with a non-zero code.

```
yp

yp -c UCJi9ZAuo99MqMuJUXiJjpsA
yp -p PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu
```

```
yp -C UCJi9ZAuo99MqMuJUXiJjpsA
```

![](assets/output-channel.png)

```
yp -P PL5F7A2QkIJkoZnmsv4-vvd7KQst6YtJQL
```

![](assets/output-playlist.png)

```
yp -j PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu
```

![](assets/example2.png)

```
yp -D ZEH30xL2vg4
```

![](assets/download-video.png)

```
yp -d PL5F7A2QkIJkoZnmsv4-vvd7KQst6YtJQL
```

While downloading, each video shows a progress bar with its speed:

![](assets/download-playlist.png)

When it is done, `yp` prints a summary. Videos that are already in the folder are skipped (`↷ already downloaded`).

![](assets/download-playlist-done.png)

If downloads start failing, YouTube has probably changed something. Update yt-dlp and try again:

```
yp --update
```

If `yp` was installed globally with `sudo`, run `sudo yp --update`.

### Usage via reactive mode

![](assets/reactive.png)

`ypr`

### Development

```sh
npm test          # offline tests (downloads use a stub yt-dlp)
npm run test:e2e  # real `yp` commands against the YouTube API, needs GOOGLE_API_KEY
npm run lint      # ESLint and Prettier
node cli.js -p PLy_eQQ6VGZFwHULlf-jY3HycTqY25kHty
```

### Release

Create a GitHub release. The `Publish` workflow then runs the tests and publishes the package to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers).

### Changelog

#### Unreleased

- Downloads show `yp`'s own progress display instead of yt-dlp's log: one bar per video (video and audio together) with size, speed and time left, `1/5` numbers for playlists, `↷ already downloaded` for files that exist, and a summary at the end.
- yt-dlp uses the Node.js that runs `yp` to solve YouTube's JavaScript challenges, so it no longer warns about a missing JavaScript runtime.

#### 2.0.0

- **Breaking:** needs Node.js 22 or later. Downloads need Python 3.11 or later on macOS and Linux.
- **Breaking:** downloads use [yt-dlp](https://github.com/yt-dlp/yt-dlp) instead of youtube-dl, which no longer works with YouTube. Files are named `<title> [<id>].<ext>`; playlist downloads go into a folder named after the playlist.
- New: `yp --update` updates yt-dlp.
- ffmpeg is bundled (via ffmpeg-static), so downloads come out as one `.mp4` file (H.264 video, AAC audio) with sound that QuickTime and most players can open.
- `-c` and `-C` now include every playlist of a channel, not only the first 50.
- `-p` and `-c` report "done" only after the file is written, and failed commands exit with code 1.
- Clearer error messages, for example `Channel not found: <id>`.
- Markdown output is built in; the CLI no longer depends on youtube-playlist-markdown.

## Relevant Projects

- [youtube-playlist-summary](https://github.com/alincode/youtube-playlist-summary)

## License

MIT © [alincode](https://github.com/alincode/youtube-playlist-cli)
