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

// Answer the questions of `ypr` in order, and return the API keys it sent.
async function keysSentBy(answers, envKey) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ypr-'))
  const fakeFetch = path.join(dir, 'fake-fetch.js')
  fs.writeFileSync(
    fakeFetch,
    `globalThis.fetch = async (url) => {
      console.error('KEY:' + new URL(url).searchParams.get('key'))
      return new Response('{}', { status: 404 })
    }`
  )
  const child = spawn(process.execPath, ['-r', fakeFetch, YPR], {
    cwd: dir,
    env: { ...process.env, GOOGLE_API_KEY: envKey },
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
  return [...stderr.matchAll(/KEY:(.*)/g)].map((match) => match[1])
}

for (const [situation, envKey] of [
  ['GOOGLE_API_KEY is not set', ''],
  ['GOOGLE_API_KEY has another key', 'environment-key-environment-key'],
]) {
  test(`ypr uses the typed API key when ${situation}`, async () => {
    const keys = await keysSentBy(
      [
        { question: 'Google API key?', keys: TYPED_KEY + ENTER },
        { question: 'What things you like to do?', keys: DOWN + ENTER },
        { question: 'playlist ID?', keys: 'PL5F7A2QkIJkoZnmsv4' + ENTER },
      ],
      envKey
    )
    assert.deepEqual(keys, [TYPED_KEY])
  })
}
