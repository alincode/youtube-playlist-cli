const path = require('path')
const chalk = require('chalk')

exports.highlightMessage = function highlightMessage(text) {
  console.log(chalk.red(text))
}

exports.successfulMessage = function successfulMessage(text) {
  console.log(chalk.blue(text))
}

function explain(error) {
  const { message } = error
  if (message.includes('missing required YouTube API key')) {
    return {
      reason: 'GOOGLE_API_KEY is not set.',
      hint: 'Get a key at https://developers.google.com/youtube/v3/getting-started and set it as an environment variable.',
    }
  }
  if (message.includes('API key not valid')) {
    return {
      reason: 'Google rejected the API key.',
      hint: 'Check the value of GOOGLE_API_KEY.',
    }
  }
  if (/exceeded your .*quota/.test(message)) {
    return {
      reason: 'The API key has used up its YouTube API quota.',
      hint: 'The daily quota resets at midnight Pacific Time.',
    }
  }
  if (message.includes('status code 404')) {
    return { reason: 'Playlist not found.', hint: 'Check the playlist ID.' }
  }
  if (message === 'fetch failed') {
    return {
      reason: `Cannot reach the YouTube API (${error.cause?.code ?? message}).`,
      hint: 'Check your internet connection.',
    }
  }
  if (error.name === 'ChildProcessError') {
    return {
      reason: `yt-dlp exited with code ${error.exitCode}.`,
      hint: 'If downloads keep failing, run `yp --update`.',
    }
  }
  if (error.syscall?.startsWith('spawn')) {
    return { reason: `Cannot run yt-dlp: ${message}` }
  }
  return { reason: message }
}

exports.failureMessage = function failureMessage(error) {
  const { reason, hint } = explain(error)
  console.error(`${chalk.red('✖')} ${reason}`)
  if (hint) console.error(chalk.gray(`  ${hint}`))
}

exports.wroteFile = function wroteFile(title, details, file) {
  console.log(`${chalk.green('✔')} ${title}  ${chalk.gray(details)}`)
  console.log(chalk.gray(`  → ${path.resolve(file)}`))
}
