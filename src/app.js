import { conversations } from './activities.js'
import { levels, units, cards, byId, placement } from './course.js'
import {
  features,
  widgets,
  metrics,
  presets,
  profile,
  path,
  inPlan,
  planLessons,
  errorTasks,
  reviewErrors,
  favoriteBatch,
  normalizeProgress,
  active,
  travel,
  day,
  daily,
  streak,
  totals,
  learned,
  due,
  reviewQueue,
  returning,
  complete,
  destination,
  unitsInPlan,
  checked,
  checkKey,
  unitReady,
  inProgress,
  examRun,
  exampleFor,
  checkWriting,
  missingParts,
  snapshotCredits,
  shuffle,
  task,
  courseRun,
  replan,
  practiceRun,
  reviewItems,
  isInfo,
  mark,
  advance,
  detail,
  testChoice,
} from './engine.js'
import { openStore, telegram, portable } from './store.js'
import { brand, london } from './art.js'
import { pronunciation } from './pronunciation.js'
import { createPlayer } from './player.js'
const root = document.querySelector('#app'),
  toast = document.querySelector('#toast')
const $ = (q) => document.querySelector(q)
const esc = (x) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const icon = (name, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(
    iconsData[name] || []
  )
    .map(
      ([type, props]) =>
        '<' +
        type +
        ' ' +
        Object.entries(props)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')}</svg>`
const button = (act, body, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-act="${act}" ${attrs}>${body}</button>`
const round = (act, ic, label, cls = '') =>
  button(act, icon(ic), 'round ' + cls, 'aria-label="' + esc(label) + '" title="' + esc(label) + '"')
const mini = (ic, color = 'blue', size = 23) => `<span class="mini ${color}">${icon(ic, size)}</span>`
const row = (act, ic, color, title, desc = '', tail = icon('chevron-right', 20), cls = '') =>
  button(
    act,
    mini(ic, color) +
      `<span class="rowtext"><b>${title}</b>${desc ? '<small>' + desc + '</small>' : ''}</span>` +
      tail,
    'row ' + cls,
  )
const heading = (title, desc = '') =>
  `<div class="pagehead"><h1>${title}</h1>${desc ? '<p>' + desc + '</p>' : ''}</div>`
const block = (title, body, cls = '') =>
  `<section class="block ${cls}">${title ? '<h2>' + title + '</h2>' : ''}${body}</section>`
const primary = (a, t, ic = 'arrow-right', attrs = '') =>
  button(a, t + (ic ? icon(ic, 21) : ''), 'primary', attrs)
const link = (a, t) => button(a, t, 'link')
const plural = (n, one, two, many) =>
  n +
  ' ' +
  (n % 100 >= 11 && n % 100 <= 14 ? many : n % 10 === 1 ? one : n % 10 > 1 && n % 10 < 5 ? two : many)
const pretty = (n) => plural(n, 'урок', 'урока', 'уроков')
const bar = (n) => `<div class="bar"><i style="width:${Math.min(100, Math.round(n * 100))}%"></i></div>`
const heading2 = (t, extra) => `<div class="between"><h2>${t}</h2>${extra || ''}</div>`
const statusText = {
  local: 'Прогресс сохраняется в этом браузере',
  cloud: 'Прогресс сохранён в Telegram',
  offline: 'Сохранено на устройстве. Облако Telegram недоступно',
  memory: 'Хранилище недоступно. После закрытия прогресс пропадёт',
  sync: 'Сохраняем в Telegram…',
  conflict: 'Есть несколько сохранений. Выберите, с каким продолжить.',
}
let s,
  store,
  tg,
  status = 'local',
  view = 'welcome',
  previous = [],
  draft,
  editing,
  goalDraft,
  dialog = null,
  filter = 'all',
  query = '',
  lessonUnit = null,
  group = 'all',
  period = 7
let runKey,
  toastTimer,
  lastAction = Date.now(),
  tickTime = Date.now(),
  currentDay = day()
const currentRun = () => s.runs[runKey]
const system = matchMedia('(prefers-color-scheme: dark)')
const theme = () => s.theme || tg?.colorScheme || (system.matches ? 'dark' : 'light')
const color = () => (theme() === 'dark' ? '#11182a' : '#f6f8fe')
function applyTheme() {
  document.documentElement.dataset.theme = theme()
  $('meta[name=theme-color]').content = color()
  try {
    if (tg?.isVersionAtLeast('6.9')) {
      tg.setHeaderColor(color())
      tg.setBackgroundColor(color())
    }
  } catch {}
}
function themeButton() {
  return `<div class="theme" role="group" aria-label="Тема оформления">${['light', 'dark'].map((k, i) => button('theme:' + k, icon(i ? 'moon' : 'sun', 19), theme() === k ? 'chosen' : '', `aria-label="${i ? 'Тёмная' : 'Светлая'} тема" title="${i ? 'Тёмная' : 'Светлая'} тема" aria-pressed="${theme() === k}"`)).join('')}</div>`
}
function message(text) {
  toast.textContent = text
  toast.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500)
}
const modes = {
  full: ['book-open', 'blue', 'С нуля с грамматикой', 'Буквы, слова, правила и диалоги'],
  talk: ['messages-square', 'mint', 'Разговорный', 'Учимся понимать и отвечать'],
  trip: ['plane', 'orange', 'Английский в поездке', '12 ситуаций в дороге и на отдыхе'],
}
const nav = [
  ['home', 'house', 'Сегодня'],
  ['course', 'map', 'Курс'],
  ['words', 'book-open', 'Словарь'],
  ['practice', 'headphones', 'Практика'],
  ['stats', 'chart-no-axes-column', 'Прогресс'],
]
const tabs = () =>
  nav
    .map(([target, ic, label]) =>
      button(
        'tab:' + target,
        icon(ic, 21) + (target === 'words' && travel(s) ? 'Разговорник' : label),
        view === target ? 'selected' : '',
        view === target ? 'aria-current="page"' : '',
      ),
    )
    .join('')
function header() {
  const main = nav.some((t) => t[0] === view)
  const top = main || view === 'welcome'
  return `<header class="top">${top ? '<div class="brand">' + brand + 'Мой английский</div>' : button('back', icon('chevron-left') + 'Назад', 'back')}
 ${main ? '<nav aria-label="Разделы">' + tabs() + '</nav>' : ''}
 <div class="controls">${themeButton()}${main ? round('settings', 'settings-2', 'Настройки') : ''}</div></header>`
}
const guideLink = () => button('guide', icon('circle-question-mark', 19) + 'Как заниматься', 'link guideLink')
function welcome() {
  return `<div class="start">
 <div class="scene">${london()}</div>
 <div class="intro">${heading('С чего начнём?', 'Английский с нуля до A1. Выберите курс и учитесь говорить с первого урока.')}
 ${guideLink()}
 ${s.level ? '<div class="placementNote">Оценка · ' + s.level + '<span>Старт с ' + s.start + '</span>' + (s.level !== 'A0' ? link('startLevel', s.start === 'A1' ? 'Начать с нуля' : 'Начать с A1') : '') + '</div>' : ''}
 <div class="choices">${Object.entries(modes)
   .map(([id, [ic, c, t, d]]) =>
     row(
       'choose:' + id,
       ic,
       c,
       id === 'full' && s.start === 'A1' ? 'С грамматикой · от A1' : t,
       id === 'full' && s.start === 'A1' ? 'Семья, работа и бытовые ситуации' : d,
       icon('chevron-right'),
       'choice',
     ),
   )
   .join('')}</div>
 <div class="welcomeLinks">${button('test', icon('scan-line', 19) + 'Определить уровень', 'link')}${button('new', icon('sliders-horizontal', 18) + 'Свой режим', 'link')}</div>
 </div></div>`
}
const getTitle = (k) =>
  k === 'full' && s.start === 'A1' ? 'С грамматикой · от A1' : esc((s.custom[k] || presets[k]).name)
const modeChip = () =>
  button(
    'modes',
    icon(modes[s.mode]?.[0] || 'sliders-horizontal', 17) + getTitle(s.mode) + icon('chevron-down', 16),
    'mode',
  )
const description = (l) =>
  l.level === 'Trip'
    ? 'Ситуация ' + (path(s).indexOf(l) + 1)
    : l.level + ' · Урок ' + (planLessons(s).indexOf(l) + 1)
function goalInfo() {
  const a = s.days[day()] || { answers: 0, seconds: 0, lessons: 0 }
  const k = s.goal.kind,
    n = s.goal.n
  const value = k === 'minutes' ? Math.floor(a.seconds / 60) : a[k]
  return { value, ratio: Math.min(1, value / n) }
}
function week(count = 7) {
  const dates = Array.from({ length: count }, (_, i) => day(i - count + 1))
  const max = Math.max(1, ...dates.map((k) => s.days[k]?.answers || 0))
  return `<div class="week ${count > 7 ? 'month' : ''}">${dates
    .map((k, i) => {
      const n = s.days[k]?.answers || 0,
        date = new Date(k + 'T12:00')
      return `<div class="${k === day() ? 'today' : ''}" title="${date.toLocaleDateString('ru-RU')} · ${n} ответов"><span>${n || ''}</span><div><i style="height:${(n / max) * 100}%"></i></div><small>${count === 7 ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][date.getDay()] : i % 5 === 0 ? date.getDate() : ''}</small></div>`
    })
    .join('')}</div>`
}
function goalBlock() {
  const { value, ratio } = goalInfo()
  const label = goalLabel({ ...s.goal, n: value })
  const note = ratio === 1 ? 'Цель выполнена · ' + goalLabel(s.goal) : 'Цель на день · ' + goalLabel(s.goal)
  const hint =
    s.goal.kind === 'answers'
      ? 'С учётом повторных попыток'
      : s.goal.kind === 'lessons'
        ? 'С учётом повторных прохождений'
        : 'Время активных занятий'
  return block(
    '',
    heading2('Цель на день', round('goal', 'pencil', 'Изменить цель', 'bare')) +
      `<div class="target"><div class="ring" style="--pct:${ratio * 100}%">${icon(ratio === 1 ? 'check' : 'target', 24)}</div><div><b>Сегодня · ${label}</b><small>${note}</small></div></div><small class="goalHint">${hint}</small>`,
    'targetblock',
  )
}
function progressStrip() {
  const route = planLessons(s),
    groups = unitsInPlan(s)
  const count = route.filter((l) => complete(s, l)).length
  const exams = groups.filter((u) => checked(s, u)).length
  const { lesson, unit } = destination(s)
  const current = unit || units[lesson?.unit]
  const label = current
    ? 'Раздел ' + (groups.indexOf(current) + 1) + ' · ' + current.title
    : 'Все разделы пройдены'
  return button(
    'tab:course',
    `<span class="between"><b>${label}</b>${icon('chevron-right', 18)}</span>
    <span class="bar"><i style="width:${(100 * count) / route.length}%"></i></span>
    <span class="between"><span>Уроки · ${count} из ${route.length}</span><span>Проверки · ${exams} из ${groups.length}</span></span>`,
    'progressStrip',
  )
}
const lessonStarted = (l) => {
  const r = s.runs[s.mode + '-' + l.id]
  return inProgress(r) && (!complete(s, l) || r.replay) ? r : null
}
function lessonRow(l) {
  const done = complete(s, l),
    part = lessonStarted(l)
  const note = part
    ? 'Продолжить · шаг ' + (part.i + 1)
    : done
      ? missingParts(s, l).length
        ? 'Зачтено · дополнить по желанию'
        : 'Пройдено · повторить'
      : s.failed[s.mode + '-' + l.id]
        ? 'Нужно закрепить · менее 50% верно'
        : s.pendingRules[l.id]
          ? 'Осталось закрепить правило'
          : s.done[l.id]
            ? 'Дополнить урок'
            : l.goal
  return row(
    'lesson:' + l.id,
    done ? 'check' : part ? 'pause' : units[l.unit].icon,
    done ? 'mint' : part ? 'orange' : 'blue',
    l.title,
    note,
  )
}
function examRow(u) {
  const r = s.runs[checkKey(s, u)]
  const status = checked(s, u)
    ? 'Пройдено · повторить'
    : inProgress(r)
      ? 'Продолжить · вопрос ' + (r.i + 1)
      : 'Для зачёта нужно 75% верных ответов'
  return row(
    'exam:' + u.id,
    checked(s, u) ? 'check' : 'book-open-check',
    checked(s, u) ? 'mint' : 'violet',
    'Проверка раздела',
    status,
  )
}
function openUnit() {
  const { lesson, unit } = destination(s)
  return lessonUnit ?? lesson?.unit ?? (unit ? units.indexOf(unit) : planLessons(s)[0].unit)
}
function home() {
  const list = path(s),
    { lesson: l, unit: u } = destination(s)
  const r = l ? lessonStarted(l) : u && inProgress(s.runs[checkKey(s, u)]) ? s.runs[checkKey(s, u)] : null
  const n = reviewQueue(s).length
  const advanced = !travel(s) && s.start === 'A1'
  const repeat = l && s.failed[s.mode + '-' + l.id]
  const started = planLessons(s).some((x) => complete(s, x))
  const badge = l ? description(l) : u ? 'Проверка раздела' : 'Все разделы пройдены'
  const title = l ? l.title : u ? u.title : advanced ? 'Маршрут A1 завершён!' : 'Курс завершён!'
  const subtitle = r
    ? 'Шаг ' + (r.i + 1) + ' из ' + r.steps.length
    : u
      ? 'Уроки раздела пройдены. Для зачёта нужно 75% верных ответов.'
      : repeat
        ? 'Пока меньше 50% верно. Попробуем ещё раз.'
        : l && s.pendingRules[l.id]
          ? 'Осталось закрепить правило.'
          : l
            ? l.goal
            : advanced
              ? 'Основы A0 доступны в разделе «Курс».'
              : 'Поддерживайте навыки в практике.'
  const cta = l
    ? primary(
        'lesson:' + l.id,
        r
          ? 'Продолжить'
          : repeat
            ? 'Повторить урок'
            : s.done[l.id]
              ? 'Дополнить урок'
              : started
                ? 'Продолжить курс'
                : 'Начать урок',
        'play',
      )
    : u
      ? primary('exam:' + u.id, r ? 'Продолжить' : 'Пройти проверку', 'play')
      : primary('tab:practice', 'К практике')

  const plan = list.filter((x) => x !== l && !complete(s, x) && inPlan(s, x)).slice(0, 3)
  const blocks = {
    goal: goalBlock,
    week: () => block('', heading2('За неделю', link('tab:stats', 'Прогресс')) + week()),
    review: () =>
      block(
        '',
        row(
          n ? 'drill:due' : 'tab:practice',
          'rotate-ccw',
          'violet',
          n ? (returning(s) ? 'Вспомнить после перерыва' : 'Пора повторить') : 'Практика',
          n ? plural(n, 'задание', 'задания', 'заданий') + ' сегодня' : 'Задания на слух и диалоги',
        ),
        'single',
      ),
    road: () =>
      plan.length
        ? block(
            '',
            heading2(travel(s) ? 'Ситуации' : 'Дальше по курсу', link('tab:course', 'Все')) +
              plan.map(lessonRow).join(''),
          )
        : '',
  }
  return `<div class="dashboard"><div class="between pagehead"><h1>Сегодня</h1>${modeChip()}</div>
 <section class="hero"><div class="heroCopy"><span class="badge">${badge}</span><h2>${esc(title)}</h2><p>${esc(subtitle)}</p>${cta}</div>
 <div class="heroPic">${london(true)}</div></section>
 ${progressStrip()}
 ${guideLink()}
 ${travel(s) ? block('', row('tab:words', 'book-audio', 'orange', 'Разговорник', '48 фраз с озвучкой и поиском'), 'single quick') : ''}
 <div class="grid">${profile(s)
   .widgets.map((k) => blocks[k]())
   .join('')}</div></div>`
}
function course() {
  const list = path(s)
  const open = openUnit()
  const route = planLessons(s),
    advanced = route.length !== list.length
  const done = route.filter((l) => complete(s, l)).length
  return `<div class="between pagehead"><h1>Курс</h1>${modeChip()}</div>
 ${block('', `<div class="between"><b>${travel(s) ? 'В поездке' : advanced ? 'Маршрут A1' : 'От первых слов до A1'}</b><small>${done} из ${route.length}</small></div>${bar(done / route.length)}${advanced ? '<p class="routeNote">Уроки A0 можно пройти дополнительно. Они не входят в цель маршрута.</p>' : ''}`)}
 ${active(s, 'rule') && !travel(s) ? block('', row('grammar', 'notebook-tabs', 'violet', 'Справочник по курсу', 'Открыть правило и потренироваться'), 'single') : ''}
 ${units
   .map((u, i) => {
     const part = u.items.filter((l) => list.includes(l))
     if (!part.length) return ''
     const n = part.filter((l) => complete(s, l)).length
     return block(
       '',
       row(
         'unit:' + i,
         u.icon,
         n === part.length && checked(s, u) ? 'mint' : ['blue', 'violet', 'mint', 'orange'][i % 4],
         u.title,
         (travel(s) ? '' : (inPlan(s, part[0]) ? u.level : 'A0 · дополнительно') + ' · ') +
           n +
           ' из ' +
           part.length +
           (n === part.length ? (checked(s, u) ? ' · Проверка пройдена' : ' · Пройти проверку') : ''),
         icon(open === i ? 'chevron-up' : 'chevron-down'),
         'unit',
       ) +
         (open === i
           ? '<div class="lessonlist">' +
             part.map(lessonRow).join('') +
             (n === part.length
               ? examRow(u) + conversationButton(u, true)
               : '<small class="examNote">Проверка откроется после всех уроков раздела.</small>') +
             '</div>'
           : ''),
       'unitBox',
     )
   })
   .join('')}
 ${travel(s) ? '' : '<p class="note">Сейчас доступны A0 и A1. Если стартовый тест предложил A1, к основам можно вернуться в любой момент.</p>'}`
}
const speakButton = (sentence, slow = false, caption = '', type = '') =>
  button(
    'sound:' + encodeURIComponent(sentence),
    icon(slow ? 'turtle' : 'volume-2', type === 'big' ? 28 : 20) + caption,
    'sound ' + type,
    `data-speed="${slow ? '.72' : '1'}" aria-label="${caption || (slow ? 'Медленно' : 'Послушать')}"`,
  )
const audioPair = (text) =>
  `<div class="audioPair">${speakButton(text, false, 'Слушать', 'listenBtn')}${speakButton(text, true, 'Медленно', 'slow')}</div>`
function reading(text) {
  const sounds = pronunciation(text)
  if (!sounds) return ''
  const hint = sounds.ru ? `<span class="approx">≈ ${esc(sounds.ru)}</span>` : ''
  return `<span class="reading">${hint}<span class="ipa" lang="en-fonipa">/${esc(sounds.ipa)}/</span></span>`
}
function guide() {
  const sample = cards['hello-0']
  const origin = previous.at(-1)?.view
  const exit = {
    settings: 'Вернуться в настройки',
    test: 'Вернуться к тесту',
    home: 'К занятиям',
    welcome: 'Выбрать курс',
  }[origin]
  const step = (title, body, extra = '') => `<li><div><h2>${title}</h2><p>${body}</p>${extra}</div></li>`
  const question = (title, body) =>
    `<details><summary>${title}${icon('chevron-down', 18)}</summary><p>${body}</p></details>`
  const start = s.started
    ? 'На экране «Сегодня» нажмите «Начать урок» или «Продолжить». Выбрать другую тему можно во вкладке «Курс».'
    : s.start === 'A1'
      ? 'Выберите «С грамматикой · от A1». Если хотите повторить основы, сначала нажмите «Начать с нуля». Затем на экране «Сегодня» нажмите «Начать урок».'
      : 'Впервые учите английский? Выберите «С нуля с грамматикой». На экране «Сегодня» нажмите «Начать урок».'
  return (
    heading(
      'Как заниматься',
      'Научитесь знакомиться, заказывать еду и спрашивать дорогу. Объяснения на русском.',
    ) +
    `<ol class="guideSteps block">
     ${step(s.started ? 'Откройте урок' : 'Выберите курс', start)}
     ${step(
       'Послушайте и повторите',
       'Нажмите «Слушать» и повторите вслух. Трудно разобрать слово? Нажмите «Медленно».',
       `<div class="guideSample"><b lang="en">${esc(sample.en)}</b> ${esc(sample.ru)}${reading(sample.sound)}${audioPair(sample.sound)}</div>`,
     )}
     ${step('Проверьте себя', 'В уроке нажмите «Дальше». Выберите ответ или напишите фразу. Кнопка «Собрать из слов» поможет без клавиатуры. После последнего ответа откройте итоги и нажмите «Дальше» или «Пройти проверку». Если ошибётесь, увидите подсказку.')}
    </ol>` +
    primary('back', exit || 'Назад') +
    block(
      'Частые вопросы',
      question(
        'Как продолжить после урока?',
        'На экране «Сегодня» нажмите «Продолжить курс». Цель на день учитывает все попытки и не ограничивает занятия. Для зачёта урока нужно не меньше половины верных ответов и, в режиме с правилами, правильный ответ на проверку правила. После всех уроков раздела наберите 75% на проверке. Её можно пройти повторно.',
      ) +
        question(
          'Как открыть уроки в Telegram?',
          'Нажмите «Учиться» внизу чата или «Открыть приложение» в профиле бота. Если уже нажали «Старт», ждать сообщения не нужно. Все занятия проходят в приложении.',
        ) +
        question(
          'Какой курс выбрать?',
          'В режиме «С нуля с грамматикой» 100 уроков с примерами, чтением и письмом. После каждого раздела есть проверка. После неё можно ответить на две реплики своими словами и свериться с примером. В разговорном курсе вы слушаете фразы и отвечаете собеседнику. Для путешествий есть курс «Английский в поездке» и разговорник с 48 фразами для 12 ситуаций.',
        ) +
        question(
          'Нужно ли проходить тест?',
          'Нет. Если уже знаете несколько слов, нажмите «Определить уровень» при первом входе или «Проверить уровень» в настройках. Если сомневаетесь, выбирайте «Не знаю».',
        ) +
        question(
          'Как проверить произношение?',
          'Знак ≈ перед русскими буквами означает, что это приблизительное звучание. Между косыми чертами показана международная фонетическая транскрипция. Ориентируйтесь на запись. В задании «Скажите по-английски» произнесите фразу и нажмите «Сверить с образцом». Сравните с записью и выберите «Получилось» или «Ещё раз». Микрофон не нужен.',
        ) +
        question(
          'Где повторять слова и ошибки?',
          'В уроке нажмите «Назад», чтобы полистать пройденные слова и фразы. «К заданию» вернёт вас на тот же шаг. Для повторения после урока откройте «Практику». Когда появятся задания с ошибками, выберите «Работа над ошибками». Результаты занятий можно посмотреть во вкладке «Прогресс».',
        ) +
        question(
          'Как сменить режим или поставить цель?',
          'На экране «Сегодня» нажмите на название режима. Чтобы выбрать задания или установить цель на день, откройте настройки в правом верхнем углу.',
        ) +
        question(
          'Как продолжить с того же шага?',
          'Нажмите крестик вверху урока. Чтобы вернуться, нажмите «Продолжить» на экране «Сегодня» в том же режиме. Прерванный урок также можно найти во вкладке «Курс».',
        ) +
        question(
          'Как перейти на другое устройство?',
          'В Telegram откройте «Настройки» → «Мой прогресс». Дождитесь сообщения «Прогресс сохранён в Telegram» и откройте приложение на другом устройстве под тем же аккаунтом. В браузере сохраните копию в настройках и загрузите её на другом устройстве. Загрузка заменит текущий прогресс после подтверждения.',
        ) +
        '<p class="storage" role="status">' +
        statusText[status] +
        '</p>',
      'guideQuestions',
    )
  )
}
const favButton = (id) =>
  round(
    'star:' + id,
    'star',
    s.favorites.includes(id) ? 'Убрать из избранного' : 'В избранное',
    'bare ' + (s.favorites.includes(id) ? 'starred' : ''),
  )
function wordList() {
  let count = 0
  const vocab = travel(s) ? path(s).flatMap((l) => l.terms.map((t) => t.id)) : learned(s)
  const rows = path(s)
    .map((l) => {
      if (group !== 'all' && l.id !== group) return ''
      const subset = l.terms.filter(
        (t) =>
          vocab.includes(t.id) &&
          (filter === 'all' ||
            (filter === 'star'
              ? s.favorites.includes(t.id)
              : filter === 'due'
                ? due(s).includes(t.id)
                : s.words[t.id]?.miss)) &&
          (t.en + ' ' + t.ru + ' ' + l.title)
            .toLowerCase()
            .replaceAll('ё', 'е')
            .includes(query.toLowerCase().trim().replaceAll('ё', 'е')),
      )
      count += subset.length
      if (!subset.length) return ''
      return block(
        l.title,
        subset
          .map(
            (t) =>
              `<div class="word">${speakButton(t.sound)}<div class="rowtext">${button('card:' + t.id, '<b lang="en">' + esc(t.en) + '</b>' + reading(t.sound) + '<small>' + esc(t.ru) + '</small>', 'wordlink')}</div>${favButton(t.id)}</div>`,
          )
          .join('') + (travel(s) ? link('lesson:' + l.id, 'Потренироваться') : ''),
      )
    })
    .join('')
  return count
    ? rows
    : block(
        '',
        `<div class="empty">${mini('book-open', 'blue', 28)}<h2>${!vocab.length ? 'Здесь будут ваши слова' : filter === 'star' ? 'Нет избранных фраз' : filter === 'due' ? 'Повторение не требуется' : 'Нет совпадений'}</h2><p>${!vocab.length ? 'Они появятся после знакомства с первой карточкой.' : filter === 'star' ? 'Нажмите звёздочку рядом с нужной фразой.' : 'Попробуйте другой фильтр.'}</p>${!vocab.length ? primary('tab:home', 'К уроку') : link('clear', 'Показать всё')}</div>`,
      )
}
function words() {
  return (
    heading(
      travel(s) ? 'Разговорник' : 'Словарь',
      travel(s) ? 'Найдите фразу на русском или английском.' : 'Нажмите на слово, чтобы вспомнить подсказку.',
    ) +
    `<div class="search">${icon('search', 20)}<input type="search" aria-label="Поиск" id="search" value="${esc(query)}" placeholder="${travel(s) ? 'Например, «паспорт»' : 'Слово или перевод'}"></div>
 ${
   travel(s)
     ? '<select aria-label="Ситуация" id="group"><option value="all">Все ситуации</option>' +
       path(s)
         .map(
           (l) =>
             '<option value="' +
             l.id +
             '" ' +
             (l.id === group ? 'selected' : '') +
             '>' +
             l.title +
             '</option>',
         )
         .join('') +
       '</select>'
     : ''
 }
 <div class="pills">${[
   ['all', 'Все'],
   ['star', 'Избранное'],
   ['due', 'Повторить'],
   ['hard', 'Ошибки'],
 ]
   .map(([k, t]) => button('filter:' + k, t, filter === k ? 'active' : ''))
   .join('')}</div><div id="list">${wordList()}</div>`
  )
}
function pool() {
  const known = learned(s)
  return known.length ? known : path(s)[0].terms.map((t) => t.id)
}
function grammar() {
  const list = path(s)
  return (
    heading('Справочник по курсу', 'Выберите тему. Внутри — объяснение, пример с озвучкой и одно задание.') +
    units
      .map((u) => {
        const rows = u.items
          .filter((l) => l.grammar && list.includes(l))
          .map((l) =>
            row(
              'topic:' + l.id,
              s.done[l.id]?.includes('rule') ? 'check' : 'book-open',
              s.done[l.id]?.includes('rule') ? 'mint' : 'violet',
              l.grammar.name,
              l.title,
            ),
          )
          .join('')
        return rows ? block(u.level + ' · ' + u.title, rows) : ''
      })
      .join('')
  )
}
function practice() {
  const n = reviewQueue(s).length,
    errors = reviewErrors(s).length
  return (
    heading('Практика', 'Выберите короткую тренировку.') +
    block(
      '',
      (n
        ? row(
            'drill:due',
            'rotate-ccw',
            'orange',
            'Время повторить',
            plural(n, 'задание', 'задания', 'заданий'),
          )
        : '') +
        (errors
          ? row(
              'drill:errors',
              'lightbulb',
              'orange',
              'Работа над ошибками',
              plural(errors, 'задание', 'задания', 'заданий'),
            )
          : '') +
        row('drill:read', 'layers', 'blue', 'Слова и фразы', 'Вспомните перевод') +
        (active(s, 'listen')
          ? row('drill:listen', 'headphones', 'mint', 'На слух', 'Распознайте фразу без текста')
          : '') +
        (active(s, 'speak')
          ? row(
              'drill:speak',
              'audio-lines',
              'orange',
              'Сказать по памяти',
              'Произнесите вслух и сверьтесь с записью',
            )
          : '') +
        (active(s, 'dialog')
          ? row('drill:dialog', 'messages-square', 'violet', 'Диалоги', 'Выберите ответ собеседнику')
          : '') +
        (active(s, 'rule') && !travel(s)
          ? row('drill:gap', 'book-open-check', 'orange', 'Грамматика', 'Вставьте пропущенное слово')
          : '') +
        (active(s, 'text') && !travel(s)
          ? row('drill:story', 'book-open', 'mint', 'Чтение', 'Короткие тексты и вопросы')
          : '') +
        (active(s, 'write') && !travel(s)
          ? row('drill:write', 'pencil', 'violet', 'Письмо', 'Написать фразу по памяти')
          : '') +
        (active(s, 'order')
          ? row('drill:order', 'blocks', 'blue', 'Собрать фразу', 'Поставьте слова по порядку')
          : '') +
        (s.favorites.some((id) => path(s).some((l) => l.id === cards[id].lesson))
          ? row('drill:star', 'star', 'orange', 'Избранное', 'Вспомните отмеченные слова')
          : ''),
    ) +
    block('', row('test', 'scan-line', 'blue', 'Определить уровень', 'Короткий тест от A0 до B2')) +
    '<p class="note">Тренировки доступны и до первого урока. Набор заданий можно изменить в настройках режима.</p>'
  )
}
function drill(k) {
  const list = path(s),
    valid = (id) => list.includes(byId[cards[id]?.lesson])
  let ids = shuffle(pool()),
    type = k
  let title = {
    speak: 'Сказать по памяти',
    due: 'Повторение',
    errors: 'Работа над ошибками',
    read: 'Слова и фразы',
    listen: 'На слух',
    dialog: 'Диалоги',
    gap: 'Грамматика',
    story: 'Чтение',
    write: 'Письмо',
    order: 'Собрать фразу',
    star: 'Избранное',
  }[k]
  if (k === 'star') {
    ids = favoriteBatch(s, s.favorites.filter(valid))
    type = 'read'
  }
  if (k === 'speak') {
    ids = ids.filter((id) => !byId[cards[id].lesson].alphabet)
    if (!ids.length) ids = list[0].terms.map((t) => t.id)
  }
  if (k === 'order') {
    const ok = (t) => t.en.includes(' ') && t.sound.length > 1
    ids = ids.filter((id) => ok(cards[id]))
    if (!ids.length) ids = list.flatMap((l) => l.terms.filter(ok).map((t) => t.id)).slice(0, 5)
  }
  if (['dialog', 'gap', 'story', 'write'].includes(k)) {
    const candidates = list.filter((l) => (k === 'dialog' ? !l.alphabet : !!l.grammar))
    const known = candidates.filter((l) => s.done[l.id] || l.terms.some((t) => s.words[t.id]))
    ids = shuffle(known.length ? known : candidates.slice(0, 3)).map((l) =>
      k === 'dialog' ? l.scene.reply.id : l.id,
    )
  }
  const selected =
    k === 'due'
      ? reviewQueue(s).slice(0, 8)
      : k === 'errors'
        ? reviewErrors(s).slice(0, 8)
        : ids.slice(0, 8).map((id) => ({ type, id }))
  if (!selected.length) return message('Пока нет подходящих заданий')
  runKey = s.mode + '-practice-' + k
  const existing = s.runs[runKey]
  const staleStar = k === 'star' && existing?.steps.slice(existing.i).some((q) => !s.favorites.includes(q.id))
  const staleErrors =
    k === 'errors' && existing?.steps.slice(existing.i).some((q) => !s.mistakes[q.type + ':' + q.id])
  if (!inProgress(existing) || staleStar || staleErrors) {
    const run = practiceRun(
      title,
      selected.map((q) => task(q.type, q.id)),
    )
    if (k === 'star') run.favoriteMode = s.mode
    s.runs[runKey] = run
  }
  save()
  go('run')
}
function stats() {
  const t = totals(s),
    l = planLessons(s).filter((x) => complete(s, x)).length,
    n = learned(s).length,
    days = streak(s)
  const info = {
    lessons: [l, 'book-open', 'blue'],
    words: [n, 'languages', 'violet'],
    streak: [days, 'flame', 'orange'],
    accuracy: [t.answers ? Math.round((t.right * 100) / t.answers) + '%' : '—', 'target', 'mint'],
    time: [t.seconds < 60 ? t.seconds + ' сек' : Math.floor(t.seconds / 60) + ' мин', 'timer', 'violet'],
    answers: [t.answers, 'list-checks', 'blue'],
  }
  const on = profile(s).metrics,
    tiles = metrics.filter(([k]) => info[k] && on.includes(k))
  return (
    heading('Прогресс', 'Уроки выбранного маршрута, карточки текущего курса и активность во всех режимах.') +
    (on.includes('lessons') ? progressStrip() : '') +
    (tiles.length
      ? '<div class="tiles">' +
        tiles
          .map(([k, t]) =>
            block(
              '',
              mini(info[k][1], info[k][2]) + '<strong>' + info[k][0] + '</strong><small>' + t + '</small>',
            ),
          )
          .join('') +
        '</div>'
      : '') +
    (on.includes('chart')
      ? block(
          '',
          heading2('Ответы по дням', button('period', period === 7 ? '7 дней' : '30 дней', 'mode')) +
            week(period),
        )
      : '') +
    (on.includes('badges')
      ? block(
          'Достижения',
          [
            [l >= 1, 'book-open-check', 'Первый урок', 'Пройти один урок'],
            [n >= 10, 'star', 'Словарный запас', 'Открыть 10 карточек'],
            [days >= 3, 'flame', 'В ритме', 'Заниматься 3 дня подряд'],
          ]
            .map(
              ([ok, ic, t, d]) =>
                `<div class="row">${mini(ic, ok ? 'orange' : 'neutral')}<span class="rowtext"><b>${t}</b><small>${ok ? 'Получено' : d}</small></span>${ok ? icon('check') : icon('lock-keyhole', 18)}</div>`,
            )
            .join(''),
        )
      : '') +
    block(
      '',
      row(
        'test',
        'scan-line',
        'blue',
        s.level ? 'Оценка по тесту · ' + s.level : 'Стартовый тест',
        s.level ? 'Пройти заново' : 'Узнать примерный уровень',
      ) + row('edit', 'sliders-horizontal', 'violet', 'Настроить показатели', 'Выбрать, что показывать'),
    )
  )
}
function settings() {
  return (
    heading('Настройки') +
    block(
      'Обучение',
      row('guide', 'circle-question-mark', 'mint', 'Как заниматься', 'Инструкция и ответы на вопросы') +
        row('modes', 'sliders-horizontal', 'blue', 'Режим', getTitle(s.mode)) +
        row('edit', 'layout-grid', 'violet', 'Состав режима', 'Задания, главная и статистика') +
        row('goal', 'target', 'mint', 'Цель на день', goalLabel(s.goal)) +
        row(
          'test',
          'scan-line',
          'orange',
          'Проверить уровень',
          s.level ? 'Последняя оценка · ' + s.level : 'До 12 вопросов',
        ),
    ) +
    block(
      'Оформление',
      `<div class="row"><span class="rowtext"><b>Тема</b><small>${s.theme ? (theme() === 'dark' ? 'Тёмная' : 'Светлая') : 'Как на устройстве'}</small></span>${themeButton()}</div>` +
        (s.theme ? link('auto', 'Использовать системную тему') : ''),
    ) +
    block(
      'Мой прогресс',
      `<p class="storage">${statusText[status]}</p><small>Версия 0.2.0</small>` +
        row('export', 'download', 'blue', 'Сохранить копию', 'Файл с прогрессом и режимами') +
        row('import', 'upload', 'violet', 'Загрузить копию', 'Перенести прогресс из файла') +
        store.recovery
          .map((copy, i) =>
            row('backup:' + i, 'archive-arrow-down', 'orange', 'Скачать сохранение до выбора', summary(copy)),
          )
          .join('') +
        '<input hidden type="file" id="file" accept=".json,application/json">',
    )
  )
}
function modesPage() {
  const list = ['full', 'talk', 'trip', ...Object.keys(s.custom)]
  return (
    heading('Режим обучения', 'Прогресс сохраняется при смене режима.') +
    block(
      '',
      list
        .map((k) => {
          const [ic, c, , text] = modes[k] || [
            'sliders-horizontal',
            'violet',
            '',
            s.custom[k].track === 'trip' ? 'Свой · поездка' : 'Свой · основной курс',
          ]
          return row(
            'choose:' + k,
            ic,
            c,
            getTitle(k),
            text,
            s.mode === k && s.started ? icon('circle-check', 24) : icon('chevron-right'),
          )
        })
        .join(''),
    ) +
    block(
      '',
      row('new', 'plus', 'blue', 'Создать свой режим', 'Взять за основу текущий') +
        (s.started ? row('edit', 'settings-2', 'violet', 'Настроить текущий', getTitle(s.mode)) : ''),
    )
  )
}
function config() {
  const section = (key, title, options, sortable = false) =>
    block(
      title,
      options
        .map(([id, t, d]) => {
          const enabled = draft[key].includes(id),
            i = draft[key].indexOf(id)
          return `<div class="configRow">${sortable && enabled ? '<div class="moves">' + (i > 0 ? round('up:' + id, 'arrow-up', 'Переместить выше', 'small') : '') + (i < draft.widgets.length - 1 ? round('down:' + id, 'arrow-down', 'Переместить ниже', 'small') : '') + '</div>' : ''}${button('toggle:' + key + ':' + id, '<span class="rowtext"><b>' + t + '</b>' + (d ? '<small>' + d + '</small>' : '') + '</span><span class="switch"></span>', 'row config', 'role="switch" aria-checked="' + enabled + '"')}</div>`
        })
        .join(''),
    )
  const ordered = draft.widgets
    .map((k) => widgets.find(([id]) => id === k))
    .concat(widgets.filter(([id]) => !draft.widgets.includes(id)))
  return (
    heading(
      editing ? 'Настроить режим' : 'Свой режим',
      editing ? 'Изменения затронут только этот режим.' : 'Настройки сохранятся отдельным режимом.',
    ) +
    block(
      '',
      `<label class="field">Название<input id="name" maxlength="32" value="${esc(draft.name)}" placeholder="Например, «Утром»"></label>
 <div class="pills">${button('track:base', 'Основной курс', draft.track !== 'trip' ? 'active' : '')}${button('track:trip', 'Для поездки', draft.track === 'trip' ? 'active' : '')}</div>`,
    ) +
    section(
      'features',
      'Виды заданий',
      features.filter(([id]) => draft.track !== 'trip' || !['letters', 'rule', 'text', 'write'].includes(id)),
    ) +
    '<p class="note">Знакомство со словами и проверка перевода остаются в каждом уроке.</p>' +
    section('widgets', 'На главной', ordered, true) +
    section('metrics', 'В статистике', metrics) +
    (editing ? button('remove', 'Удалить режим', 'danger') : '') +
    '<div class="stick">' +
    primary('apply', 'Сохранить режим', 'check') +
    '</div>'
  )
}
function configure(create) {
  editing = !create && s.custom[s.mode] ? s.mode : null
  draft = JSON.parse(JSON.stringify(profile(s)))
  if (!editing) {
    let n = 1
    draft.name = 'Свой'
    while (Object.values(s.custom).some((p) => p.name === draft.name)) draft.name = 'Свой ' + ++n
  }
  go('config')
}
function choose(k) {
  s.mode = k
  s.started = true
  s.test = null
  lessonUnit = null
  filter = 'all'
  query = ''
  group = 'all'
  save()
  tab('home')
}
const goalLabel = (g) =>
  g.kind === 'minutes'
    ? plural(g.n, 'минута', 'минуты', 'минут')
    : g.kind === 'lessons'
      ? pretty(g.n)
      : plural(g.n, 'ответ', 'ответа', 'ответов')
const goals = {
  answers: ['Ответы', 'Каждый ответ в уроке или тренировке', [5, 10, 15, 20]],
  minutes: ['Минуты', 'Время активных занятий без долгих пауз', [5, 10, 15, 20]],
  lessons: ['Уроки', 'Завершённые уроки, включая повторные', [1, 2, 3, 5]],
}
function goalsPage() {
  const g = goalDraft
  return (
    heading('Цель на день', 'Одна цель для всех режимов. Её можно менять в любой момент.') +
    block(
      '',
      Object.entries(goals)
        .map(([k, [t, d]]) =>
          row(
            'kind:' + k,
            k === 'minutes' ? 'clock' : k === 'lessons' ? 'book-open' : 'list-checks',
            'blue',
            t,
            d,
            icon(k === g.kind ? 'circle-check' : 'circle'),
          ),
        )
        .join(''),
    ) +
    block(
      goalLabel(g),
      '<div class="pills">' +
        goals[g.kind][2].map((n) => button('amount:' + n, n, g.n === n ? 'active' : '')).join('') +
        '</div>',
    ) +
    primary('acceptGoal', 'Сохранить цель', 'check')
  )
}
function test() {
  const t = s.test,
    i = t.answers.length
  if (t.finished) {
    const high = !['A0', 'A1'].includes(t.result)
    return `<div class="finish">${mini('compass', 'blue', 32)}<p>Примерный уровень</p><h1>${t.result} · ${levels.find((x) => x[0] === t.result)[1]}</h1>
   <p>${high ? 'Сейчас курс охватывает основы и A1. Можно повторить их или выбрать разговорник для поездки.' : t.result === 'A0' ? 'Начнём с приветствия и простых слов. Читать по-английски пока не нужно.' : 'Можно начать с A1. Алфавит и первые слова останутся в разделе «Курс».'}</p>
   <small>Это ориентир по короткому тесту. Устную речь он не оценивает.</small>
   ${s.started ? primary('afterTest', travel(s) ? 'Вернуться к поездке' : 'К занятиям') : primary('afterTest', 'Выбрать формат')}
   ${s.started && high ? link('choose:trip', 'Открыть курс для поездки') : ''}</div>`
  }
  const [prompt, line, ...options] = placement[Math.floor(i / 3)][1][i % 3]
  const order = t.orders[i]
  return `<div class="testpage">${heading('Определим уровень', 'До 12 вопросов. Если сомневаетесь, нажмите «Не знаю».')}
 ${block(
   '',
   `<small>Вопрос ${i + 1}</small>${bar((i + 1) / 12)}<h2>${prompt}</h2><h3>${line}</h3>
 <div class="answers">${order.map((n) => button('testPick:' + n, options[n], 'answer')).join('')}</div>
 ${button('testPick:3', 'Не знаю', 'link')}</div>`,
 )}</div>`
}
function front(r) {
  return `<header class="runTop">${round('back', 'x', 'Закрыть и сохранить')}<div><div class="between"><b>${esc(r.title)}</b><small>${Math.min(r.steps.length, r.i + 1)} из ${r.steps.length}</small></div>${bar((r.i + (r.result || r.finished ? 1 : 0)) / r.steps.length)}</div>${themeButton()}</header>`
}
function cardContent(t) {
  const letter = t.sound.length === 1
  const eg = letter ? t.tip.split(' ')[0] : ''
  return `<div class="flash"><div class="between"><span class="badge">${t.label || (letter ? 'Буква' : t.en.includes(' ') ? 'Фраза' : 'Слово')}</span>${t.id ? favButton(t.id) : ''}</div>
 <div class="focus"><h2 lang="en" class="${t.en.length > 19 ? 'long' : ''}">${esc(t.en)}</h2>${reading(t.sound)}<p>${letter ? 'Название · ' : ''}${esc(t.ru)}</p></div>
 ${audioPair(t.sound)}
 <div class="tip">${icon('lightbulb', 21)}<span>${esc(t.tip)}${letter ? reading(eg) : ''}</span>${letter ? speakButton(eg) : ''}</div>
 </div>`
}
function showHistory(index) {
  const r = currentRun()
  const items = reviewItems(r)
  const i = index ?? items.length - 1
  if (!items[i]) return
  const arrow = (n, direction, label) =>
    button('history:' + n, icon(direction), 'round', `aria-label="${label}" ${items[n] ? '' : 'disabled'}`)
  dialog = {
    historyIndex: i,
    title: `Пройденное · ${i + 1} из ${items.length}`,
    content:
      cardContent(items[i]) +
      '<div class="historyNav">' +
      (items.length > 1 ? arrow(i - 1, 'chevron-left', 'Предыдущая карточка') : '') +
      primary('dismiss', r.finished ? 'К итогам' : 'К заданию', '') +
      (items.length > 1 ? arrow(i + 1, 'chevron-right', 'Следующая карточка') : '') +
      '</div>',
  }
  render(true)
}
function conversationButton(u, inline = false) {
  if (!checked(s, u) || !active(s, 'dialog') || !(active(s, 'speak') || active(s, 'write'))) return ''
  const label = u.id === 'abc0' ? 'Проверить чтение' : 'Ответить своими словами'
  return inline
    ? row('conversation:' + u.id, 'messages-square', 'mint', label, 'Две реплики для самопроверки')
    : button('conversation:' + u.id, icon('messages-square') + label, 'soft')
}
function conversation(id) {
  const [first, second, prompt] = conversations[id]
  const speak = active(s, 'speak'),
    write = active(s, 'write')
  const how = speak
    ? write
      ? 'Ответьте вслух или запишите обе фразы на бумаге.'
      : 'Ответьте вслух на обе реплики.'
    : 'Запишите обе фразы на бумаге.'
  const line = (en, ru, sound = en) =>
    `<div class="studyExample"><div><strong lang="en">${esc(en)}</strong><small>${esc(ru)}</small></div>${speakButton(sound, false, '', 'samplePlay')}${speakButton(sound, true, '', 'samplePlay')}</div>${reading(sound)}`
  const scene = [byId[first].scene, byId[second].scene]
  const ask = scene.map((a) => line(a.line, a.meaning)).join('')
  const answers = scene.map(({ reply: t }) => line(t.en, t.ru, t.sound)).join('')
  modal(
    'Самопроверка',
    `<div class="conversation">
    <strong>${esc(prompt)}</strong><p>${how} Баллы за это задание не начисляются.</p>
    <div class="models">${ask}</div>
    <details><summary>Посмотреть пример ответа</summary><div class="models">${answers}</div><p>${id === 'abc0' ? 'Сравните названия букв и звуки в словах.' : 'Проверьте, ответили ли вы на обе реплики. Можно использовать другие слова.'}</p></details>
    </div>` + primary('dismiss', 'Готово', 'check'),
  )
}

function finish(r) {
  const review = button('history', icon('book-open') + 'Посмотреть пройденное', 'soft')
  const l = byId[r.lesson]
  const { lesson: other, unit: upcoming } = destination(s)
  const section = units.find((u) => u.id === r.exam)
  const action = upcoming
    ? primary('exam:' + upcoming.id, 'Проверка · ' + upcoming.title)
    : other
      ? primary('lesson:' + other.id, 'Дальше · ' + other.title)
      : primary('tab:home', 'На главную')
  const homeLink = link('tab:home', 'На главную')
  const stats = `<p>${esc(r.title)} · ${r.right} из ${r.count} верно</p>`
  const mistakes = errorTasks(r).some((q) => s.mistakes[q.type + ':' + q.id])
  const redo = mistakes ? button('redo', icon('rotate-ccw') + 'Разобрать ошибки', 'soft') : ''
  const result = (title, body, buttons, ok = true) =>
    front(r) +
    `<div class="finish">${mini(ok ? 'party-popper' : 'book-open', ok ? 'mint' : 'violet', 36)}
    <h1>${title}</h1>${stats}${body}${buttons}</div>`
  if (section) {
    if (!r.passed)
      return result(
        'Давайте закрепим',
        '<p>Для зачёта нужно хотя бы ' +
          r.pass +
          ' из ' +
          r.count +
          '. ' +
          (checked(s, section) ? 'Предыдущий зачёт сохранён.' : 'Пройденные уроки сохранены.') +
          '</p>',
        primary('exam:' + section.id, 'Повторить проверку', 'rotate-ccw') + redo + review + homeLink,
        false,
      )
    const nextLevel = other && section.level === 'A0' && other.level === 'A1'
    const caption = other
      ? (nextLevel ? 'Следующий уровень · ' + other.level + ' · ' : 'Следующий раздел · ') +
        units[other.unit].title
      : upcoming
        ? 'Следующая проверка · ' + upcoming.title
        : 'Все уроки и проверки этого маршрута пройдены.'
    return result(
      other || upcoming ? 'Раздел пройден!' : 'Курс завершён!',
      '<p>' + caption + '</p>',
      action +
        conversationButton(section) +
        redo +
        review +
        (other || upcoming ? homeLink : link('tab:practice', 'К практике')),
    )
  }
  if (r.pendingRule)
    return result(
      'Осталось закрепить правило',
      '<p>Остальные задания сохранены. Исправьте ошибку здесь или позже в разделе «Практика».</p>',
      redo + review + homeLink,
      false,
    )
  if (r.needsReview)
    return result(
      'Давайте закрепим',
      '<p>Для зачёта нужно не менее половины верных ответов с учётом повторных попыток.' +
        (complete(s, l) ? ' Предыдущий зачёт сохранён.' : '') +
        '</p>',
      primary('lesson:' + l.id, 'Пройти ещё раз', 'rotate-ccw') + review + homeLink,
      false,
    )
  const atEnd = l && unitReady(s, units[l.unit]) && !checked(s, units[l.unit])
  const exam = atEnd ? units[l.unit] : null
  const lead = exam ? primary('exam:' + exam.id, 'Пройти проверку') : action
  const note = exam
    ? 'Все уроки раздела «' +
      exam.title +
      '» пройдены. Осталась проверка. Для зачёта нужно 75% верных ответов.'
    : mistakes
      ? 'Задания с ошибками можно повторить.'
      : r.errors.length
        ? 'Ошибки исправлены.'
        : 'Все ответы верные. Отличная работа!'
  return result(
    l ? 'Урок пройден!' : 'Готово!',
    '<p>' + note + '</p>',
    lead + redo + review + (exam || other || upcoming ? homeLink : link('tab:practice', 'К практике')),
  )
}
function run() {
  const r = currentRun()
  if (r.finished) return finish(r)
  const q = r.steps[r.i],
    t = cards[q.id],
    l = byId[t?.lesson || q.id],
    d = detail(q),
    res = r.result,
    letter = t?.sound.length === 1
  let title = '',
    main = '',
    subtitle = '',
    action = primary('next', 'Дальше')
  if (q.type === 'card') {
    title = 'Послушайте и повторите'
    subtitle = r.i === 0 ? 'Нажмите «Слушать», затем произнесите вслух.' : 'Повторите в своём темпе.'
    main = cardContent(t)
  } else if (q.type === 'rule') {
    title = l.grammar.name
    subtitle =
      l.id === 'hello'
        ? 'Как прочитать первое слово'
        : l.alphabet
          ? 'Буквы и звуки'
          : 'Грамматика простыми словами'
    const sample = exampleFor(l)
    const showExample = (a) =>
      `<div class="studyExample"><div><strong lang="en">${esc(a.en)}</strong><small>${esc(a.ru)}</small></div>${speakButton(a.en, false, '', 'samplePlay')}${speakButton(a.en, true, '', 'samplePlay')}</div>${reading(a.en)}`
    main = `<div class="rule"><p>${esc(l.grammar.explain)}</p>
      <div class="models">${showExample(sample)}${showExample(l.model)}</div>
      <div class="tip">${icon('lightbulb', 21)}<span>${esc(l.model.contrast)}</span></div>
      </div>`
    action = primary('next', 'Попробовать')
  } else {
    switch (q.type) {
      case 'speak': {
        title = 'Скажите по-английски'
        subtitle = 'Произнесите фразу по памяти. Микрофон не нужен.'
        main = `<div class="spoken">${mini('audio-lines', 'mint', 27)}<h2>${esc(t.ru)}</h2>
    ${r.reveal ? '<div class="example"><strong lang="en">' + esc(t.en) + '</strong>' + reading(t.sound) + audioPair(t.sound) + '</div>' : ''}</div>`
        if (!r.reveal) action = primary('reveal', 'Сверить с образцом', 'volume-2')
        else if (!res)
          action =
            '<div class="self">' +
            button('skip', 'Ещё раз', 'soft') +
            primary('spoken', 'Получилось', 'check') +
            '</div>'
        break
      }
      case 'read':
        title = letter ? 'Как называется буква?' : 'Что это значит?'
        main = `<div class="prompt"><h2 lang="en">${esc(t.en)}</h2>${speakButton(t.sound)}</div>${!letter && !res ? reading(t.sound) : ''}`
        break
      case 'reverse':
        title = letter ? 'Найдите букву' : 'Как сказать по-английски?'
        main = '<h2 class="prompt">' + esc(t.ru) + '</h2>'
        break
      case 'listen':
        title = letter ? 'Какая буква звучит?' : 'Что вы услышали?'
        subtitle = letter ? 'Выберите название буквы.' : 'Послушайте и выберите перевод.'
        main = `<div class="ear">${audioPair(t.sound)}${r.reveal || res ? '<strong lang="en">' + esc(t.en) + '</strong>' + (res ? '' : reading(t.sound)) : link('reveal', 'Показать текст')}</div>`
        break
      case 'story': {
        title = 'Прочитайте и ответьте'
        subtitle = 'Сначала попробуйте понять общий смысл.'
        main = `<div class="passage"><p lang="en">${esc(l.story.text)}</p>${audioPair(d.sound)}</div><h2 class="storyAsk">${esc(l.story.question)}</h2>`
        break
      }
      case 'write': {
        title = 'Напишите по-английски'
        subtitle =
          'Вспомните фразу из урока. В конце можно не ставить точку. Нужна подсказка? Нажмите «Собрать из слов».'
        const order = r.order || []
        main = `<h2 class="writingPrompt">${esc(l.model.ru)}</h2>`
        if (r.bank) {
          main += `<div class="built">${order.length ? order.map((n, j) => button('untoken:' + j, esc(d.parts[n]), 'token', res ? 'disabled' : '')).join('') : '<small>Выберите слова по порядку</small>'}</div>
            <div class="parts">${d.options.map((n) => button('token:' + n, esc(d.parts[n]), 'token ' + (order.includes(n) ? 'used' : ''), res || order.includes(n) ? 'disabled' : '')).join('')}</div>`
        } else
          main += `<input id="writing" class="writing" type="text" aria-label="Ваш ответ по-английски" placeholder="Ваш ответ" lang="en" maxlength="160" autocapitalize="sentences" autocomplete="off" spellcheck="false" autocorrect="off" value="${esc(r.typed || '')}" ${res ? 'disabled' : ''}>`
        if (!res) {
          main +=
            '<div class="writingTools">' +
            button('bank', r.bank ? 'Ввести с клавиатуры' : 'Собрать из слов', 'link') +
            link('skip', 'Не знаю') +
            '</div>'
          const ready = r.bank ? order.length === d.parts.length : r.typed?.trim()
          action = primary('check', 'Проверить', 'check', ready ? '' : 'disabled')
        }
        break
      }
      case 'gap':
        title = 'Заполните пропуск'
        main = `<div class="gap"><h2>${esc(d.gap).replace('___', '<em>' + (res ? esc(d.answer) : '…') + '</em>')}</h2><p>${esc(d.translation)}</p></div>`
        break
      case 'dialog':
        title = l.alphabet ? 'Прочитайте слово' : 'Что ответите?'
        subtitle = l.scene.situation
        main = `<div class="dialogue">${mini('user-round', 'violet')}<div><b lang="en">${esc(l.scene.line)}</b>${reading(l.scene.line)}<small>${esc(l.scene.meaning)}</small></div>${speakButton(l.scene.line)}</div>`
        break
      case 'order': {
        title = 'Соберите фразу'
        subtitle = 'Нажимайте на слова по порядку. Повторное нажатие убирает слово.'
        const order = r.order || []
        main = `<h2 class="prompt">${t.ru}</h2><div class="built">${order.length ? order.map((n, j) => button('untoken:' + j, esc(d.parts[n]), 'token', res ? 'disabled' : '')).join('') : '<small>Здесь появится ваш ответ</small>'}</div>
    <div class="parts">${d.options.map((n) => button('token:' + n, esc(d.parts[n]), 'token ' + (order.includes(n) ? 'used' : ''), res || order.includes(n) ? 'disabled' : '')).join('')}</div>`
        action = primary('check', 'Проверить', 'check', order.length < d.parts.length ? 'disabled' : '')
        break
      }
    }
    if (!['write', 'order', 'speak'].includes(q.type)) {
      const canHear = ['dialog', 'reverse'].includes(q.type)
      main +=
        '<div class="answers">' +
        d.options
          .map((a, i) => {
            const correct = res && a === d.answer,
              wrong = res && !correct && a === res.choice
            return (
              '<div class="option ' +
              (correct ? 'yes' : wrong ? 'no' : '') +
              '">' +
              button(
                'answer:' + i,
                '<span>' + esc(a) + '</span>' + (correct ? icon('check') : wrong ? icon('x') : ''),
                'answer',
                res ? 'disabled' : '',
              ) +
              (canHear ? speakButton(cards[d.ids[i]].sound) : '') +
              '</div>'
            )
          })
          .join('') +
        '</div>'
      action = button('skip', 'Не знаю', 'link')
    }
    if (res) {
      if (q.type === 'speak')
        main +=
          '<p class="selfnote">' +
          (res.ok
            ? 'Отлично! Повторите ещё раз вместе с записью.'
            : q.retry
              ? 'Сохраним фразу для повторения.'
              : 'Вернёмся к этой фразе ещё раз.') +
          '</p>'
      else
        main += `<div class="feedback ${res.ok ? 'right' : 'retry'}" role="status"><div class="between"><b>${res.ok ? 'Верно!' : res.choice === null ? 'Запомним вместе' : q.type === 'write' ? 'Вариант из урока' : 'Правильный ответ'}</b>${speakButton(d.sound)}</div><strong>${esc(d.full)}</strong>${q.type === 'story' ? '<p lang="en">' + esc(d.help) + '</p>' + reading(d.sound) : reading(d.sound) + '<p>' + esc(d.help) + '</p>'}</div>`
      action = primary('next', r.i === r.steps.length - 1 ? 'К итогам' : 'Дальше')
    }
  }
  const history = r.i
    ? button(
        'history',
        icon('chevron-left', 19) + '<span>Назад</span>',
        'soft historyBack',
        'aria-label="Назад к пройденному"',
      )
    : ''
  return (
    front(r) +
    `<div class="runBody"><div class="runQuestion" aria-live="polite">${r.exam ? '<span class="badge">Проверка · нужно ' + r.pass + ' из ' + r.steps.length + '</span>' : q.retry || q.review ? '<span class="badge">' + (q.retry ? 'Ещё раз' : 'Повторение') + '</span>' : ''}<h1>${title}</h1>${subtitle ? '<p>' + esc(subtitle) + '</p>' : ''}</div>
 ${block('', main, 'workcard')}<div class="stick">${history}${action}</div></div>`
  )
}
function download(snapshot, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(portable(snapshot))], { type: 'application/json' }))
  a.download = name + '-' + day() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
function summary(copy) {
  const lessons = planLessons(copy).filter((l) => complete(copy, l)).length
  const { lesson, unit } = destination(copy)
  const run = unit ? copy.runs[checkKey(copy, unit)] : lesson && copy.runs[copy.mode + '-' + lesson.id]
  const step = inProgress(run) ? ' · «' + esc(run.title) + '», шаг ' + (run.i + 1) : ''
  const time = new Date(copy.modified).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  return (
    time +
    ' · ' +
    esc(profile(copy).name) +
    step +
    ' · ' +
    pretty(lessons) +
    ' · ' +
    plural(totals(copy).answers, 'ответ', 'ответа', 'ответов') +
    ' · Цель на день — ' +
    goalLabel(copy.goal)
  )
}
function showConflict() {
  if (!store?.choices.length || $('#conflicts')) return
  stopAudio()
  const sheet = document.createElement('dialog')
  sheet.className = 'sheet'
  sheet.id = 'conflicts'
  sheet.setAttribute('aria-labelledby', 'choose-copy')
  sheet.innerHTML =
    '<h2 id="choose-copy">Какое занятие продолжить?</h2><p>Сохранения различаются. Сравните их и выберите одно. Перед выбором можно скачать каждую копию.</p>' +
    store.choices
      .map(
        (copy, i) =>
          '<section><b>Вариант ' +
          (i + 1) +
          '</b><p>' +
          summary(copy) +
          '</p><div>' +
          button('keep:' + i, 'Продолжить', 'primary') +
          button('download:' + i, icon('download', 18) + 'Скачать', 'link') +
          '</div></section>',
      )
      .join('') +
    '<p class="copyError" role="status"></p>'
  sheet.oncancel = (e) => e.preventDefault()
  sheet.addEventListener('click', (e) => {
    const btn = e.target.closest('button')
    if (!btn) return
    const [action, index] = btn.dataset.act.split(':')
    if (action === 'download') return download(store.choices[+index], 'English-' + (+index + 1))
    if (!store.resolve(+index)) {
      sheet.remove()
      showConflict()
      const err = $('#conflicts .copyError')
      if (err)
        err.textContent = 'Не удалось подтвердить выбор. Проверьте копии и свободное место на устройстве.'
      return
    }
    sheet.remove()
    dialog = null
    previous = []
    view = s.test ? 'test' : s.started ? 'home' : 'welcome'
    store.push()
    render()
    message(store.recovery.length ? 'Другая копия доступна в настройках' : 'Выбор сохранён')
  })
  document.body.append(sheet)
  sheet.showModal()
}
function incoming() {
  if (!s || store.choices.length) return
  normalizeProgress(s)
  if (dialog?.historyIndex != null) {
    stopAudio()
    dialog = null
  }
  if ($('#conflicts')) {
    $('#conflicts').remove()
    dialog = null
    previous = []
    view = s.test ? 'test' : s.started ? 'home' : 'welcome'
    render()
    return
  }
  if (
    (view === 'welcome' && s.started) ||
    (view === 'run' && !currentRun()) ||
    (view === 'test' && !s.test) ||
    (editing && view === 'config' && !s.custom[editing])
  ) {
    tab(s.started ? 'home' : 'welcome')
    return
  }
  if (view === 'words' && $('#search') === document.activeElement) {
    $('#list').innerHTML = wordList()
    prepareAudio()
    return
  }
  render(true)
}
function save() {
  store.save()
}
const {
  play,
  prepare,
  stop: stopAudio,
} = createPlayer(audioData, () => {
  const text = 'Не удалось включить звук. Попробуйте ещё раз.'
  const flash = $('dialog .flash')
  if (!flash) return message(text)
  const error = document.createElement('small')
  error.className = 'audioError'
  error.setAttribute('role', 'status')
  error.textContent = text
  flash.querySelector('.audioPair').after(error)
})
const prepareButton = (el) => prepare(decodeURIComponent(el.dataset.act.slice(6)))
const nearby =
  typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && entry.target.isConnected) {
              prepareButton(entry.target)
              nearby.unobserve(entry.target)
            }
          }
        },
        { rootMargin: '120px' },
      )
    : null
function prepareAudio() {
  nearby?.disconnect()
  if (dialog) {
    for (const el of root.querySelectorAll('dialog .sound')) prepareButton(el)
    return
  }
  if (view === 'words' && nearby) {
    for (const el of root.querySelectorAll('#list .sound')) nearby.observe(el)
    return
  }
  for (const el of [...root.querySelectorAll('.sound')].slice(0, 10)) prepareButton(el)
  const lessonId = view === 'home' ? $('.hero [data-act^="lesson:"]')?.dataset.act.slice(7) : null
  const run = view === 'run' ? currentRun() : lessonId && s.runs[s.mode + '-' + lessonId]
  if (run && !run.finished) {
    for (const step of run.steps.slice(run.i, run.i + 4)) {
      const term = cards[step.id]
      const lesson = byId[term?.lesson || step.id]
      prepare(term?.sound || detail(step).sound)
      if (step.type === 'rule' && lesson.model) prepare(lesson.model.en)
      if (step.type === 'dialog') prepare(lesson.scene.line)
    }
  } else if (lessonId) {
    for (const term of byId[lessonId].terms.slice(0, 3)) prepare(term.sound)
  }
}
function updateStatus(value) {
  status = value
  document.querySelectorAll('.storage').forEach((el) => (el.textContent = statusText[value]))
  if (value === 'conflict') queueMicrotask(showConflict)
  const warn = $('#warning')
  if (warn) warn.textContent = ['offline', 'memory'].includes(value) ? statusText[value] : ''
}
function render(keep = false) {
  const y = window.scrollY
  const expanded = keep && view === 'guide' ? [...root.querySelectorAll('details')].map((el) => el.open) : []
  applyTheme()
  let markup = ''
  if ((view === 'run' && !currentRun()) || (view === 'test' && !s.test)) {
    view = s.started ? 'home' : 'welcome'
    previous = []
  }
  if (view === 'run') markup = '<div class="exercise">' + run() + '</div>'
  else {
    const body = {
      welcome,
      guide,
      home,
      course,
      words,
      practice,
      stats,
      grammar,
      settings,
      modes: modesPage,
      config,
      goal: goalsPage,
      test,
    }[view]()
    markup = header() + '<div class="content ' + view + '">' + body + '</div>'
  }
  root.className = 'screen-' + view
  root.innerHTML = markup + '<div id="warning"></div>'
  if (expanded.length) root.querySelectorAll('details').forEach((el, i) => (el.open = expanded[i]))
  updateStatus(status)
  if (dialog) openModal()
  prepareAudio()
  if (tg?.BackButton) {
    if (!previous.length && !dialog) tg.BackButton.hide()
    else tg.BackButton.show()
  }
  if (!keep) window.scrollTo(0, 0)
  else window.scrollTo(0, y)
}
function openModal() {
  const sheet = document.createElement('dialog')
  sheet.className = 'sheet'
  sheet.innerHTML =
    '<div class="between"><b>' +
    dialog.title +
    '</b>' +
    round('dismiss', 'x', 'Закрыть', 'bare') +
    '</div>' +
    dialog.content
  root.append(sheet)
  sheet.oncancel = (e) => {
    e.preventDefault()
    back()
  }
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) {
      const r = sheet.getBoundingClientRect()
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) back()
    }
  })
  sheet.showModal()
}
function modal(title, content) {
  dialog = { title, content }
  render(true)
}
function tab(k) {
  toast.classList.remove('show')
  stopAudio()
  dialog = null
  previous = []
  view = k
  query = ''
  filter = 'all'
  group = 'all'
  lessonUnit = null
  render()
}
function go(k) {
  toast.classList.remove('show')
  stopAudio()
  dialog = null
  if (view !== k) previous.push({ view, y: window.scrollY, key: runKey })
  view = k
  render()
}
function back() {
  if (store?.choices.length) return
  toast.classList.remove('show')
  stopAudio()
  if (dialog) {
    dialog = null
    render(true)
    return
  }
  if (view === 'test' && s.test) {
    s.test = null
    save()
  }
  if (view === 'run' && (currentRun()?.finished || currentRun()?.settled)) {
    delete s.runs[runKey]
    save()
  }
  const prev = previous.pop()
  view = prev?.view || (s.started ? 'home' : 'welcome')
  render()
  window.scrollTo(0, prev?.y || 0)
}
function beginRun(key, make, reset = false) {
  if (view === 'run' && currentRun()?.finished) delete s.runs[runKey]
  runKey = key
  if (reset || !inProgress(s.runs[key])) s.runs[key] = make()
  save()
  if (view === 'run') render()
  else go('run')
}
function lesson(id) {
  const l = byId[id]
  if (!l || !path(s).includes(l)) return
  const replay = complete(s, l)
  if (!replay) s.resume[s.mode] = id
  const key = s.mode + '-' + id
  beginRun(key, () => ({ ...courseRun(s, l), replay }), replay && !s.runs[key]?.replay)
}
function exam(id) {
  const u = units.find((unit) => unit.id === id)
  if (!u || !unitReady(s, u)) return
  beginRun(checkKey(s, u), () => examRun(s, u))
}
function check(index) {
  const r = currentRun(),
    q = r.steps[r.i]
  if (r.result || isInfo(q)) return
  const d = detail(q)
  const answer =
    index === null
      ? null
      : q.type === 'speak'
        ? d.answer
        : q.type === 'write' && !r.bank
          ? (r.typed || '').trim()
          : q.type === 'order' || q.type === 'write'
            ? (r.order || []).map((i) => d.parts[i]).join(' ')
            : d.options[index]
  mark(
    s,
    r,
    q.type === 'write' && answer !== null ? checkWriting(answer, d.answer) : answer === d.answer,
    answer,
  )
  save()
  render(true)
  const feedback = $('.feedback, .selfnote')
  if (feedback && feedback.getBoundingClientRect().bottom > innerHeight - 90)
    feedback.scrollIntoView({ block: 'center' })
}
function setMode() {
  const name = draft.name.trim()
  if (
    !name ||
    [...Object.entries(presets), ...Object.entries(s.custom)].some(
      ([k, p]) => k !== editing && p.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    message(name ? 'Такое название уже есть' : 'Введите название режима')
    $('#name').focus()
    return
  }
  const id = editing || 'c' + Date.now()
  const changed =
    editing && (draft.track !== s.custom[id].track || draft.features.join() !== s.custom[id].features.join())
  draft.name = name
  if (changed) snapshotCredits(s)
  s.custom[id] = draft
  if (changed) {
    for (const key of Object.keys(s.runs)) {
      if (!key.startsWith(id + '-')) continue
      if (s.runs[key].lesson) s.runs[key] = replan(s, s.runs[key])
      else delete s.runs[key]
    }
    if (!path(s).includes(byId[s.resume[id]])) delete s.resume[id]
  }
  choose(id)
}
let imported
async function restore(file) {
  if (!file) return
  try {
    if (file.size > 2000000) throw Error()
    const n = JSON.parse(await file.text(), (k, v) => {
      if (['__proto__', 'constructor', 'prototype'].includes(k)) throw Error()
      return v
    })
    if (typeof n.started !== 'boolean' || !['A0', 'A1'].includes(n.start) || typeof n.mode !== 'string')
      throw Error()
    if (
      n.version !== 1 ||
      !['full', 'talk', 'trip', ...Object.keys(n.custom)].includes(n.mode) ||
      !Object.hasOwn(goals, n.goal.kind) ||
      !goals[n.goal.kind][2].includes(n.goal.n)
    )
      throw Error()
    for (const [k, p] of Object.entries(n.custom)) {
      if (!/^c\d+$/.test(k) || typeof p.name !== 'string' || p.name.length > 32) throw Error()
      for (const [arr, opts] of [
        [p.features, features],
        [p.metrics, metrics],
        [p.widgets, widgets],
      ])
        if (!arr.every((x) => opts.some(([key]) => x === key))) throw Error()
    }
    if (
      ![null, 'light', 'dark'].includes(n.theme) ||
      ![null, ...levels.map(([x]) => x)].includes(n.level) ||
      !n.favorites.every((k) => Object.hasOwn(cards, k))
    )
      throw Error()
    for (const [k, d] of Object.entries(n.days)) {
      if (
        !/^\d{4}-\d\d-\d\d$/.test(k) ||
        !['answers', 'right', 'lessons', 'seconds'].every((m) => Number.isSafeInteger(d[m]) && d[m] >= 0)
      )
        throw Error()
    }
    for (const [k, d] of Object.entries(n.rules || {}))
      if (
        !byId[k]?.grammar ||
        !Number.isInteger(d.stage) ||
        d.stage < 0 ||
        d.stage > 6 ||
        typeof d.due !== 'string' ||
        !Number.isInteger(d.miss)
      )
        throw Error()
    for (const [k, d] of Object.entries(n.words))
      if (
        !Object.hasOwn(cards, k) ||
        !Number.isInteger(d.stage) ||
        typeof d.due !== 'string' ||
        !Number.isInteger(d.miss)
      )
        throw Error()
    for (const [k, d] of Object.entries(n.done))
      if (!Object.hasOwn(byId, k) || !Array.isArray(d)) throw Error()
    for (const k of Object.values(n.resume)) if (!Object.hasOwn(byId, k)) throw Error()
    for (const [key, r] of Object.entries(n.runs)) {
      if (
        !/^[A-Za-z0-9-]+$/.test(key) ||
        typeof r.title !== 'string' ||
        !Array.isArray(r.steps) ||
        !Number.isInteger(r.i) ||
        r.i < 0 ||
        (r.i >= r.steps.length && !r.finished)
      )
        throw Error()
      if (r.lesson && (!Object.hasOwn(byId, r.lesson) || !Array.isArray(r.parts))) throw Error()
      if (r.favoriteMode && !['full', 'talk', 'trip', ...Object.keys(n.custom)].includes(r.favoriteMode))
        throw Error()
      if (
        !Number.isSafeInteger(r.count) ||
        !Number.isSafeInteger(r.right) ||
        !Array.isArray(r.errors) ||
        !r.errors.every((e) => typeof e === 'string') ||
        !r.steps.length
      )
        throw Error()
      if (r.order && !r.order.every((x) => Number.isSafeInteger(x))) throw Error()
      if (r.typed != null && (typeof r.typed !== 'string' || r.typed.length > 160)) throw Error()
      if (r.exam && (!units.some((u) => u.id === r.exam) || r.pass !== Math.ceil(r.steps.length * 0.75)))
        throw Error()
      for (const q of r.steps) {
        if (
          ![
            'card',
            'rule',
            'order',
            'speak',
            'gap',
            'dialog',
            'read',
            'reverse',
            'listen',
            'story',
            'write',
          ].includes(q.type) ||
          !Number.isFinite(q.seed) ||
          !Object.hasOwn(['rule', 'gap', 'story', 'write'].includes(q.type) ? byId : cards, q.id)
        )
          throw Error()
        detail(q)
      }
    }
    delete n._sync
    normalizeProgress(n)
    if (
      !n.mistakes ||
      !n.pendingRules ||
      !n.starSeen ||
      [n.mistakes, n.pendingRules, n.starSeen].some((v) => typeof v !== 'object' || Array.isArray(v))
    )
      throw Error()
    for (const [key, q] of Object.entries(n.mistakes)) {
      if (
        key !== q.type + ':' + q.id ||
        !['gap', 'read', 'reverse', 'dialog', 'listen', 'speak', 'order', 'story', 'write'].includes(q.type)
      )
        throw Error()
      if (['gap', 'story', 'write'].includes(q.type) ? !byId[q.id]?.grammar : !Object.hasOwn(cards, q.id))
        throw Error()
    }
    for (const key of Object.keys(n.pendingRules)) if (!byId[key]?.grammar) throw Error()
    for (const ids of Object.values(n.starSeen))
      if (!Array.isArray(ids) || ids.some((k) => !Object.hasOwn(cards, k))) throw Error()
    for (const key of ['checks', 'credits', 'failed', 'rules'])
      if (!n[key] || typeof n[key] !== 'object' || Array.isArray(n[key])) throw Error()
    for (const ids of Object.values(n.credits))
      if (!Array.isArray(ids) || ids.some((id) => !Object.hasOwn(byId, id))) throw Error()
    for (const group of Object.values(n.checks))
      if (
        !group ||
        typeof group !== 'object' ||
        Array.isArray(group) ||
        Object.keys(group).some((id) => !units.some((u) => u.id === id) || group[id] !== true)
      )
        throw Error()
    imported = n
    modal(
      'Загрузить копию?',
      `<p>В копии ${Object.keys(n.done).length} уроков с прогрессом. Данные в приложении будут заменены. Сначала можно сохранить текущий прогресс.</p>${button('export', 'Сохранить текущие данные', 'soft')}${primary('restore', 'Загрузить копию', 'upload')}`,
    )
  } catch {
    message('Не удалось открыть копию. Выберите файл этого приложения.')
  }
}
let activeMs = 0
function tick() {
  if (store?.choices.length) return
  const now = Date.now()
  if (
    view === 'run' &&
    !dialog &&
    s &&
    !document.hidden &&
    !currentRun()?.finished &&
    now - lastAction < 70000 &&
    now - tickTime < 12000
  ) {
    activeMs += Math.max(0, now - tickTime)
    const secs = Math.floor(activeMs / 1000)
    activeMs %= 1000
    if (secs > 0) {
      daily(s).seconds += secs
      if (daily(s).seconds % 15 === 0) save()
    }
  }
  tickTime = now
  if (currentDay !== day() && s) {
    currentDay = day()
    if (['stats', 'home', 'words'].includes(view)) render(true)
  }
}
function click(el) {
  const [a, k, arg] = el.dataset.act.split(':')
  if (a === 'sound') {
    $('dialog .audioError')?.remove()
    toast.classList.remove('show')
    play(el, decodeURIComponent(k))
    return
  }
  stopAudio()
  switch (a) {
    case 'back':
    case 'dismiss':
      return back()
    case 'tab':
      if (view === 'run' && currentRun()?.finished) {
        delete s.runs[runKey]
        save()
      }
      return tab(k)
    case 'theme':
    case 'auto':
      s.theme = k || null
      save()
      return render(true)
    case 'settings':
    case 'guide':
    case 'grammar':
    case 'modes':
      return go(a)
    case 'topic': {
      runKey = s.mode + '-topic-' + k
      s.runs[runKey] = practiceRun(byId[k].grammar.name, [task('rule', k), task('gap', k)])
      save()
      return go('run')
    }
    case 'choose':
      return choose(k)
    case 'new':
    case 'edit':
      return configure(a === 'new')
    case 'track':
      draft.track = k
      return render(true)
    case 'toggle':
      draft[k] = draft[k].includes(arg) ? draft[k].filter((id) => id !== arg) : [...draft[k], arg]
      return render(true)
    case 'up':
    case 'down': {
      const i = draft.widgets.indexOf(k)
      draft.widgets.splice(i, 1)
      draft.widgets.splice(i + (a === 'up' ? -1 : 1), 0, k)
      return render(true)
    }
    case 'apply':
      return setMode()
    case 'remove':
      return modal(
        'Удалить режим?',
        `<p>«${getTitle(editing)}» исчезнет из списка. Общая статистика и пройденные уроки сохранятся.</p>${button('drop', 'Удалить', 'danger')}${link('dismiss', 'Отмена')}`,
      )
    case 'drop': {
      delete s.custom[editing]
      delete s.resume[editing]
      delete s.starSeen[editing]
      delete s.checks[editing]
      delete s.credits[editing]
      for (const id of Object.keys(s.failed)) if (id.startsWith(editing + '-')) delete s.failed[id]
      for (const key of Object.keys(s.runs)) if (key.startsWith(editing + '-')) delete s.runs[key]
      return choose('full')
    }
    case 'goal':
      goalDraft = { ...s.goal }
      return go('goal')
    case 'kind':
      goalDraft = { kind: k, n: goals[k][2][0] }
      return render(true)
    case 'amount':
      goalDraft.n = +k
      return render(true)
    case 'acceptGoal':
      s.goal = goalDraft
      save()
      back()
      return message('Цель сохранена')
    case 'period':
      period = period === 7 ? 30 : 7
      return render(true)
    case 'unit': {
      const focus = openUnit()
      lessonUnit = focus === +k ? -1 : +k
      render(true)
      const current = $('[data-act="unit:' + k + '"]')
      if (
        current.getBoundingClientRect().top < 0 ||
        current.getBoundingClientRect().bottom > innerHeight - 120
      )
        current.scrollIntoView({ block: 'start' })
      return
    }
    case 'lesson':
      return lesson(k)
    case 'conversation':
      return conversation(k)
    case 'exam':
      return exam(k)
    case 'bank': {
      const r = currentRun()
      r.bank = !r.bank
      save()
      return render(true)
    }
    case 'drill':
      return drill(k)
    case 'test': {
      s.test = { answers: [], result: 'A0', orders: Array.from({ length: 12 }, () => shuffle([0, 1, 2])) }
      save()
      return go('test')
    }
    case 'startLevel':
      s.start = s.start === 'A1' ? 'A0' : 'A1'
      save()
      return render(true)
    case 'testPick':
      testChoice(s, +k)
      save()
      return render()
    case 'afterTest':
      s.test = null
      save()
      return tab(s.started ? 'home' : 'welcome')
    case 'filter':
      filter = k
      return render(true)
    case 'clear':
      filter = 'all'
      group = 'all'
      query = ''
      return render()
    case 'star': {
      if (s.favorites.includes(k))
        for (const [mode, seen] of Object.entries(s.starSeen))
          s.starSeen[mode] = seen.filter((id) => id !== k)
      if (!s.words[k]) s.words[k] = { stage: 0, due: day(), miss: 0 }
      s.favorites = s.favorites.includes(k) ? s.favorites.filter((x) => x !== k) : [...s.favorites, k]
      save()
      if (dialog?.historyIndex != null) return showHistory(dialog.historyIndex)
      if (dialog) dialog.content = cardContent(cards[k])
      return render(true)
    }
    case 'history':
      return showHistory(k == null ? undefined : Number(k))
    case 'card':
      return modal(byId[cards[k].lesson].title, cardContent(cards[k]))
    case 'reveal':
      currentRun().reveal = true
      save()
      return render(true)
    case 'token':
    case 'untoken': {
      const r = currentRun()
      r.order ??= []
      if (a === 'token' && !r.order.includes(+k)) r.order.push(+k)
      else if (a === 'untoken') r.order.splice(+k, 1)
      save()
      return render(true)
    }
    case 'spoken':
    case 'answer':
    case 'check':
    case 'skip':
      return check(a === 'skip' ? null : +k)
    case 'next': {
      const r = currentRun()
      advance(s, r)
      save()
      return render()
    }
    case 'redo': {
      const r = currentRun()
      const steps = errorTasks(r).map((q) => task(q.type, q.id))
      if (!steps.length) return tab('practice')
      delete s.runs[runKey]
      runKey = s.mode + '-redo'
      s.runs[runKey] = practiceRun('Работа над ошибками', steps)
      save()
      return render()
    }
    case 'export': {
      return download(s, 'English')
    }
    case 'backup':
      return download(store.recovery[+k], 'English-recovery-' + (+k + 1))
    case 'import':
      $('#file').click()
      return
    case 'restore': {
      const modified = s.modified
      Object.assign(s, imported, { modified, test: null })
      save()
      return tab(s.started ? 'home' : 'welcome')
    }
  }
}
root.addEventListener('click', (event) => {
  const el = event.target.closest('button[data-act]')
  if (el && !el.disabled) {
    tick()
    lastAction = Date.now()
    click(el)
  }
})
root.addEventListener('input', (e) => {
  if (e.target.id === 'writing') {
    const r = currentRun()
    if (r && !r.result) {
      r.typed = e.target.value
      $('.stick [data-act="check"]').disabled = !r.typed.trim()
      save()
    }
  }
  if (e.target.id === 'search') {
    query = e.target.value
    $('#list').innerHTML = wordList()
    prepareAudio()
  }
  if (e.target.id === 'name') draft.name = e.target.value
})
root.addEventListener('change', (e) => {
  if (e.target.id === 'file') restore(e.target.files[0])
  if (e.target.id === 'group') {
    group = e.target.value
    $('#list').innerHTML = wordList()
    prepareAudio()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'writing' && !e.isComposing && !dialog && e.target.value.trim()) {
    e.preventDefault()
    $('.stick [data-act="check"]')?.click()
  }
  if (e.key === 'Escape' && !dialog && !store?.choices.length && previous.length) back()
})
async function boot() {
  try {
    tg = await telegram()
  } catch {
    root.innerHTML =
      '<div class="loading">Не удалось подключиться к Telegram.' +
      button('reload', 'Повторить', 'soft') +
      '</div>'
    $('[data-act=reload]').onclick = () => location.reload()
    return
  }
  store = await openStore(tg, updateStatus, incoming)
  s = normalizeProgress(store.state)
  if (store.choices.length) queueMicrotask(showConflict)
  view = s.started ? 'home' : 'welcome'
  if (s.test) {
    previous = [{ view, y: 0 }]
    view = 'test'
  }
  const params = new URLSearchParams(location.search)
  if (
    !store.choices.length &&
    (tg?.initDataUnsafe?.start_param === 'help' ||
      params.get('tgWebAppStartParam') === 'help' ||
      params.get('guide') === '1')
  ) {
    previous.push({ view, y: 0 })
    view = 'guide'
  }
  tg?.BackButton?.onClick(back)
  tg?.onEvent?.('themeChanged', () => {
    if (!s.theme) render(true)
  })
  system.addEventListener?.('change', () => {
    if (!s.theme) render(true)
  })
  setInterval(tick, 1000)
  window.addEventListener('online', store.refresh)
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) store.refresh()
  })
  document.addEventListener('visibilitychange', () => {
    tick()
    if (document.hidden) {
      stopAudio()
      if (view === 'run') save()
      store.push()
    } else {
      lastAction = Date.now()
      store.refresh()
    }
  })
  window.addEventListener('pagehide', () => {
    stopAudio()
    store.push()
  })
  render()
}
boot()
