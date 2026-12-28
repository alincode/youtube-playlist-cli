const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const YPR = path.join(__dirname, '..', 'reactive.js')
const TYPED_KEY = 'typed-key-typed-key-typed-key'
const ENTER = '\r'
const DOWN = '\u001b[B'

// Answer the questions of `ypr` in order, and return what it printed.
// `fetch` and yt-dlp are replaced by stand-ins that print what they were given.
async function runYpr(answers, env) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ypr-'))
  const fakeFetch = path.join(dir, 'fake-fetch.js')
  fs.writeFileSync(
    fakeFetch,
    `globalThis.fetch = async (url) => {
      console.error('KEY:' + new URL(url).searchParams.get('key'))
      return new Response('{}', { status: 404 })
    }`
  )
  fs.writeFileSync(
    path.join(dir, 'yt-dlp'),
    '#!/bin/sh\nfor a in "$@"; do echo "ARG:$a"; done\n',
    { mode: 0o755 }
  )
  const child = spawn(process.execPath, ['-r', fakeFetch, YPR], {
    cwd: dir,
    env: { ...process.env, YOUTUBE_DL_DIR: dir, ...env },
  })
  const remaining = [...answers]
  let stdout = ''
  let stderr = ''
  child.stderr.on('data', (d) => (stderr += d))
  child.stdout.on('data', (d) => {
    stdout += d
    if (remaining.length && stdout.includes(remaining[0].question)) {
      child.stdin.write(remaining.shift().keys)
    }
  })
  const timer = setTimeout(() => child.kill(), 10000)
  await new Promise((resolve) => child.on('close', resolve))
  clearTimeout(timer)
  fs.rmSync(dir, { recursive: true, force: true })
  assert.deepEqual(remaining, [], `ypr stopped early:\n${stdout}${stderr}`)
  return { stdout, stderr }
}

for (const [situation, envKey] of [
  ['GOOGLE_API_KEY is not set', ''],
  ['GOOGLE_API_KEY has another key', 'environment-key-environment-key'],
]) {
  test(`ypr uses the typed API key when ${situation}`, async () => {
    const { stdout, stderr } = await runYpr(
      [
        { question: 'What would you like to do?', keys: DOWN + DOWN + ENTER },
        { question: 'Google API key', keys: TYPED_KEY + ENTER },
        { question: 'Playlist ID', keys: 'PL5F7A2QkIJkoZnmsv4' + ENTER },
      ],
      { GOOGLE_API_KEY: envKey }
    )
    assert.deepEqual(stderr.match(/KEY:.*/g), [`KEY:${TYPED_KEY}`])
    assert.ok(!stdout.includes(TYPED_KEY), 'the key is masked on screen')
  })
}

test(
  'ypr downloads a video without asking for an API key',
  { skip: process.platform === 'win32' },
  async () => {
    const { stdout } = await runYpr(
      [
        {
          question: 'What would you like to do?',
          keys: DOWN.repeat(5) + ENTER,
        },
        { question: 'Video ID', keys: 'ZEH30xL2vg4' + ENTER },
        { question: 'Save to', keys: ENTER },
      ],
      { GOOGLE_API_KEY: '', DOWNLOAD_FOLDER: '/tmp/ypr-default' }
    )
    assert.doesNotMatch(stdout, /Google API key/)
    assert.match(
      stdout,
      /ARG:https:\/\/www\.youtube\.com\/watch\?v=ZEH30xL2vg4/
    )
    assert.match(stdout, /ARG:\/tmp\/ypr-default\/%\(title\)s/)
  }
)

test(
  'ypr saves a download to the folder you type',
  { skip: process.platform === 'win32' },
  async () => {
    const { stdout } = await runYpr(
      [
        {
          question: 'What would you like to do?',
          keys: DOWN.repeat(5) + ENTER,
        },
        { question: 'Video ID', keys: 'ZEH30xL2vg4' + ENTER },
        { question: 'Save to', keys: '/tmp/ypr-typed' + ENTER },
      ],
      { GOOGLE_API_KEY: '', DOWNLOAD_FOLDER: '/tmp/ypr-default' }
    )
    assert.match(stdout, /ARG:\/tmp\/ypr-typed\/%\(title\)s/)
    assert.doesNotMatch(stdout, /ypr-default\/%/)
  }
)

test(
  'ypr accepts a pasted video address',
  { skip: process.platform === 'win32' },
  async () => {
    const { stdout } = await runYpr(
      [
        {
          question: 'What would you like to do?',
          keys: DOWN.repeat(5) + ENTER,
        },
        {
          question: 'Video ID',
          keys: 'https://youtu.be/ZEH30xL2vg4?si=abc' + ENTER,
        },
        { question: 'Save to', keys: ENTER },
      ],
      { GOOGLE_API_KEY: '' }
    )
    assert.match(
      stdout,
      /ARG:https:\/\/www\.youtube\.com\/watch\?v=ZEH30xL2vg4\n/
    )
  }
)
