const { spawn } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const CLI = path.join(__dirname, '..', '..', 'cli.js')

// Public IDs used in the README examples.
exports.PLAYLIST_ID = 'PLrG78JjvL7hWqX2FW54Ck8UP45fbWQXcu'
exports.CHANNEL_ID = 'UCJi9ZAuo99MqMuJUXiJjpsA'

exports.makeTempDir = () =>
  fs.mkdtempSync(path.join(os.tmpdir(), 'yp-e2e-'))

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
