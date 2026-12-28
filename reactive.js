#!/usr/bin/env node

const chalk = require('chalk')
const inquirer = require('inquirer')
const display = require('./lib/display')
const download = require('./lib/download')
const jsonFormat = require('./lib/jsonFormat')
const markdown = require('./lib/markdown')
const youtubeId = require('./lib/youtube-id')

const red = chalk.ansi256(160)
const prefix = red('›')

const askApiKey = {
  type: 'password',
  name: 'GOOGLE_API_KEY',
  prefix,
  mask: '•',
  message: 'Google API key',
  default: () => process.env.GOOGLE_API_KEY,
  validate: (value) =>
    Boolean(process.env.GOOGLE_API_KEY) ||
    value.length >= 20 ||
    'Please enter a valid Google API key.',
}

const askId = (kind, minLength) => ({
  type: 'input',
  name: 'id',
  prefix,
  message: `${kind} ID`,
  filter: (value) => youtubeId(kind.toLowerCase(), value) ?? '',
  validate: (value) =>
    value.length >= minLength ||
    `Please enter a valid YouTube ${kind.toLowerCase()} ID.`,
})

const askFolder = {
  type: 'input',
  name: 'folder',
  prefix,
  message: 'Save to',
  default: () => process.env.DOWNLOAD_FOLDER || process.cwd(),
}

const askPlaylistId = askId('Playlist', 18)
const askChannelId = askId('Channel', 24)
const askVideoId = askId('Video', 11)

const actions = [
  {
    label: 'Show a playlist',
    details: 'list its videos here',
    questions: [askApiKey, askPlaylistId],
    run: ({ id, ...config }) => display.playlistItem(config, id),
  },
  {
    label: 'Show a channel',
    details: 'list its playlists here',
    questions: [askApiKey, askChannelId],
    run: ({ id, ...config }) => display.playlist(config, id),
  },
  {
    label: 'Save a playlist',
    details: 'as Markdown',
    questions: [askApiKey, askPlaylistId],
    run: ({ id }) => markdown.generatorPlaylist(id),
  },
  {
    label: 'Save a playlist',
    details: 'as JSON',
    questions: [askApiKey, askPlaylistId],
    run: ({ id, ...config }) => jsonFormat.playlistItem(config, id),
  },
  {
    label: 'Save a channel',
    details: 'as Markdown, with all its playlists',
    questions: [askApiKey, askChannelId],
    run: ({ id }) => markdown.generatorAll(id),
  },
  {
    label: 'Download a video',
    details: 'as MP4',
    questions: [askVideoId, askFolder],
    run: ({ id, folder }) => download.video(id, folder),
  },
  {
    label: 'Download a playlist',
    details: 'every video as MP4',
    questions: [askPlaylistId, askFolder],
    run: ({ id, folder }) => download.playlist(id, folder),
  },
  {
    label: 'Update yt-dlp',
    details: 'when downloads stop working',
    questions: [],
    run: () => download.update(),
  },
]

const labelWidth = Math.max(...actions.map(({ label }) => label.length))

const askAction = {
  type: 'list',
  name: 'action',
  prefix,
  message: 'What would you like to do?',
  pageSize: actions.length,
  choices: actions.map((action) => ({
    name: `${action.label.padEnd(labelWidth)}  ${chalk.gray(action.details)}`,
    short: `${action.label} (${action.details})`,
    value: action,
  })),
}

async function main() {
  console.log(
    `\n${red('▶')} ${chalk.bold('ypr')}  ${chalk.gray('YouTube playlists in your terminal')}\n`
  )
  const { action } = await inquirer.prompt(askAction)
  const answers = await inquirer.prompt(action.questions)
  if (answers.GOOGLE_API_KEY) {
    process.env.GOOGLE_API_KEY = answers.GOOGLE_API_KEY
  }
  console.log()
  await action.run(answers)
}

main()
