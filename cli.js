#!/usr/bin/env node
const { program } = require('commander')
const chalk = require('chalk')
const display = require('./lib/display')
const jsonFormat = require('./lib/jsonFormat')
const download = require('./lib/download')
const markdown = require('./lib/markdown')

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
  .option('-u, --update', 'update yt-dlp, which yp uses to download')

program.parse(process.argv)
const options = program.opts()

if (Object.keys(options).length > 1) {
  program.error('error: use only one option at a time')
}

let config = {
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
}

// console.log('options:\n', options)
console.log('\n')

if (options.update) {
  download.update()
} else if (options.json) {
  jsonFormat.playlistItem(config, options.json)
} else if (options.downloadPlaylist) {
  download.playlist(options.downloadPlaylist)
} else if (options.downloadVideo) {
  download.video(options.downloadVideo)
} else if (options.outputChannel) {
  display.playlist(config, options.outputChannel)
} else if (options.outputPlaylist) {
  display.playlistItem(config, options.outputPlaylist)
} else if (options.channel) {
  config.CHANNEL_ID = options.channel
  markdown.generatorAll(options.channel)
} else if (options.playlist) {
  markdown.generatorPlaylist(options.playlist)
} else {
  program.help()
}
