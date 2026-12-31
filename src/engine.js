import { cards, lessons, byId, placement, levels } from './course.js'
export const features = [
  ['letters', 'Алфавит и чтение', 'Буквы, звуки и сочетания'],
  ['rule', 'Грамматика', 'Объяснение и задание на правило'],
  ['listen', 'Аудирование', 'Узнавать фразы на слух'],
  ['dialog', 'Диалоги', 'Отвечать в жизненных ситуациях'],
  ['speak', 'Говорение', 'Сказать по памяти и свериться с записью'],
  ['order', 'Сборка фраз', 'Расставлять слова по порядку'],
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
export const due = (s) =>
  learned(s)
    .filter((k) => s.words[k].due <= day())
    .sort((a, b) => s.words[b].miss - s.words[a].miss || s.words[a].due.localeCompare(s.words[b].due))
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
  return p
}
export const complete = (s, l) => pieces(s, l).every((p) => s.done[l.id]?.includes(p))
const levelIndex = (id) => levels.findIndex(([k]) => k === id)
export const inPlan = (s, l) => travel(s) || levelIndex(l.level) >= levelIndex(s.start)
export const planLessons = (s) => path(s).filter((l) => inPlan(s, l))
export const next = (s) => planLessons(s).find((l) => !complete(s, l))
export function shuffle(items) {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function task(type, id, extra = {}) {
  return { type, id, seed: Math.random(), ...extra }
}
export function courseRun(s, l) {
  const all = pieces(s, l)
  const parts = complete(s, l) ? all : all.filter((p) => !s.done[l.id]?.includes(p))
  const steps = []
  const good = totals(s)
  const fast = good.answers >= 12 && good.right / good.answers >= 0.88
  const weak = good.answers >= 5 && good.right / good.answers < 0.65
  if (active(s, 'review') && parts.includes('core')) {
    due(s)
      .filter((id) => cards[id].lesson !== l.id)
      .slice(0, returning(s) ? 4 : 2)
      .forEach((id) => steps.push(task('read', id, { review: true })))
  }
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
  if (parts.includes('dialog')) steps.push(task('dialog', l.scene.reply.id))
  if (parts.includes('speak')) steps.push(task('speak', l.terms[0].id))
  return { lesson: l.id, title: l.title, parts, steps, i: 0, right: 0, count: 0, errors: [] }
}
// Preserve compatible tasks when the learner changes their own mode mid-lesson.
export function replan(s, r) {
  const l = byId[r.lesson]
  if (!l || !path(s).includes(l) || r.finished) return r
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
  }
  r.steps = [...history, ...keep, ...added]
  r.parts = fresh.parts
  return r
}
export function practiceRun(title, steps) {
  return { title, steps, i: 0, right: 0, count: 0, errors: [] }
}
export function setSeen(s, id) {
  return (s.words[id] ??= { stage: 0, due: day(), miss: 0 })
}
export const isInfo = (q) => q.type === 'card' || q.type === 'rule'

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
  if (r.result) return
  const q = r.steps[r.i]
  const d = daily(s)
  updateMistakes(s, r, q, ok)
  d.answers++
  r.count++
  if (ok) {
    d.right++
    r.right++
  }
  if (cards[q.id]) {
    const word = setSeen(s, q.id)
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
    if (!q.retry) {
      const retry = task(q.type, q.id, { retry: true })
      r.steps.splice(Math.min(r.steps.length, r.i + 3), 0, retry)
    }
  }
  r.result = { ok, choice }
}
export function advance(s, r) {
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
  if (r.i === r.steps.length) {
    if (r.lesson && r.right * 2 < r.count) r.needsReview = true
    else if (r.lesson) {
      const prior = s.done[r.lesson] || []
      const unresolved = r.parts.includes('rule') && s.mistakes['gap:' + r.lesson] && !prior.includes('rule')
      const earned = unresolved ? r.parts.filter((k) => k !== 'rule') : r.parts
      s.done[r.lesson] = [...new Set([...prior, ...earned])]
      if (unresolved) {
        r.pendingRule = true
        s.pendingRules[r.lesson] = true
      } else {
        if (r.parts.includes('rule')) delete s.pendingRules[r.lesson]
        daily(s).lessons++
      }
    }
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
export function detail(q) {
  const t = cards[q.id],
    l = byId[t?.lesson || q.id],
    g = l.grammar
  if (q.type === 'gap')
    return {
      answer: g.answer,
      options: mix([g.answer, ...g.wrong], q.seed),
      help: g.explain,
      full: g.full,
      sound: g.full,
    }
  if (q.type === 'rule') return { answer: g.full, help: g.explain, sound: g.full }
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
