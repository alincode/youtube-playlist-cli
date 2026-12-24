const { spawn } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const CLI = path.join(__dirname, '..', '..', 'cli.js')

// Public IDs used in the README and docs examples.
exports.PLAYLIST_ID = 'PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu'
exports.CHANNEL_ID = 'UCJi9ZAuo99MqMuJUXiJjpsA'

exports.makeTempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'yp-e2e-'))

// Run the real `yp` command in `cwd`, the way a user would.
exports.yp = (args, { cwd, env = {} } = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      cwd,
      env: { ...process.env, ...env },
    })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d))
    child.stderr.on('data', (d) => (stderr += d))
    child.on('error', reject)
    child.on('close', (status) => resolve({ status, stdout, stderr }))
  })

exports.requireApiKey = () => {
  if (!process.env.GOOGLE_API_KEY) {
    throw new Error(
      'GOOGLE_API_KEY is not set. Set it locally, or add it as a repository secret for CI.'
    )
  }
}

const PREVIEW_ITEMS = 5

// A video or playlist row: a Markdown list item or table row with a link.
const isItem = (line) =>
  (/^\* /.test(line) && !/^\* video count:/.test(line)) || /^\| \[/.test(line)

// Show what a command produced, so a person can check it by eye:
// a preview in the test log (up to 5 videos or playlists), and the full
// result in the GitHub Actions job summary when running in CI.
exports.show = (
  t,
  title,
  content,
  { lang = 'markdown', render = false, preview } = {}
) => {
  content = content.trim()
  const lines = content.split('\n')
  const shown = (preview ?? content).split('\n').filter((l) => l.trim())
  const total = shown.filter(isItem).length
  let items = 0
  for (const line of shown) {
    if (isItem(line) && ++items > PREVIEW_ITEMS) break
    t.diagnostic(line)
  }
  if (total > PREVIEW_ITEMS) t.diagnostic(`… (${total - PREVIEW_ITEMS} more)`)

  const summary = process.env.GITHUB_STEP_SUMMARY
  if (!summary) return
  const body = render ? content : '```' + lang + '\n' + content + '\n```'
  fs.appendFileSync(
    summary,
    `<details><summary><b>${title}</b> (${lines.length} lines)</summary>\n\n${body}\n\n</details>\n\n`
  )
}

// The shape of a JSON value: keys and types, without the data.
// Arrays show how many entries they have and the shape of the first one.
const shape = (value, indent = '') => {
  const next = indent + '  '
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return `[ ${value.length} × ${shape(value[0], indent)} ]`
  }
  if (value && typeof value === 'object') {
    const keys = Object.keys(value)
    const body = keys.map((k) => `${next}"${k}": ${shape(value[k], next)}`)
    return `{\n${body.join(',\n')}\n${indent}}`
  }
  return value === null ? 'null' : typeof value
}
exports.shape = shape
