const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const path = require('node:path')

const CLI = path.join(__dirname, '..', 'cli.js')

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
  ]) {
    assert.match(stdout, new RegExp(flag))
  }
})

test('yp --version prints a version', () => {
  const { status, stdout } = runCli(['--version'])
  assert.equal(status, 0)
  assert.match(stdout.trim(), /^\d+\.\d+\.\d+$/)
})

test('every lib module loads', () => {
  for (const name of ['display', 'download', 'jsonFormat', 'markdown', 'msg']) {
    assert.doesNotThrow(() => require(`../lib/${name}`), name)
  }
})
