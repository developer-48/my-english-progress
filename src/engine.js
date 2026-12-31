import { cards, lessons, units, byId, placement, levels } from './course.js'
export const features = [
  ['letters', 'Алфавит и чтение', 'Буквы, звуки и сочетания'],
  ['rule', 'Грамматика', 'Объяснение и задание на правило'],
  ['listen', 'Аудирование', 'Узнавать фразы на слух'],
  ['dialog', 'Диалоги', 'Отвечать в жизненных ситуациях'],
  ['speak', 'Говорение', 'Сказать по памяти и свериться с записью'],
  ['order', 'Сборка фраз', 'Расставлять слова по порядку'],
  ['text', 'Чтение', 'Записки, объявления и короткие истории'],
  ['write', 'Письмо', 'Печатать фразы или собирать их с подсказкой'],
  ['review', 'Повторение', 'Возвращать сложные слова в уроки'],
]
export const widgets = [
  ['goal', 'Цель на день'],
  ['review', 'Повторение'],
  ['week', 'Неделя'],
  ['road', 'Ближайшие уроки'],
]
export const metrics = [
  ['lessons', 'Уроки'],
  ['words', 'Слова и фразы'],
  ['streak', 'Серия дней'],
  ['accuracy', 'Точность'],
  ['time', 'Время занятий'],
  ['answers', 'Ответы'],
  ['chart', 'Занятия по дням'],
  ['badges', 'Достижения'],
]
export const presets = {
  trip: {
    name: 'Английский в поездке',
    track: 'trip',
    features: ['listen', 'dialog', 'speak', 'review'],
    widgets: ['road', 'goal', 'review'],
    metrics: ['lessons', 'words', 'time', 'accuracy', 'badges'],
  },
  full: {
    name: 'С нуля с грамматикой',
    features: features.map((x) => x[0]),
    widgets: widgets.map((x) => x[0]),
    metrics: metrics.map((x) => x[0]),
  },
  talk: {
    name: 'Разговорный',
    features: ['listen', 'dialog', 'speak', 'review'],
    widgets: ['goal', 'review', 'week'],
    metrics: ['streak', 'words', 'time', 'accuracy', 'chart'],
  },
}
export function blank() {
  return {
    version: 1,
    started: false,
    level: null,
    start: 'A0',
    mode: 'full',
    custom: {},
    theme: null,
    goal: { kind: 'answers', n: 5 },
    test: null,
    done: {},
    words: {},
    days: {},
    runs: {},
    resume: {},
    favorites: [],
    mistakes: {},
    pendingRules: {},
    checks: {},
    rules: {},
    failed: {},
    credits: {},
    starSeen: {},
    modified: 0,
  }
}
export const profile = (s) => s.custom[s.mode] || presets[s.mode]
export const active = (s, k) => profile(s).features.includes(k)
export const travel = (s) => profile(s).track === 'trip'
export const path = (s) =>
  lessons.filter((l) => (l.level === 'Trip') === travel(s) && (active(s, 'letters') || !l.alphabet))
export const day = (offset = 0, now = new Date()) => {
  const d = new Date(now)
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export const daily = (s) => (s.days[day()] ??= { answers: 0, right: 0, seconds: 0, lessons: 0 })
export function streak(s) {
  let n = 0,
    off = s.days[day()]?.answers ? 0 : -1
  while (s.days[day(off - n)]?.answers) n++
  return n
}
export function totals(s) {
  const sum = { answers: 0, right: 0, seconds: 0, lessons: 0 }
  for (const v of Object.values(s.days)) for (const k of Object.keys(sum)) sum[k] += v[k]
  return sum
}
export const learned = (s) =>
  Object.keys(s.words).filter(
    (k) =>
      cards[k] &&
      (byId[cards[k].lesson].level === 'Trip') === travel(s) &&
      (active(s, 'letters') || !byId[cards[k].lesson].alphabet),
  )
function scheduled(ids, records) {
  const today = day()
  return ids
    .filter((id) => records[id]?.due <= today)
    .sort((a, b) => records[b].miss - records[a].miss || records[a].due.localeCompare(records[b].due))
}
export const due = (s) => scheduled(learned(s), s.words)
export function reviewQueue(s) {
  const words = due(s).map((id) => ({ type: 'read', id }))
  if (!active(s, 'rule') || travel(s)) return words
  const rules = scheduled(
    path(s).map((l) => l.id),
    s.rules,
  ).map((id) => ({ type: 'gap', id }))
  // Keep the first practice batch varied even with a long backlog of words.
  const result = []
  for (let i = 0; i < Math.max(words.length, rules.length); i++) {
    if (words[i]) result.push(words[i])
    if (rules[i]) result.push(rules[i])
  }
  return result
}
export const returning = (s) => {
  const last = Object.keys(s.days)
    .filter((d) => s.days[d].answers)
    .sort()
    .at(-1)
  return last && last <= day(-3)
}
export function pieces(s, l) {
  const p = ['core']
  if (active(s, 'listen')) p.push('listen')
  if (active(s, 'dialog')) p.push('dialog')
  if (active(s, 'speak') && !l.alphabet) p.push('speak')
  if (active(s, 'order') && l.terms.some((t) => t.en.includes(' ') && t.sound.length > 1)) p.push('order')
  if (active(s, 'rule') && l.grammar) p.push('rule')
  if (active(s, 'write') && l.model) p.push('write')
  if (active(s, 'text') && l.story) p.push('text')
  return p
}
export function snapshotCredits(s) {
  const prior = new Set(s.credits[s.mode] || [])
  for (const l of path(s)) if (complete(s, l)) prior.add(l.id)
  s.credits[s.mode] = [...prior]
}
export const missingParts = (s, l) => pieces(s, l).filter((p) => !s.done[l.id]?.includes(p))
export const complete = (s, l) => s.credits?.[s.mode]?.includes(l.id) || missingParts(s, l).length === 0
const levelIndex = (id) => levels.findIndex(([k]) => k === id)
export const inPlan = (s, l) => travel(s) || levelIndex(l.level) >= levelIndex(s.start)
export const planLessons = (s) => path(s).filter((l) => inPlan(s, l))
export const next = (s) => planLessons(s).find((l) => !complete(s, l))
export const unitsInPlan = (s) => [...new Set(planLessons(s).map((l) => units[l.unit]))]
export const checked = (s, u) => !!s.checks?.[s.mode]?.[u.id]
export const checkKey = (s, u) => s.mode + '-exam-' + u.id
export const inProgress = (r) => r && !r.finished && !r.settled
export const unitReady = (s, u) => {
  const items = path(s).filter((l) => units[l.unit] === u)
  return items.length > 0 && items.every((l) => complete(s, l))
}
// Ignore stale resume pointers after a level change, cross-mode credit or a failed replay.
export function destination(s) {
  const list = planLessons(s)
  const resume = byId[s.resume[s.mode]]
  if (resume && list.includes(resume) && !complete(s, resume) && inProgress(s.runs[s.mode + '-' + resume.id]))
    return { lesson: resume }
  for (const unit of unitsInPlan(s)) {
    const lesson = list.find((l) => units[l.unit] === unit && !complete(s, l))
    if (lesson) return { lesson }
    if (!checked(s, unit)) return { unit }
  }
  return {}
}
export function examRun(s, u) {
  const questions = []
  const list = path(s).filter((l) => units[l.unit] === u)
  for (const [i, l] of list.entries()) {
    const pick = shuffle(l.terms)
    const first =
      active(s, 'rule') && l.grammar
        ? task('gap', l.id)
        : active(s, 'dialog')
          ? task('dialog', l.scene.reply.id)
          : task('reverse', pick[0].id)
    const kinds = []
    if (active(s, 'listen')) kinds.push('listen')
    if (active(s, 'text') && l.story) kinds.push('story')
    if (active(s, 'write') && l.model) kinds.push('write')
    if (active(s, 'dialog') && first.type !== 'dialog') kinds.push('dialog')
    const kind = kinds[i % kinds.length] || 'read'
    const id = ['write', 'story'].includes(kind)
      ? l.id
      : kind === 'dialog'
        ? l.scene.reply.id
        : pick.find((t) => t.id !== first.id).id
    questions.push(first, task(kind, id))
  }
  return {
    ...practiceRun('Проверка · ' + u.title, shuffle(questions)),
    exam: u.id,
    pass: Math.ceil(questions.length * 0.75),
  }
}
export function checkWriting(value, expected) {
  // Ignore keyboard punctuation and expanded contractions, but keep word order.
  const norm = (text) =>
    String(text)
      .toLowerCase()
      .replaceAll('’', "'")
      .replace(
        /\b(i'm|i'll|we're|he's|she's|it's|isn't|aren't|can't|don't|doesn't|i'd|won't|didn't)\b/g,
        (m) =>
          ({
            "i'm": 'i am',
            "i'll": 'i will',
            "we're": 'we are',
            "he's": 'he is',
            "she's": 'she is',
            "it's": 'it is',
            "isn't": 'is not',
            "aren't": 'are not',
            "can't": 'cannot',
            "don't": 'do not',
            "doesn't": 'does not',
            "i'd": 'i would',
            "won't": 'will not',
            "didn't": 'did not',
          })[m],
      )
      .replace(/[.,!?;:]/g, '')
      .replace(/[-\s]+/g, ' ')
      .trim()
  return norm(value) === norm(expected)
}

export function shuffle(items) {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function task(type, id, extra = {}) {
  return { type, id, seed: Math.random(), ...(type === 'gap' ? { fresh: true } : {}), ...extra }
}
export function courseRun(s, l) {
  const all = pieces(s, l)
  const missing = missingParts(s, l)
  const parts = missing.length ? missing : all
  const steps = []
  const good = totals(s)
  const fast = good.answers >= 12 && good.right / good.answers >= 0.88
  const weak = good.answers >= 5 && good.right / good.answers < 0.65
  const t = l.terms.map((t) => t.id)
  if (l.id === 'hello') [t[1], t[2]] = [t[2], t[1]]
  if (parts.includes('core')) {
    // Brief encounters, followed by checks after each pair. The first screen needs no keyboard.
    for (let i = 0; i < t.length; i += 2) {
      const pair = t.slice(i, i + 2)
      for (const id of pair) steps.push(task('card', id))
      steps.push(task(fast || i > 0 ? 'reverse' : 'read', pair[0]))
      if (pair[1] && (!fast || !parts.includes('listen') || i > 2))
        steps.push(task(weak ? 'read' : 'reverse', pair[1]))
    }
  }
  if (parts.includes('listen')) {
    steps.push(task('listen', l.id === 'hello' ? t[2] : t[1]))
    if (t.length > 3) steps.push(task('listen', t[3]))
  }
  if (parts.includes('rule')) steps.push(task('rule', l.id), task('gap', l.id))
  if (parts.includes('order')) {
    const choices = l.terms.filter((t) => t.en.includes(' ') && t.sound.length > 1)
    steps.push(task('order', choices.sort((a, b) => b.en.length - a.en.length)[0].id))
  }
  if (parts.includes('text')) steps.push(task('story', l.id))
  if (parts.includes('write')) steps.push(task('write', l.id))
  if (parts.includes('dialog')) steps.push(task('dialog', l.scene.reply.id))
  if (parts.includes('speak')) steps.push(task('speak', l.terms[0].id))
  if (active(s, 'review') && parts.includes('core')) {
    const capacity = 15 - steps.filter((q) => !isInfo(q)).length
    const reviews = reviewQueue(s)
      .filter((q) => (cards[q.id]?.lesson || q.id) !== l.id)
      .slice(0, Math.min(capacity, returning(s) ? 4 : 2))
    steps.unshift(...reviews.map((q) => task(q.type, q.id, { review: true })))
  }
  return { lesson: l.id, title: l.title, parts, steps, i: 0, right: 0, count: 0, errors: [] }
}
// Preserve compatible tasks when the learner changes their own mode mid-lesson.
export function replan(s, r) {
  const l = byId[r.lesson]
  if (!l || !path(s).includes(l) || r.finished || r.settled) return r
  const fresh = courseRun(s, l)
  const same = (a, b) => a.type === b.type && a.id === b.id
  const history = r.steps.slice(0, r.i)
  const keep = r.steps.slice(r.i).filter((q) => fresh.steps.some((a) => same(a, q)))
  const added = fresh.steps.filter((a) => !r.steps.some((q) => same(a, q)))
  if (!keep.length && !added.length) return fresh
  if (keep[0] !== r.steps[r.i]) {
    delete r.result
    delete r.reveal
    delete r.order
    delete r.typed
    delete r.bank
  }
  r.steps = [...history, ...keep, ...added]
  r.parts = fresh.parts
  return r
}
export function practiceRun(title, steps) {
  return { title, steps, i: 0, right: 0, count: 0, errors: [] }
}
export function setSeen(s, id, index = s.words) {
  return (index[id] ??= { stage: 0, due: day(), miss: 0 })
}
export const isInfo = (q) => q.type === 'card' || q.type === 'rule'

// A read-only view derived from finished steps. Repeated exercises move a
// phrase to the end of the list without adding a second copy or changing r.i.
export function reviewItems(r) {
  const seen = new Map()
  function add(item) {
    const prior = seen.get(item.sound)
    seen.delete(item.sound)
    seen.set(item.sound, prior?.id ? prior : item)
  }
  for (const q of r.steps.slice(0, r.i)) {
    const card = cards[q.id]
    if (['rule', 'gap', 'write', 'story'].includes(q.type)) {
      const l = byId[q.id]
      const d = detail(q)
      if (q.type === 'story')
        add({ label: 'Чтение', en: l.story.text, sound: d.sound, ru: l.story.question, tip: l.story.answer })
      else {
        const sample =
          q.type === 'rule'
            ? exampleFor(l)
            : q.type === 'write'
              ? l.model
              : { en: d.sound, ru: d.translation }
        add({ label: 'Пример', en: sample.en, sound: sample.en, ru: sample.ru, tip: l.grammar.explain })
        if (q.type === 'rule')
          add({ label: 'Пример', en: l.model.en, sound: l.model.en, ru: l.model.ru, tip: l.model.contrast })
      }
    } else {
      if (q.type === 'dialog') {
        const scene = byId[card.lesson].scene
        add({ label: 'Диалог', en: scene.line, sound: scene.line, ru: scene.meaning, tip: scene.situation })
      }
      add(card)
    }
  }
  return [...seen.values()]
}

const signature = (q) => q.type + ':' + q.id
export function errorTasks(r) {
  const pairs = new Map()
  for (const value of r.errors) {
    // A 0.1.0 session contains card identifiers only. Its inserted retries retain the original kind.
    const options = value.includes(':')
      ? r.steps.filter((q) => signature(q) === value)
      : r.steps.filter((q) => q.id === value && !isInfo(q))
    const retries = options.filter((q) => q.retry)
    for (const q of retries.length ? retries : options.slice(0, 1))
      pairs.set(signature(q), { type: q.type, id: q.id })
  }
  return [...pairs.values()]
}
export function normalizeProgress(s) {
  // The added reading and writing tasks must not reset old credits or replace
  // a partially completed 0.1 lesson. They remain available on replay.
  if (!s.checks) {
    for (const [id, parts] of Object.entries(s.done)) {
      if (byId[id]?.model && (parts.includes('rule') || s.pendingRules?.[id]))
        s.done[id] = [...new Set([...parts, 'text', 'write'])]
    }
    for (const r of Object.values(s.runs)) {
      if (r.lesson && byId[r.lesson]?.model && r.parts?.includes('rule'))
        r.parts = [...new Set([...r.parts, 'text', 'write'])]
    }
    s.checks = {}
  }
  s.credits ??= {}
  s.rules ??= {}
  s.failed ??= {}
  s.starSeen ??= {}
  s.pendingRules ??= {}
  if (!s.mistakes) {
    s.mistakes = {}
    for (const [key, r] of Object.entries(s.runs)) {
      if (key.endsWith('-practice-star')) {
        const mode = key.split('-')[0]
        r.favoriteMode = mode
        s.starSeen[mode] = [
          ...new Set(
            r.steps
              .slice(0, r.i)
              .filter((q) => !q.retry && s.favorites.includes(q.id))
              .map((q) => q.id),
          ),
        ]
      }
      const errors = errorTasks(r)
      for (const q of errors) s.mistakes[signature(q)] = q
      r.errors = errors.map(signature)
    }
    for (const [id, t] of Object.entries(s.words)) {
      if (t.miss && !Object.values(s.mistakes).some((q) => q.id === id))
        s.mistakes['read:' + id] = { type: 'read', id }
    }
  }
  return s
}
export function reviewErrors(s) {
  const enabled = {
    read: true,
    reverse: true,
    listen: active(s, 'listen'),
    gap: active(s, 'rule'),
    dialog: active(s, 'dialog'),
    order: active(s, 'order'),
    speak: active(s, 'speak'),
    story: active(s, 'text'),
    write: active(s, 'write'),
  }
  const list = path(s)
  return Object.values(s.mistakes || {}).filter(
    (q) => enabled[q.type] && list.includes(byId[cards[q.id]?.lesson || q.id]),
  )
}
export function favoriteBatch(s, ids) {
  const seen = s.starSeen?.[s.mode] || []
  const remaining = ids.filter((id) => !seen.includes(id))
  return (remaining.length ? remaining : ids).slice(0, 8)
}
function updateMistakes(s, r, q, ok) {
  normalizeProgress(s)
  const key = signature(q)
  delete s.mistakes[key]
  if (!ok) {
    s.mistakes[key] = { type: q.type, id: q.id }
    if (!r.errors.includes(key)) r.errors.push(key)
  } else if (q.type === 'gap' && s.pendingRules[q.id] && r.lesson !== q.id) {
    // Award credit once when an unfinished rule is passed through practice.
    delete s.pendingRules[q.id]
    if (!s.done[q.id]?.includes('rule')) {
      s.done[q.id] = [...(s.done[q.id] || []), 'rule']
      daily(s).lessons++
    }
  }
}
export function mark(s, r, ok, choice) {
  if (r.result || r.finished || r.settled) return
  const q = r.steps[r.i]
  const d = daily(s)
  updateMistakes(s, r, q, ok)
  d.answers++
  r.count++
  if (ok) {
    d.right++
    r.right++
  }
  if (cards[q.id] || q.type === 'gap') {
    const word = setSeen(s, q.id, q.type === 'gap' ? s.rules : s.words)
    if (ok) {
      if (word.due <= day() || !word.stage) {
        word.stage = Math.min(word.stage + 1, 6)
        word.due = day([0, 1, 3, 7, 14, 30, 60][word.stage])
      }
      if (!Object.values(s.mistakes).some((e) => e.id === q.id)) word.miss = 0
    } else {
      word.miss++
      word.stage = 0
      word.due = day()
    }
  }
  if (!ok) {
    if (!q.retry && !r.exam) {
      const retry = task(q.type, q.id, { retry: true })
      r.steps.splice(Math.min(r.steps.length, r.i + 3), 0, retry)
    }
  }
  r.result = { ok, choice }
  if (r.i === r.steps.length - 1) settle(s, r)
}
// Commit on the last answer. The separate feedback screen never awards credit.
function settle(s, r) {
  if (r.settled) return
  r.settled = true
  if (r.exam) {
    r.passed = r.right >= r.pass
    if (r.passed) (s.checks[s.mode] ??= {})[r.exam] = true
    return
  }
  if (!r.lesson) return
  const id = r.lesson
  const key = s.mode + '-' + id
  if (s.resume[s.mode] === id) delete s.resume[s.mode]
  if (r.right * 2 < r.count) {
    r.needsReview = true
    if (!complete(s, byId[id])) s.failed[key] = true
    return
  }
  delete s.failed[key]
  const prior = s.done[id] || []
  const unresolved = r.parts.includes('rule') && s.mistakes['gap:' + id] && !prior.includes('rule')
  const earned = unresolved ? r.parts.filter((k) => k !== 'rule') : r.parts
  s.done[id] = [...new Set([...prior, ...earned])]
  if (unresolved) {
    r.pendingRule = true
    s.pendingRules[id] = true
  } else {
    if (r.parts.includes('rule')) delete s.pendingRules[id]
    daily(s).lessons++
  }
}

export function advance(s, r) {
  if (r.finished) return
  const q = r.steps[r.i]
  if (!isInfo(q) && !r.result) return
  if (q.type === 'card') setSeen(s, q.id)
  if (r.favoriteMode && !q.retry) {
    const mode = r.favoriteMode
    const relevant = s.favorites.filter((id) => cards[id] && path(s).includes(byId[cards[id].lesson]))
    const prior = (s.starSeen[mode] || []).filter((id) => relevant.includes(id))
    if (relevant.every((id) => prior.includes(id))) prior.length = 0
    if (relevant.includes(q.id) && !prior.includes(q.id)) prior.push(q.id)
    s.starSeen[mode] = prior
  }
  r.i++
  delete r.result
  delete r.order
  delete r.reveal
  delete r.typed
  delete r.bank
  if (r.i === r.steps.length) {
    settle(s, r)
    r.finished = true
  }
}
// Stable permutations are kept on resume, including when a theme changes.
function mix(array, seed) {
  const a = array.slice()
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 1
    const j = Math.floor(seed * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const tokens = (t) => t.en.replace(/[.?!,]/g, '').split(' ')
export const exampleFor = (l) => l.sample || { en: l.grammar.full, ru: l.grammar.translation }
export function detail(q) {
  const t = cards[q.id],
    l = byId[t?.lesson || q.id],
    g = q.fresh && l.transfer ? l.transfer : l.grammar
  if (q.type === 'story') {
    const a = l.story
    return {
      answer: a.answer,
      options: mix([a.answer, ...a.wrong], q.seed),
      sound: a.text,
      full: a.answer,
      help: a.text,
    }
  }
  if (q.type === 'write') {
    const m = l.model
    const parts = tokens(m)
    const options = mix(
      parts.map((_, i) => i),
      q.seed,
    )
    if (options.length > 1 && options.every((n, i) => n === i)) options.push(options.shift())
    return { answer: m.en, full: m.en, sound: m.en, parts, options, help: m.contrast }
  }
  if (q.type === 'gap')
    return {
      answer: g.answer,
      options: mix([g.answer, ...g.wrong], q.seed),
      help: l.grammar.explain,
      gap: g.gap,
      translation: g.translation,
      full: g.full,
      sound: g.full,
    }
  if (q.type === 'rule') return { answer: exampleFor(l).en, help: g.explain, sound: exampleFor(l).en }
  if (q.type === 'order') {
    const parts = tokens(t),
      ids = parts.map((_, i) => i),
      opt = mix(ids, q.seed)
    if (opt.map((i) => parts[i]).join(' ') === parts.join(' ')) opt.push(opt.shift())
    return { answer: parts.join(' '), options: opt, parts, help: t.tip, full: t.en, sound: t.sound }
  }
  const rev = ['reverse', 'dialog'].includes(q.type)
  const pick = (a) => (rev ? a.en : a.ru)
  // Hi and Hello can both be translated as a greeting. Never require a learner to choose between them.
  const eligible = l.terms.filter(
    (a) =>
      a.id !== q.id && (l.id !== 'hello' || (q.id === 'hello-2' ? a.id === 'hello-0' : a.id === 'hello-2')),
  )
  const others = mix(eligible, q.seed).slice(0, 2)
  const opts = mix([...others, t], (q.seed + 0.27) % 1)
  return {
    answer: pick(t),
    options: opts.map(pick),
    ids: opts.map((a) => a.id),
    full: t.en + ' — ' + t.ru,
    help: q.type === 'dialog' ? l.scene.why : t.tip,
    sound: t.sound,
  }
}
export function testChoice(state, n) {
  const t = state.test
  const stage = Math.floor(t.answers.length / 3)
  t.answers.push(n === 0 ? 1 : 0)
  if (t.answers.length % 3 === 0) {
    const pass = t.answers.slice(-3).reduce((a, b) => a + b) >= 2
    if (pass) t.result = placement[stage][0]
    if (!pass || stage === placement.length - 1) {
      t.finished = true
      state.level = t.result
      const available = levels.map(([code]) => code).filter((code) => lessons.some((l) => l.level === code))
      state.start =
        available.filter((code) => levelIndex(code) <= levelIndex(state.level)).at(-1) || available[0]
    }
  }
}
