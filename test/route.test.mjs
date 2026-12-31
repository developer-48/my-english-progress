import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lessons, byId, cards, units } from '../src/course.js'
import { conversations } from '../src/activities.js'
import {
  blank,
  day,
  daily,
  checkWriting,
  courseRun,
  examRun,
  practiceRun,
  task,
  exampleFor,
  complete,
  checked,
  destination,
  inProgress,
  detail,
  mark,
  advance,
  isInfo,
  normalizeProgress,
  unitReady,
  snapshotCredits,
  reviewQueue,
  planLessons,
  reviewErrors,
  unitsInPlan,
} from '../src/engine.js'

function finish(s, r, correct = () => true) {
  let limit = 60
  while (!r.finished) {
    assert(--limit > 0)
    const q = r.steps[r.i]
    if (!isInfo(q) && !r.result) {
      const ok = correct(q, r)
      mark(s, r, ok, ok ? detail(q).answer : null)
    }
    advance(s, r)
  }
  return r
}
for (const [mode, start, count, checks] of [
  ['full', 'A0', 100, 20],
  ['talk', 'A0', 94, 19],
  ['trip', 'A0', 12, 3],
  ['full', 'A1', 68, 14],
  ['talk', 'A1', 68, 14],
]) {
  test([mode, start, 'routes through every lesson and assessment exactly once'].join(' '), () => {
    const s = { ...blank(), mode, start }
    let passed = 0,
      exams = 0
    for (const u of unitsInPlan(s)) {
      const list = planLessons(s).filter((l) => units[l.unit] === u)
      for (const l of list) {
        assert.equal(destination(s).lesson, l)
        assert(!unitReady(s, u))
        const r = finish(s, courseRun(s, l))
        assert(r.settled)
        assert.equal(daily(s).lessons, ++passed)
      }
      assert(unitReady(s, u))
      assert.equal(destination(s).unit, u)
      const assessment = examRun(s, u)
      assert.equal(assessment.steps.length, list.length * 2)
      for (const l of list)
        assert.equal(assessment.steps.filter((q) => (cards[q.id]?.lesson || q.id) === l.id).length, 2)
      if (mode !== 'full') assert(!assessment.steps.some((q) => ['write', 'story', 'gap'].includes(q.type)))
      finish(s, assessment)
      assert(assessment.passed && checked(s, u))
      assert.equal(daily(s).lessons, passed)
      exams++
    }
    assert.deepEqual(destination(s), {})
    assert.equal(passed, count)
    assert.equal(exams, checks)
  })
}
test('every main lesson has two models, new grammar, reading, writing and 8–15 exercises', () => {
  const main = lessons.filter((l) => l.level !== 'Trip')
  for (const l of main) {
    const g = detail(task('gap', l.id)),
      story = detail(task('story', l.id)),
      w = detail(task('write', l.id))
    assert(l.model.contrast && l.model.ru && exampleFor(l).ru && l.story.question)
    assert.notEqual(exampleFor(l).en, l.model.en)
    assert(![exampleFor(l).en, l.model.en, ...l.terms.map((t) => t.en)].includes(g.full), l.id)
    assert.equal(g.gap.replace('___', g.answer), g.full)
    for (const d of [story, g]) {
      assert.equal(new Set(d.options).size, 3)
      assert(d.options.every(Boolean) && d.options.includes(d.answer))
    }
    assert(checkWriting(w.parts.join(' '), w.answer))
    for (const right of [0, 9, 12]) {
      const s = blank()
      Object.assign(daily(s), { answers: 12, right })
      const qs = courseRun(s, l).steps.filter((q) => !isInfo(q))
      assert(qs.length >= 8 && qs.length <= 15)
      for (const k of ['listen', 'gap', 'dialog', 'story', 'write']) assert(qs.some((q) => q.type === k))
    }
  }
  for (const u of units) {
    const [first, second, prompt] = conversations[u.id]
    assert(prompt && first !== second)
    for (const id of [first, second]) assert(u.items.includes(byId[id]))
  }
})
test('keyboard accepts common contractions, case and punctuation but checks the word order', () => {
  assert(checkWriting("  I'M   fine!", 'I am fine.'))
  assert(checkWriting('We are here', 'We’re here.'))
  assert(checkWriting("she doesn't like tea", 'She does not like tea.'))
  assert(!checkWriting('She like tea', 'She likes tea.'))
  assert(!checkWriting('Fine I am', 'I am fine.'))
})
test('final answer commits credit before feedback closes, including after reload', () => {
  const s = blank(),
    r = (s.runs['full-hello'] = courseRun(s, byId.hello))
  s.resume.full = 'hello'
  while (r.i < r.steps.length - 1) {
    if (!isInfo(r.steps[r.i])) mark(s, r, true, 'ok')
    advance(s, r)
  }
  assert.equal(destination(s).lesson, byId.hello)
  mark(s, r, true, 'ok')
  assert(!r.finished && r.settled && !inProgress(r))
  assert.equal(s.resume.full, undefined)
  const copy = normalizeProgress(JSON.parse(JSON.stringify(s)))
  assert.equal(destination(copy).lesson, byId.name)
  const old = copy.runs['full-hello']
  mark(copy, old, false, null)
  advance(copy, old)
  advance(copy, old)
  assert.equal(daily(copy).lessons, 1)
  assert.equal(daily(copy).answers, r.count)
})
test('a failed check preserves all credits and requires a fresh 75% attempt', () => {
  const s = blank(),
    u = units[0]
  for (const l of u.items) finish(s, courseRun(s, l))
  for (const right of [5, 6, 0]) {
    const r = finish(s, examRun(s, u), (_, r) => r.count < right)
    assert.equal(r.steps.length, 8)
    assert.equal(r.count, 8)
    assert.equal(r.passed, right >= 6)
    assert.equal(checked(s, u), right !== 5)
    assert.equal(daily(s).lessons, 4)
    assert.equal(Object.keys(s.done).length, 4)
    if (right === 5) assert.equal(destination(s).unit, u)
    else assert.equal(destination(s).lesson, byId.abc0)
  }
})
test('do not resume a stale lower level or completed lesson, including a failed replay', () => {
  const s = blank()
  s.mode = 'talk'
  s.resume.talk = 'hello'
  s.runs['talk-hello'] = courseRun(s, byId.hello)
  s.start = 'A1'
  assert.equal(destination(s).lesson, byId.from)
  s.start = 'A0'
  s.mode = 'full'
  finish(s, courseRun(s, byId.hello))
  s.mode = 'talk'
  assert.equal(destination(s).lesson, byId.name)
  finish(s, courseRun(s, byId.hello), () => false)
  assert.equal(destination(s).lesson, byId.name)
  assert.equal(daily(s).lessons, 1)
})
test('0.1 profile retains credit, original active steps and previous gap, without fake points', () => {
  const s = blank()
  delete s.checks
  delete s.credits
  delete s.rules
  delete s.failed
  s.done.hello = ['core', 'listen', 'dialog', 'speak', 'rule']
  const r = (s.runs['full-name'] = {
    lesson: 'name',
    parts: ['core', 'listen', 'dialog', 'speak', 'order', 'rule'],
    steps: [{ type: 'gap', id: 'name', seed: 0.65 }],
    i: 0,
    right: 0,
    count: 0,
    errors: [],
  })
  s.resume.full = 'name'
  const before = structuredClone(r.steps)
  normalizeProgress(s)
  normalizeProgress(s)
  assert(complete(s, byId.hello))
  assert.equal(destination(s).lesson, byId.name)
  assert.deepEqual(r.steps, before)
  assert.equal(detail(r.steps[0]).answer, byId.name.grammar.answer)
  assert.equal(daily(s).lessons, 0)
  finish(s, r)
  assert(complete(s, byId.name))
  assert.equal(daily(s).lessons, 1)
  assert.equal(destination(s).lesson, byId.kind)
})
test('adding features to a custom mode retains credits without granting them to another mode', () => {
  const s = blank()
  s.mode = 'c1'
  s.custom.c1 = { features: [] }
  finish(s, courseRun(s, byId.name))
  snapshotCredits(s)
  s.custom.c1.features.push('write', 'text')
  assert(complete(s, byId.name))
  s.mode = 'full'
  assert(!complete(s, byId.name))
})
test('rules use spaced review with words, are excluded from talk, and do not inflate course totals', () => {
  const s = blank()
  finish(s, practiceRun('Review', [task('gap', 'hello')]))
  assert.equal(s.rules.hello.due, day(1))
  assert.deepEqual(reviewQueue(s), [])
  s.rules.hello.due = day()
  const q = reviewQueue(s)[0]
  assert.equal(q.type, 'gap')
  assert.equal(courseRun(s, byId.name).steps[0].review, true)
  finish(s, practiceRun('Review', [task(q.type, q.id)]))
  assert.equal(s.rules.hello.due, day(3))
  assert.equal(daily(s).lessons, 0)
  finish(
    s,
    practiceRun('Review', [task('gap', 'hello'), task('story', 'name'), task('write', 'kind')]),
    () => false,
  )
  assert.equal(reviewQueue(s).length, 1)
  assert.equal(reviewErrors(s).length, 3)
  s.mode = 'talk'
  assert.equal(reviewQueue(s).length, 0)
  assert.equal(reviewErrors(s).length, 0)
})
