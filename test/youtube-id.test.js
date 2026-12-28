const { test } = require('node:test')
const assert = require('node:assert/strict')
const youtubeId = require('../lib/youtube-id')

const VIDEO = 'ZEH30xL2vg4'
const PLAYLIST = 'PL5F7A2QkIJkoZnmsv4-vvd7KQst6YtJQL'
const CHANNEL = 'UCJi9ZAuo99MqMuJUXiJjpsA'

const found = [
  ['video', VIDEO, VIDEO],
  ['video', ` ${VIDEO} `, VIDEO],
  ['video', `https://www.youtube.com/watch?v=${VIDEO}&t=10s`, VIDEO],
  ['video', `youtube.com/watch?v=${VIDEO}`, VIDEO],
  ['video', `https://youtu.be/${VIDEO}?si=abc`, VIDEO],
  ['video', `https://m.youtube.com/shorts/${VIDEO}`, VIDEO],
  ['video', `https://www.youtube.com/live/${VIDEO}`, VIDEO],
  ['playlist', PLAYLIST, PLAYLIST],
  ['playlist', `https://www.youtube.com/playlist?list=${PLAYLIST}`, PLAYLIST],
  ['playlist', `youtu.be/${VIDEO}?list=${PLAYLIST}`, PLAYLIST],
  ['channel', CHANNEL, CHANNEL],
  ['channel', `https://www.youtube.com/channel/${CHANNEL}/videos`, CHANNEL],
]

for (const [kind, input, id] of found) {
  test(`finds the ${kind} ID in "${input}"`, () => {
    assert.equal(youtubeId(kind, input), id)
  })
}

const missing = [
  ['video', `https://www.youtube.com/playlist?list=${PLAYLIST}`],
  ['playlist', `https://www.youtube.com/watch?v=${VIDEO}`],
  ['channel', 'https://www.youtube.com/@alincode'],
  ['video', `https://example.com/watch?v=${VIDEO}`],
  ['video', `https://notyoutube.com/watch?v=${VIDEO}`],
  ['video', 'https://'],
]

for (const [kind, input] of missing) {
  test(`finds no ${kind} ID in "${input}"`, () => {
    assert.equal(youtubeId(kind, input), null)
  })
}
