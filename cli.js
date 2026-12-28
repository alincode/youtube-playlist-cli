#!/usr/bin/env node
const { program } = require('commander')
const chalk = require('chalk')
const display = require('./lib/display')
const jsonFormat = require('./lib/jsonFormat')
const download = require('./lib/download')
const markdown = require('./lib/markdown')
const msg = require('./lib/msg')
const youtubeId = require('./lib/youtube-id')

program
  .name('yp')
  .description('YouTube playlist CLI by ' + chalk.yellow('alincode'))
  .version(require('./package.json').version)
  .option(
    '-c, --channel <channel_id>',
    'write every playlist of a channel to channel-<id>.md'
  )
  .option(
    '-C, --output-channel <channel_id>',
    'print every playlist of a channel'
  )
  .option(
    '-p, --playlist <playlist_id>',
    'write a playlist to playlist-<id>.md'
  )
  .option(
    '-P, --output-playlist <playlist_id>',
    'print the videos of a playlist'
  )
  .option('-j, --json <playlist_id>', 'write a playlist to <id>.json')
  .option(
    '-d, --download-playlist <playlist_id>',
    'download every video of a playlist'
  )
  .option('-D, --download-video <video_id>', 'download a video')
  .option(
    '-o, --output-folder <folder>',
    'folder for -d and -D (default: $DOWNLOAD_FOLDER or the current folder)'
  )
  .option('-u, --update', 'update yt-dlp, which yp uses to download')

const config = {
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
}

const withId = (kind, run) => (value) => {
  const id = youtubeId(kind, value)
  if (id) return run(id)
  msg.failureMessage(new Error(`No ${kind} ID found in ${value}`))
  process.exitCode = 1
}

const commands = {
  channel: withId('channel', (id) => markdown.generatorAll(id)),
  'output-channel': withId('channel', (id) => display.playlist(config, id)),
  playlist: withId('playlist', (id) => markdown.generatorPlaylist(id)),
  'output-playlist': withId('playlist', (id) =>
    display.playlistItem(config, id)
  ),
  json: withId('playlist', (id) => jsonFormat.playlistItem(config, id)),
  'download-playlist': withId('playlist', (id) =>
    download.playlist(id, program.opts().outputFolder)
  ),
  'download-video': withId('video', (id) =>
    download.video(id, program.opts().outputFolder)
  ),
  update: () => download.update(),
}

const requested = []
for (const [option, run] of Object.entries(commands)) {
  program.on(`option:${option}`, (value) => requested.push(() => run(value)))
}

async function main() {
  program.parse(process.argv)
  console.log('\n')
  if (requested.length === 0) program.help()
  for (const [index, run] of requested.entries()) {
    if (index > 0) console.log()
    await run()
  }
}

main()
