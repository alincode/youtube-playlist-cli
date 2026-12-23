#!/usr/bin/env node

const chalk = require('chalk')
const figlet = require('figlet')
const inquirer = require('inquirer')
const display = require('./lib/display')
const markdown = require('./lib/markdown')

const ASK_API_KEY = {
  type: 'input',
  name: 'GOOGLE_API_KEY',
  message: "What's your Google API key?",
  default: () => process.env.GOOGLE_API_KEY,
  validate: (value) =>
    Boolean(process.env.GOOGLE_API_KEY) ||
    value.length >= 20 ||
    'Please enter a valid Google API key.',
}

const ASK_PLAYLIST_ID = {
  type: 'input',
  name: 'id',
  message: 'Input the Youtube playlist ID?',
  validate: (value) =>
    value.length >= 18 || 'Please enter a valid Youtube playlist ID.',
}

const ASK_CHANNEL_ID = {
  type: 'input',
  name: 'id',
  message: 'Input the Youtube channel ID?',
  validate: (value) =>
    value.length >= 24 || 'Please enter a valid Youtube channel ID.',
}

const showPlaylist = {
  question: ASK_PLAYLIST_ID,
  run: (config, id) => display.playlistItem(config, id),
}

const savePlaylist = {
  question: ASK_PLAYLIST_ID,
  run: (config, id) => markdown.generatorPlaylist(id),
}

const saveAllPlaylists = {
  question: ASK_CHANNEL_ID,
  run: (config, id) => markdown.generatorAll(id),
}

const ASK_ACTION = {
  type: 'list',
  name: 'action',
  message: 'What things you like to do?',
  choices: [
    { name: 'only show the information', value: showPlaylist },
    { name: 'save a playlist as Markdown', value: savePlaylist },
    {
      name: 'save all playlists of a channel as Markdown',
      value: saveAllPlaylists,
    },
  ],
}

function displayWelcomeMessage() {
  console.log(
    chalk.blue(figlet.textSync('Welcome!', { horizontalLayout: 'full' }))
  )
}

async function main() {
  displayWelcomeMessage()
  const { GOOGLE_API_KEY } = await inquirer.prompt(ASK_API_KEY)
  process.env.GOOGLE_API_KEY = GOOGLE_API_KEY
  const { action } = await inquirer.prompt(ASK_ACTION)
  const { id } = await inquirer.prompt(action.question)
  console.log('\n\n')
  await action.run({ GOOGLE_API_KEY }, id)
}

main()
