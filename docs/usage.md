# Usage

![](../assets/cli.png)

You can give several options, and repeat one. `yp` runs them in the order given:

```sh
yp -p PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu -j PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu
```

If a command fails, `yp` prints the error, still runs the rest, and exits with a non-zero code.

## List playlists and videos

Print the playlists of a channel:

```sh
yp -C UCJi9ZAuo99MqMuJUXiJjpsA
```

![](../assets/output-channel.png)

Print the videos of a playlist:

```sh
yp -P PL5F7A2QkIJkoZnmsv4-vvd7KQst6YtJQL
```

![](../assets/output-playlist.png)

## Save as Markdown or JSON

```sh
yp -p PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu   # playlist-<id>.md
yp -c UCJi9ZAuo99MqMuJUXiJjpsA             # channel-<id>.md, every playlist of the channel
yp -j PLy_eQQ6VGZFwHULlf-jY3HycTqY25kHty   # <id>.json
```

The JSON file:

![](../assets/example2.png)

## Download videos

Files are saved as `<title> [<id>].mp4`. A playlist goes into a folder named after it.

Download one video:

```sh
yp -D ZEH30xL2vg4
```

![](../assets/download-video.png)

Download a playlist. While downloading, each video shows a progress bar with its speed:

```sh
yp -d PL5F7A2QkIJkoZnmsv4-vvd7KQst6YtJQL
```

![](../assets/download-playlist.png)

When it is done, `yp` prints a summary. Videos that are already in the folder are skipped (`↷ already downloaded`).

![](../assets/download-playlist-done.png)

If downloads start failing, YouTube has probably changed something. Update yt-dlp and try again (use `sudo yp --update` if you installed `yp` with `sudo`):

```sh
yp --update
```

## Interactive mode

`ypr` can do everything `yp` can. Choose what to do, then answer its questions:

```sh
ypr
```

<img src="../assets/reactive.png" width="437" alt="The ypr menu">

It asks for your API key only when the choice needs one, and hides it while you type. If `GOOGLE_API_KEY` is set, press Enter to use that key.

<img src="../assets/reactive-done.png" width="495" alt="ypr saved a playlist as Markdown">

## Environment variables

| Variable          | Needed for                   | Default                                |
| ----------------- | ---------------------------- | -------------------------------------- |
| `GOOGLE_API_KEY`  | `-c`, `-C`, `-p`, `-P`, `-j` | none                                   |
| `DOWNLOAD_FOLDER` | `-d`, `-D`                   | the current folder (`-o` wins)         |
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
