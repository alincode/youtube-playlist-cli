# Changelog

## Unreleased

- `yp` and `ypr` accept a YouTube address wherever they ask for an ID, for example `yp -D https://youtu.be/ZEH30xL2vg4`. Channels need the `youtube.com/channel/UC...` form; `@name` addresses are not supported.

## 2.3.1

- Fixed: an empty playlist was shown as created by `null`.
- Fixed: `yp -d` now prints its summary even when some videos fail.

## 2.3.0

- `yp -o <folder>` chooses the folder for `-d` and `-D` for one run. It wins over `DOWNLOAD_FOLDER`, and a leading `~` means your home folder.
- `ypr` asks "Save to" when you download a video or a playlist. Press Enter to use `DOWNLOAD_FOLDER` or the current folder.

## 2.2.0

- `ypr` has a new look and can now do everything `yp` can: its menu adds listing a channel's playlists, saving as JSON, downloading a video or a playlist, and updating yt-dlp. It asks for the API key only when needed, and no longer shows it on screen.
- Errors say what went wrong (for example `GOOGLE_API_KEY is not set.` or `Playlist not found.`) instead of always blaming the ID, go to stderr, and no longer print a stack trace. `-P` and `-C` no longer crash on errors.
- `yp` with an argument that is not an option (for example `yp PLy_eQQ6VGZFwHULlf-jY3HycTqY25kHty` without `-p`) now prints `error: too many arguments` and exits with code 1. Before, it printed the help and exited with code 0.
- `yp` accepts several options at once and runs them in the order given, for example `yp -p <id> -j <id>` or `yp -D <id> -D <id>`. If one fails, the others still run and `yp` exits with code 1. Before, it ran one of them and ignored the rest.
- Fixed: `ypr` ignored the API key you typed when generating Markdown, or when `GOOGLE_API_KEY` was already set to another key.
- Fixed: a `[`, `]` or `\` in a title could break its link in the Markdown files.

## 2.1.0

- Downloads show `yp`'s own progress display instead of yt-dlp's log: one bar per video (video and audio together) with size, speed and time left, `1/5` numbers for playlists, `↷ already downloaded` for files that exist, and a summary at the end.
- `-p`, `-c` and `-j` say what they wrote: the playlist or channel title, how many videos (and playlists) and the full path of the file.
- Fixed: `yp` without options crashed instead of printing the help.
- Fixed: `yp --version` printed `0.0.1` instead of the package version.
- Fixed: `-j` reported success before the file was written, crashed on API errors, and exited with code 0 when writing failed.
- Clearer `yp --help` text.
- yt-dlp uses the Node.js that runs `yp` to solve YouTube's JavaScript challenges, so it no longer warns about a missing JavaScript runtime.

## 2.0.0

- **Breaking:** needs Node.js 22 or later. Downloads need Python 3.11 or later on macOS and Linux.
- **Breaking:** downloads use [yt-dlp](https://github.com/yt-dlp/yt-dlp) instead of youtube-dl, which no longer works with YouTube. Files are named `<title> [<id>].<ext>`; playlist downloads go into a folder named after the playlist.
- New: `yp --update` updates yt-dlp.
- ffmpeg is bundled (via ffmpeg-static), so downloads come out as one `.mp4` file (H.264 video, AAC audio) with sound that QuickTime and most players can open.
- `-c` and `-C` now include every playlist of a channel, not only the first 50.
- `-p` and `-c` report "done" only after the file is written, and failed commands exit with code 1.
- Clearer error messages, for example `Channel not found: <id>`.
- Markdown output is built in; the CLI no longer depends on youtube-playlist-markdown.
