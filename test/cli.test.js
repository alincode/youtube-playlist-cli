const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawn, spawnSync } = require('node:child_process')
const path = require('node:path')

const CLI = path.join(__dirname, '..', 'cli.js')
const YPR = path.join(__dirname, '..', 'reactive.js')

function runCli(args, env = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  })
}

test('yp --help lists every command option', () => {
  const { status, stdout } = runCli(['--help'])
  assert.equal(status, 0)
  for (const flag of [
    '--channel',
    '--output-channel',
    '--playlist',
    '--output-playlist',
    '--json',
    '--download-playlist',
    '--download-video',
    '--update',
  ]) {
    assert.match(stdout, new RegExp(flag))
  }
})

test('yp without options prints the help', () => {
  const { status, stdout, stderr } = runCli([])
  assert.equal(stderr, '')
  assert.equal(status, 0)
  assert.match(stdout, /Usage: yp/)
  assert.match(stdout, /--download-video/)
})

test('yp rejects an argument that is not an option', () => {
  const { status, stderr } = runCli(['PLy_eQQ6VGZFwHULlf-jY3HycTqY25kHty'])
  assert.equal(status, 1)
  assert.match(stderr, /too many arguments/)
})

test('yp rejects more than one option', () => {
  const { status, stdout, stderr } = runCli(['-p', 'PL1', '-j', 'PL2'])
  assert.equal(status, 1)
  assert.equal(stdout, '')
  assert.equal(stderr, 'error: use only one option at a time\n')
})

test('yp --version prints the version from package.json', () => {
  const { status, stdout } = runCli(['--version'])
  assert.equal(status, 0)
  assert.equal(stdout.trim(), require('../package.json').version)
})

test('ypr starts and asks the first question', async () => {
  const child = spawn(process.execPath, [YPR], { stdio: 'pipe' })
  let stdout = ''
  child.stdout.on('data', (d) => (stdout += d))
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`ypr did not ask for the API key:\n${stdout}`)),
        10000
      )
      child.stdout.on('data', () => {
        if (stdout.includes("What's your Google API key?")) {
          clearTimeout(timer)
          resolve()
        }
      })
      child.on('exit', (code) => {
        clearTimeout(timer)
        reject(new Error(`ypr exited with ${code}:\n${stdout}`))
      })
    })
  } finally {
    child.kill()
  }
})
