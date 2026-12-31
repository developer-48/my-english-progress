import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, statSync } from 'node:fs'
import { lessons, byId, cards, placement } from '../src/course.js'
import { records } from '../src/sounds.js'
import {
  blank,
  profile,
  path,
  features,
  courseRun,
  practiceRun,
  task,
  isInfo,
  detail,
  mark,
  advance,
  next,
  complete,
  day,
  daily,
  due,
  streak,
  returning,
  testChoice,
} from '../src/engine.js'
import { openStore } from '../src/store.js'
const finish = (s, r, ok = true) => {
  let limit = 80
  while (!r.finished && --limit) {
    const q = r.steps[r.i]
    assert(q)
    const d = detail(q)
    assert(d.answer && d.sound)
    if (!isInfo(q)) {
      if (q.type === 'write') {
        assert(d.parts.length)
        assert.equal(d.parts.length, d.options.length)
      } else if (q.type !== 'order') {
        assert(d.options.includes(d.answer))
        assert.equal(new Set(d.options).size, d.options.length)
      } else {
        assert(d.parts.length > 1)
        assert.notEqual(d.options.map((k) => d.parts[k]).join(' '), d.answer)
      }
      mark(s, r, ok, ok ? d.answer : null)
      const n = r.count
      mark(s, r, false, null)
      assert.equal(r.count, n)
    }
    advance(s, r)
  }
  assert(limit, 'no infinite retry loop')
}
test('content integrity, unique ids, correct grammar and audio', () => {
  assert.equal(lessons.length, 112)
  assert.equal(lessons.length, Object.keys(byId).length)
  assert.equal(Object.keys(cards).length, 455)
  assert.equal(lessons.filter((l) => l.level === 'A1').length, 68)
  const sounds = records()
  assert.equal(Object.keys(sounds).length, 850)
  for (const file of Object.values(sounds)) {
    assert(existsSync('voices/' + file + '.mp3'))
    assert(statSync('voices/' + file + '.mp3').size > 2200)
  }
  for (const l of lessons) {
    assert(l.title && l.goal && l.scene.reply && l.scene.why)
    for (const t of l.terms) assert(t.en && t.ru && t.tip && sounds[t.sound])
    if (l.grammar) {
      const g = l.grammar
      assert(g.explain && g.full && !g.full.includes('___') && g.translation && sounds[g.full])
      assert.equal(g.wrong.length, 2)
    }
  }
  assert.equal(
    Object.values(cards)
      .filter((t) => t.sound.length === 1)
      .map((t) => t.sound)
      .join(''),
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  )
})
for (const [mode, n] of [
  ['full', 100],
  ['talk', 94],
  ['trip', 12],
]) {
  test('complete course in ' + mode, () => {
    const s = blank()
    s.mode = mode
    const list = path(s)
    assert.equal(list.length, n)
    for (const l of list) {
      assert.equal(next(s), l)
      const r = courseRun(s, l)
      if (mode !== 'full') assert(!r.steps.some((q) => ['rule', 'gap', 'order'].includes(q.type)))
      finish(s, r)
      assert(complete(s, l))
    }
    assert(!next(s))
    assert.equal(daily(s).lessons, n)
  })
}
test('all custom exercise combinations form a playable lesson', () => {
  for (let mask = 0; mask < 2 ** features.length; mask++) {
    const s = blank()
    s.mode = 'custom'
    s.custom.custom = { features: features.filter((f, i) => mask & (1 << i)).map((f) => f[0]) }
    for (const id of ['hello', 'name', 'abc0', 'family', 'airport']) {
      const l = byId[id],
        r = courseRun(s, l)
      assert(r.steps.length)
      for (const f of ['listen', 'order', 'dialog', 'rule', 'speak', 'write', 'text'])
        if (!profile(s).features.includes(f))
          assert(!r.steps.find((q) => q.type === (f === 'text' ? 'story' : f)))
      finish(s, r)
    }
  }
})
test('completed spoken course can be supplemented without repeating completed sections', () => {
  const s = blank()
  s.mode = 'talk'
  finish(s, courseRun(s, byId.name))
  s.mode = 'full'
  const r = courseRun(s, byId.name)
  assert.deepEqual(
    r.steps.map((q) => q.type),
    ['rule', 'gap', 'order', 'story', 'write'],
  )
  finish(s, r)
  assert(complete(s, byId.name))
  s.mode = 'trip'
  assert.equal(next(s).id, 'airport')
})
test('failed steps return later, all skips do not pass and never loop', () => {
  const s = blank(),
    r = courseRun(s, byId.hello)
  finish(s, r, false)
  assert(r.needsReview)
  assert(!complete(s, byId.hello))
  assert.equal(daily(s).lessons, 0)
  assert.equal(r.steps.filter((q) => q.retry).length, r.count / 2)
})
test('spaced reviews, intervals, adaptive pacing and a gap in study', () => {
  const s = blank(),
    id = 'hello-0'
  const run = () => practiceRun('review', [task('read', id)])
  finish(s, run())
  assert.equal(s.words[id].due, day(1))
  finish(s, run())
  assert.equal(s.words[id].stage, 1)
  s.words[id].due = day()
  finish(s, run())
  assert.equal(s.words[id].due, day(3))
  finish(s, run(), false)
  assert(due(s).includes(id))
  s.days[day(-5)] = s.days[day()]
  delete s.days[day()]
  assert(returning(s))
  assert(courseRun(s, byId.name).steps[0].review)
  assert.equal(streak(s), 0)
  const normal = courseRun(blank(), byId.name)
  daily(s).answers = 40
  daily(s).right = 40
  s.words[id].due = day(1)
  assert(courseRun(s, byId.name).steps.length < normal.steps.length)
  assert.equal(streak(s), 1)
})
test('all five diagnostic results, no extra test items', () => {
  for (let p = 0; p <= 4; p++) {
    const s = blank()
    s.test = { answers: [], result: 'A0' }
    while (!s.test.finished && s.test.answers.length < 13)
      testChoice(s, s.test.answers.length < p * 3 ? 0 : 3)
    assert.equal(s.level, p ? placement[p - 1][0] : 'A0')
    assert.equal(s.test.answers.length, Math.min(p + 1, 4) * 3)
    assert.equal(next(s).level, p ? 'A1' : 'A0')
  }
})
const mock = () => ({
  m: {},
  getKeys(cb) {
    cb(null, Object.keys(this.m))
  },
  removeItems(keys, cb) {
    for (const k of keys) delete this.m[k]
    cb(null, true)
  },
  getItem(k, cb) {
    cb(null, this.m[k] || '')
  },
  setItem(k, v, cb) {
    assert(v.length <= 4096)
    this.m[k] = v
    cb(null, true)
  },
  getItems(keys, cb) {
    cb(null, Object.fromEntries(keys.map((k) => [k, this.m[k]])))
  },
})
function disk() {
  const m = new Map()
  return {
    m,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
    get length() {
      return m.size
    },
    key: (i) => [...m.keys()][i],
  }
}
const create = (cloud, storage = disk(), notify = () => {}) =>
  openStore(
    cloud
      ? { CloudStorage: cloud, initDataUnsafe: { user: { id: 123 } }, isVersionAtLeast: () => true }
      : null,
    notify,
    () => {},
    storage,
  )
const headers = (api) => Object.keys(api.m).filter((k) => k.startsWith('eng2_h_'))
test('cloud restore, segments, conflict detection and partial write resilience', async () => {
  const api = mock(),
    d = disk()
  let status
  const a = await create(api, d, (v) => (status = v))
  a.state.large = 'проверка 🧡'.repeat(3000)
  a.save()
  await a.push()
  assert.equal(status, 'cloud')
  const original = structuredClone(a.state)
  assert.deepEqual((await create(api)).state, original)
  const set = api.setItem
  api.setItem = function (k, v, cb) {
    if (k.endsWith('_2')) cb(Error('fail'))
    else set.call(this, k, v, cb)
  }
  a.state.theme = 'dark'
  a.save()
  await a.push()
  assert.equal(status, 'offline')
  assert.equal(headers(api).length, 1)
  assert.deepEqual((await create(api)).state, original)
  api.setItem = set
  await a.refresh()
  assert.equal(status, 'cloud')
  assert.deepEqual((await create(api)).state, a.state)
})
test('account separation, offline fallback, cloud resume on another device', async () => {
  const m = new Map()
  globalThis.localStorage = { getItem: (k) => m.get(k), setItem: (k, v) => m.set(k, v) }
  const api = mock(),
    tg = { initDataUnsafe: { user: { id: 123 } }, isVersionAtLeast: () => true, CloudStorage: api }
  let status
  const a = await openStore(tg, (x) => (status = x))
  a.state.theme = 'dark'
  a.state.runs.hello = courseRun(a.state, byId.hello)
  a.save()
  await a.push()
  assert.equal(status, 'cloud')
  m.clear()
  const b = await openStore(tg, (x) => (status = x))
  assert.deepEqual(b.state, a.state)
  const other = await openStore(
    { ...tg, initDataUnsafe: { user: { id: 32 } }, CloudStorage: mock() },
    () => {},
  )
  assert.equal(other.state.theme, null)
  const c = await openStore({ ...tg, CloudStorage: null }, (x) => (status = x))
  assert.equal(status, 'offline')
  assert.equal(c.state.theme, 'dark')
})
test('separate greeting and farewell in the first lesson', () => {
  for (const t of ['read', 'listen', 'reverse']) {
    const d = detail(task(t, 'hello-0'))
    assert(!d.options.includes('Привет!') && !d.options.includes('Hi!'))
  }
})
test('speaking is optional and its self-assessment can be retried', () => {
  const s = blank()
  s.mode = 'trip'
  const r = courseRun(s, byId.taxi)
  assert(r.steps.some((q) => q.type === 'speak'))
  const m = practiceRun('self', [task('speak', 'taxi-0')])
  mark(s, m, false, null)
  advance(s, m)
  assert.equal(m.steps[m.i].retry, true)
  mark(s, m, true, 'ok')
  advance(s, m)
  assert.equal(m.finished, true)
  assert.equal(m.right, 1)
})
test('a stale local tab cannot reset study by setting a preference', async () => {
  const d = disk(),
    a = await create(null, d)
  a.state.started = true
  a.save()
  const b = await create(null, d)
  a.state.runs['full-hello'] = courseRun(a.state, byId.hello)
  a.state.runs['full-hello'].i = 2
  a.save()
  b.state.theme = 'dark'
  b.save()
  const read = await create(null, d)
  assert.equal(read.state.theme, 'dark')
  assert.equal(read.state.runs['full-hello'].i, 2)
  assert.equal(read.choices.length, 0)
})
test('overlapping local study yields a durable choice and stores the other copy', async () => {
  const d = disk(),
    a = await create(null, d)
  a.state.started = true
  a.save()
  const b = await create(null, d)
  a.state.resume.full = 'hello'
  a.save()
  b.state.resume.full = 'name'
  b.save()
  assert.equal(b.choices.length, 2)
  const next = await create(null, d)
  assert.equal(next.choices.length, 2)
  assert(next.resolve(next.choices.findIndex((s) => s.resume.full === 'name')))
  const read = await create(null, d)
  assert.equal(read.state.resume.full, 'name')
  assert.equal(read.choices.length, 0)
  assert.equal(read.recovery[0].resume.full, 'hello')
})
test('late settings update in cloud merges with lesson, including a restart before push', async () => {
  for (const immediate of [true, false]) {
    const api = mock(),
      a = await create(api)
    a.state.started = true
    a.save()
    await a.push()
    const bDisk = disk()
    const b = await create(api, bDisk)
    a.state.resume.full = 'name'
    a.state.words['hello-0'] = { stage: 1, due: day(1), miss: 0 }
    a.save()
    await a.push()
    b.state.theme = 'dark'
    b.save()
    const c = immediate ? b : await create(api, bDisk)
    await c.push()
    const fresh = await create(api)
    assert.equal(fresh.state.resume.full, 'name')
    assert.equal(fresh.state.theme, 'dark')
    assert.equal(fresh.choices.length, 0)
    assert.equal(headers(api).length, 1)
  }
})
test('offline changes on both devices are preserved across conflict and restart', async () => {
  const api = mock(),
    d = disk(),
    a = await create(api)
  a.state.started = true
  a.save()
  await a.push()
  const b = await create(api, d)
  a.state.resume.full = 'kind'
  a.save()
  await a.push()
  b.state.resume.full = 'name'
  b.save()
  await b.push()
  assert.equal(b.choices.length, 2)
  const reloaded = await create(api, d)
  assert.equal(reloaded.choices.length, 2)
  assert.equal((await create(api)).state.resume.full, 'kind')
  assert(reloaded.resolve(reloaded.choices.findIndex((x) => x.resume.full === 'name')))
  await reloaded.push()
  assert.equal((await create(api)).state.resume.full, 'name')
  const withBackup = await create(api, d)
  assert.equal(withBackup.recovery[0].resume.full, 'kind')
  assert.equal(withBackup.choices.length, 0)
})
test('simultaneous multi-part writers never mix chunks and a third client can reconcile', async () => {
  const api = mock(),
    a = await create(api)
  a.state.started = true
  a.save()
  await a.push()
  const b = await create(api)
  a.state.large = 'A'.repeat(5500)
  a.save()
  b.state.large = 'B'.repeat(5500)
  b.save()
  await Promise.all([a.push(), b.push()])
  const c = await create(api)
  assert.equal(c.choices.length, 2)
  assert.deepEqual(new Set(c.choices.map((x) => x.large)), new Set([a.state.large, b.state.large]))
  assert(c.resolve(0))
  await c.push()
  const next = await create(api)
  assert.equal(next.choices.length, 0)
  assert.equal(headers(api).length, 1)
  assert.equal(next.state.large, c.state.large)
})
test('legacy cloud and browser state upgraded without losing the lesson', async () => {
  const d = disk(),
    api = mock(),
    legacy = blank()
  delete legacy.starSeen
  delete legacy.mistakes
  delete legacy.pendingRules
  legacy.started = true
  legacy.modified = 137
  legacy.resume.full = 'hello'
  legacy.runs['full-hello'] = courseRun(legacy, byId.hello)
  legacy.runs['full-hello'].i = 2
  const txt = JSON.stringify(legacy)
  d.setItem('english-v1-123', txt)
  api.m.eng1_head = JSON.stringify({ n: 1, time: 137, slot: 1 })
  api.m.eng1_1_0 = txt
  const a = await create(api, d)
  assert.equal(a.choices.length, 0)
  a.state.theme = 'dark'
  a.save()
  await a.push()
  const fresh = await create(api)
  assert.equal(fresh.state.runs['full-hello'].i, 2)
  assert.equal(fresh.state.theme, 'dark')
  assert.deepEqual(fresh.state.mistakes, {})
})
test('a long offline session keeps its common cloud revision', async () => {
  const api = mock(),
    d = disk(),
    a = await create(api, d)
  a.state.started = true
  a.save()
  await a.push()
  for (let i = 0; i < 120; i++) {
    a.state.counter = i
    a.save()
  }
  await a.push()
  assert.equal(a.choices.length, 0)
  assert.equal((await create(api)).state.counter, 119)
  assert.equal(headers(api).length, 1)
})
test('a confirmed local decision closes an existing choice in another tab without reverting it', async () => {
  const d = disk(),
    a = await create(null, d)
  a.state.started = true
  a.save()
  const b = await create(null, d)
  a.state.resume.full = 'hello'
  a.save()
  b.state.resume.full = 'name'
  b.save()
  assert.equal(b.choices.length, 2)
  const other = await create(null, d)
  const pick = other.choices.findIndex((x) => x.resume.full === 'hello')
  assert(other.resolve(pick))
  await b.refresh()
  assert.equal(b.choices.length, 0)
  assert.equal(b.state.resume.full, 'hello')
  assert.equal(b.recovery[0].resume.full, 'name')
  b.state.theme = 'dark'
  b.save()
  assert.equal((await create(null, d)).state.resume.full, 'hello')
})
test('unavailable cloud listing cannot overwrite the last committed lesson', async () => {
  const api = mock(),
    d = disk(),
    a = await create(api, d)
  a.state.started = true
  a.state.resume.full = 'hello'
  a.save()
  await a.push()
  const snapshot = structuredClone(api.m)
  const list = api.getKeys
  delete api.getKeys
  let status
  const offline = await create(api, d, (v) => (status = v))
  offline.state.resume.full = 'name'
  offline.save()
  await offline.push()
  assert.equal(status, 'offline')
  assert.deepEqual(api.m, snapshot)
  assert.equal((await create(null, d)).state.started, false)
  api.getKeys = list
  await offline.refresh()
  assert.equal((await create(api)).state.resume.full, 'name')
})
test('simultaneous independent changes converge after a new session without an endless write loop', async () => {
  const api = mock(),
    a = await create(api)
  a.state.started = true
  a.save()
  await a.push()
  const b = await create(api)
  a.state.theme = 'dark'
  a.save()
  b.state.resume.full = 'hello'
  b.save()
  await Promise.all([a.push(), b.push()])
  const c = await create(api)
  await c.push()
  assert.equal(c.choices.length, 0)
  assert.equal(c.state.resume.full, 'hello')
  assert.equal(c.state.theme, 'dark')
  assert.equal(headers(api).length, 1)
})
test('a fresh offline window receives its cloud lesson as soon as the connection returns', async () => {
  const api = mock(),
    a = await create(api)
  a.state.started = true
  a.state.resume.full = 'hello'
  a.save()
  await a.push()
  const list = api.getKeys
  api.getKeys = (cb) => cb(Error('offline'))
  const b = await create(api)
  assert.equal(b.state.started, false)
  api.getKeys = list
  await b.refresh()
  assert.equal(b.choices.length, 0)
  assert.equal(b.state.resume.full, 'hello')
  assert.equal(headers(api).length, 1)
})
test('first use without a connection never hides a real lesson on either side', async () => {
  for (const newLesson of [false, true]) {
    const api = mock(),
      a = await create(api)
    a.state.started = true
    a.state.resume.full = 'hello'
    a.save()
    await a.push()
    const list = api.getKeys
    api.getKeys = (cb) => cb(Error('offline'))
    const b = await create(api)
    b.state.theme = 'dark'
    if (newLesson) {
      b.state.started = true
      b.state.resume.full = 'name'
    }
    b.save()
    api.getKeys = list
    await b.refresh()
    if (newLesson) {
      assert.equal(b.choices.length, 2)
      assert.deepEqual(new Set(b.choices.map((x) => x.resume.full)), new Set(['hello', 'name']))
    } else {
      assert.equal(b.choices.length, 0)
      assert.equal(b.state.theme, 'dark')
      assert.equal(b.state.resume.full, 'hello')
    }
    assert.equal((await create(api)).state.resume.full, 'hello')
  }
})
