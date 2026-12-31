import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cards, byId } from '../src/course.js'
import { records } from '../src/sounds.js'
import { pronunciation } from '../src/pronunciation.js'
import { createPlayer } from '../src/player.js'
import { advance, blank, courseRun, practiceRun, reviewItems, task } from '../src/engine.js'

test('every recording has IPA and every word or phrase has a Russian reading aid', () => {
  for (const text of Object.keys(records())) {
    const value = pronunciation(text)
    assert.ok(value?.ipa, text)
    if (text.length > 1) assert.match(value.ru, /[а-яё]/, text)
    else assert.equal(value.ru, '') // Letter names are already printed on their cards.
    assert.doesNotMatch(value.ipa + value.ru, /undefined|null/)
  }
  assert.deepEqual(pronunciation('Hello!'), { ipa: 'həˈloʊ', ru: 'хэло́у' })
  assert.equal(pronunciation('A').ipa, 'eɪ')
  assert.equal(pronunciation('A ticket.').ipa, 'ə ˈtɪkɪt')
  assert.equal(pronunciation("I'm fine, thanks.").ipa, 'aɪm faɪn θæŋks')
  assert.equal(pronunciation('The air conditioner is broken.').ipa.split(' ')[0], 'ði')
  assert.equal(pronunciation('Unknown text'), null)
})

test('browsing a resumed lesson cannot reveal future steps or change an answer or progress', () => {
  const state = blank()
  const run = courseRun(state, byId.hello)
  assert.deepEqual(reviewItems(run), [])
  advance(state, run)
  assert.deepEqual(reviewItems(run), [cards['hello-0']])
  advance(state, run)
  run.result = { ok: false, choice: null }
  const snapshot = structuredClone({ run, state })
  for (const r of [run, JSON.parse(JSON.stringify(run))]) {
    assert.deepEqual(reviewItems(r), [cards['hello-0'], cards['hello-2']])
    assert.deepEqual({ run: r, state }, snapshot)
  }
})

test('practice review keeps the most recent occurrence, including dialogue and rule examples', () => {
  const run = practiceRun('Повторение', [
    task('read', 'hello-0'),
    task('listen', 'hello-2'),
    task('read', 'hello-0', { retry: true }),
    task('rule', 'name'),
    task('gap', 'name'),
    task('dialog', 'name-1'),
    task('order', 'name-3'),
  ])
  run.i = 6
  run.order = [1, 0]
  const before = structuredClone(run)
  assert.deepEqual(
    reviewItems(run).map((t) => t.en),
    ['Bye!', 'Hello!', 'I am Anna.', 'I am Max.', 'I am Tom.', 'What is your name?', 'My name is Max.'],
  )
  assert.deepEqual(run, before)
  run.i++
  run.finished = true
  assert.equal(reviewItems(run).at(-1), cards['name-3'])
})

function fakeButton(speed) {
  const classes = new Set()
  return {
    classes,
    dataset: { speed },
    classList: {
      add: (name) => classes.add(name),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
    },
    setAttribute(name, value) {
      this[name] = value
    },
    removeAttribute(name) {
      delete this[name]
    },
  }
}
function setup() {
  const stats = { errors: 0, requests: [], played: [] }
  class Sound {
    readyState = 0
    currentTime = 0
    load() {
      if (this.src) stats.requests.push(this.src)
    }
    removeAttribute(name) {
      delete this[name]
    }
    pause() {
      this.paused = true
    }
    play() {
      this.paused = false
      stats.played.push([this.src, this.playbackRate, this.currentTime])
      return new Promise((resolve, reject) => {
        this.reject = reject
      })
    }
  }
  const sources = Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['word' + i, i + '.mp3']))
  return { ...createPlayer(sources, () => stats.errors++, Sound), stats }
}

test('replay on both speeds uses one prepared file, resets position and ignores stale rejections', async () => {
  const { prepare, play, stop, stats } = setup()
  const normal = fakeButton('1'),
    slow = fakeButton('.72')
  const sound = prepare('word0')
  assert.equal(sound.preload, 'auto')
  assert.equal(prepare('word0'), sound)
  play(normal, 'word0')
  assert.equal(normal['aria-busy'], 'true')
  sound.readyState = 4
  sound.onplaying()
  assert(!normal.classes.has('waiting'))
  assert(!normal['aria-busy'])
  sound.currentTime = 1.3
  const reject = sound.reject
  play(slow, 'word0')
  reject(Error('previous play cancelled'))
  await Promise.resolve()
  assert.equal(stats.errors, 0)
  assert.deepEqual(stats.requests, ['0.mp3'])
  assert.deepEqual(stats.played, [
    ['0.mp3', 1, 0],
    ['0.mp3', 0.72, 0],
  ])
  assert.equal(sound.preservesPitch, true)
  assert.equal(sound.defaultPlaybackRate, 0.72)
  assert(!normal.classes.size && slow.classes.has('playing'))
  play(normal, 'word1')
  assert(sound.paused && !slow.classes.size)
  stop()
  assert(!normal.classes.size && !normal['aria-busy'])
})

test('preload errors and playback failures can be retried and an ended clip clears the button', async () => {
  const { prepare, play, stats } = setup()
  const btn = fakeButton('1')
  prepare('word1').error = new Error('offline')
  play(btn, 'word1')
  const failed = prepare('word1')
  failed.onerror()
  failed.reject(Error('same failed playback'))
  await Promise.resolve()
  assert.equal(stats.errors, 1)
  assert(!btn.classes.size && !btn['aria-busy'])
  play(btn, 'word1')
  const fresh = prepare('word1')
  assert.notEqual(fresh, failed)
  assert.equal(stats.requests.length, 3)
  fresh.ended = true
  fresh.onended()
  assert(!btn.classes.size && !btn['aria-busy'])
})

test('preparing a long dictionary releases old clips without interrupting playback', () => {
  const { prepare, play, stop } = setup()
  const active = prepare('word0')
  play(fakeButton('1'), 'word0')
  const oldest = prepare('word1')
  for (let i = 2; i < 30; i++) prepare('word' + i)
  assert.equal(oldest.src, undefined)
  assert.equal(active.src, '0.mp3')
  assert(!active.paused)
  stop()
})
