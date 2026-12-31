import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byId, cards } from '../src/course.js'
import {
  blank,
  courseRun,
  practiceRun,
  task,
  mark,
  advance,
  isInfo,
  detail,
  complete,
  reviewErrors,
  errorTasks,
  favoriteBatch,
  planLessons,
  day,
  next,
} from '../src/engine.js'
function play(s, r, wrong = () => false) {
  while (!r.finished) {
    const q = r.steps[r.i]
    if (!isInfo(q)) {
      const ok = !wrong(q)
      mark(s, r, ok, ok ? detail(q).answer : null)
    }
    advance(s, r)
  }
}
test('a failed grammar task stays in practice and lesson completion waits for correction', () => {
  const s = blank(),
    l = byId.hello,
    r = courseRun(s, l)
  play(s, r, (q) => q.type === 'gap')
  assert(r.pendingRule)
  assert.deepEqual(reviewErrors(s), [{ type: 'gap', id: 'hello' }])
  assert.equal(complete(s, l), false)
  assert.equal(s.days[day()].lessons, 0)
  assert.deepEqual(
    courseRun(s, l).steps.map((q) => q.type),
    ['rule', 'gap'],
  )
  s.mode = 'talk'
  assert.equal(reviewErrors(s).length, 0)
  assert(complete(s, l))
  s.mode = 'full'
  play(s, practiceRun('retry', [task('gap', 'hello')]))
  assert(complete(s, l))
  assert.equal(s.days[day()].lessons, 1)
  assert.equal(reviewErrors(s).length, 0)
  play(s, practiceRun('again', [task('gap', 'hello')]))
  assert.equal(s.days[day()].lessons, 1)
})
test('repeating the exact exercise kind cannot erase another error on the same word', () => {
  const s = blank(),
    r = practiceRun('test', [task('read', 'hello-0'), task('listen', 'hello-0'), task('speak', 'hello-0')])
  play(s, r, (q) => q.type !== 'read')
  assert.deepEqual(
    errorTasks(r).map((q) => q.type),
    ['listen', 'speak'],
  )
  play(s, practiceRun('read', [task('read', 'hello-0')]))
  assert.equal(reviewErrors(s).length, 2)
  play(s, practiceRun('speak', [task('speak', 'hello-0')]))
  assert.deepEqual(reviewErrors(s), [{ type: 'listen', id: 'hello-0' }])
  play(s, practiceRun('listen', [task('listen', 'hello-0')]))
  assert.equal(s.words['hello-0'].miss, 0)
  assert.deepEqual(reviewErrors(s), [])
})
test('a legacy session uses the actual retry kind on a shared card', () => {
  const r = practiceRun('test', [
    task('read', 'hello-0'),
    task('speak', 'hello-0'),
    task('speak', 'hello-0', { retry: true }),
  ])
  r.errors = ['hello-0']
  assert.deepEqual(errorTasks(r), [{ type: 'speak', id: 'hello-0' }])
})
test('all favorites rotate in groups of up to eight, with saved progress', () => {
  for (const n of [1, 8, 9, 10, 16, 19, 48]) {
    let s = blank()
    s.mode = 'trip'
    const ids = Object.keys(cards)
      .filter((id) => byId[cards[id].lesson].level === 'Trip')
      .slice(0, n)
    s.favorites = ids
    const received = []
    for (let i = 0; i < Math.ceil(n / 8); i++) {
      const batch = favoriteBatch(s, ids)
      assert(batch.length <= 8)
      received.push(...batch)
      const r = practiceRun(
        'star',
        batch.map((id) => task('read', id)),
      )
      r.favoriteMode = s.mode
      play(s, r)
      s = JSON.parse(JSON.stringify(s))
    }
    assert.deepEqual(received, ids)
    assert.deepEqual(favoriteBatch(s, ids), ids.slice(0, 8))
  }
})
test('a route starting at A1 counts only 32 lessons and retains optional basics', () => {
  const s = blank()
  s.start = 'A1'
  assert.equal(planLessons(s).length, 32)
  for (const l of planLessons(s)) play(s, courseRun(s, l))
  assert(!next(s))
  assert.equal(complete(s, byId.hello), false)
  s.start = 'A0'
  assert.equal(next(s).id, 'hello')
})
