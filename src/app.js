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
  returning,
  complete,
  next,
  shuffle,
  task,
  courseRun,
  replan,
  practiceRun,
  isInfo,
  mark,
  advance,
  detail,
  testChoice,
} from './engine.js'
import { openStore, telegram, portable } from './store.js'
import { brand, london } from './art.js'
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
const bar = (n) => `<div class="bar"><i style="width:${Math.round(n * 100)}%"></i></div>`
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
  activeAudio,
  playing = 0,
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
    : l.level + ' · Урок ' + (path(s).indexOf(l) + 1)
function goalInfo() {
  const a = s.days[day()] || { answers: 0, seconds: 0, lessons: 0 }
  const k = s.goal.kind,
    n = s.goal.n
  const value = k === 'minutes' ? Math.floor(a.seconds / 60) : a[k]
  const text =
    k === 'lessons' && n === 1 ? 'урока' : k === 'lessons' ? 'уроков' : k === 'minutes' ? 'мин' : 'ответов'
  return { value, n, text, ratio: Math.min(1, value / n) }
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
  const { value, n, text, ratio } = goalInfo()
  return block(
    '',
    heading2('Цель на день', round('goal', 'pencil', 'Изменить цель', 'bare')) +
      `<div class="target"><div class="ring" style="--pct:${ratio * 100}%">${icon(ratio === 1 ? 'check' : 'target', 24)}</div><div><b>${value} из ${n} ${text}</b><small>${ratio === 1 ? 'Цель достигнута!' : 'Сегодня · ' + Math.round(ratio * 100) + '%'}</small></div></div>`,
    'targetblock',
  )
}
function lessonRow(l) {
  const done = complete(s, l),
    part = s.runs[s.mode + '-' + l.id]
  return row(
    'lesson:' + l.id,
    done ? 'check' : part ? 'pause' : units[l.unit].icon,
    done ? 'mint' : part ? 'orange' : 'blue',
    l.title,
    part?.needsReview
      ? 'Нужно закрепить'
      : part && !part.finished
        ? 'Продолжить · шаг ' + (part.i + 1)
        : done
          ? 'Пройдено · повторить'
          : s.done[l.id]
            ? 'Дополнить урок'
            : l.goal,
  )
}
function home() {
  const list = path(s),
    l = byId[s.resume[s.mode]] || next(s),
    r =
      l && s.runs[s.mode + '-' + l.id] && !s.runs[s.mode + '-' + l.id].finished
        ? s.runs[s.mode + '-' + l.id]
        : null,
    n = due(s).length
  const advanced = !travel(s) && s.start === 'A1'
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
          n ? plural(n, 'карточка', 'карточки', 'карточек') + ' сегодня' : 'Задания на слух и диалоги',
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
 <section class="hero"><div class="heroCopy"><span class="badge">${l ? description(l) : advanced ? 'Все уроки маршрута пройдены' : 'Все уроки пройдены'}</span><h2>${l ? l.title : advanced ? 'Маршрут A1 завершён!' : 'Курс завершён!'}</h2><p>${r ? 'Шаг ' + (r.i + 1) + ' из ' + r.steps.length : l ? l.goal : advanced ? 'Основы A0 доступны в разделе «Курс».' : 'Поддерживайте навыки в практике.'}</p>
 ${l ? primary('lesson:' + l.id, r ? 'Продолжить' : s.done[l.id] ? 'Дополнить урок' : 'Начать урок', 'play') : primary('tab:practice', 'К практике')}</div>
 <div class="heroPic">${london(true)}</div></section>
 ${guideLink()}
 ${travel(s) ? block('', row('tab:words', 'book-audio', 'orange', 'Разговорник', '48 фраз с озвучкой и поиском'), 'single quick') : ''}
 <div class="grid">${profile(s)
   .widgets.map((k) => blocks[k]())
   .join('')}</div></div>`
}
function course() {
  const list = path(s)
  const open = lessonUnit ?? next(s)?.unit ?? list[0].unit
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
         n === part.length ? 'mint' : ['blue', 'violet', 'mint', 'orange'][i % 4],
         u.title,
         (travel(s) ? '' : (inPlan(s, part[0]) ? u.level : 'A0 · дополнительно') + ' · ') +
           n +
           ' из ' +
           part.length,
         icon(open === i ? 'chevron-up' : 'chevron-down'),
         'unit',
       ) + (open === i ? '<div class="lessonlist">' + part.map(lessonRow).join('') + '</div>' : ''),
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
    `data-speed="${slow ? '.72' : '1'}" aria-label="${caption || 'Послушать'}"`,
  )
const audioPair = (text) =>
  `<div class="audioPair">${speakButton(text, false, 'Слушать', 'listenBtn')}${speakButton(text, true, 'Медленно', 'slow')}</div>`
function guide() {
  const sample = cards['hello-0']
  const origin = previous.at(-1)?.view
  const exit = {
    settings: 'Вернуться в настройки',
    test: 'Вернуться к тесту',
    home: 'К занятиям',
    welcome: 'Выбрать курс',
  }[origin]
  const step = (title, body, extra = '') =>
    `<li><div><h2>${title}</h2><p>${body}</p>${extra}</div></li>`
  const question = (title, body) =>
    `<details><summary>${title}${icon('chevron-down', 18)}</summary><p>${body}</p></details>`
  const start = s.started
    ? 'На экране «Сегодня» нажмите «Начать урок» или «Продолжить». Выбрать другую тему можно во вкладке «Курс».'
    : s.start === 'A1'
      ? 'Выберите «С грамматикой · от A1». Если хотите повторить основы, сначала нажмите «Начать с нуля». Затем на экране «Сегодня» нажмите «Начать урок».'
      : 'Впервые учите английский? Выберите «С нуля с грамматикой». На экране «Сегодня» нажмите «Начать урок».'
  return (
    heading('Как заниматься', 'Научитесь знакомиться, заказывать еду и спрашивать дорогу. Объяснения на русском.') +
    `<ol class="guideSteps block">
     ${step(s.started ? 'Откройте урок' : 'Выберите курс', start)}
     ${step(
       'Послушайте и повторите',
       'Нажмите «Слушать» и повторите вслух. Трудно разобрать слово? Нажмите «Медленно».',
       `<div class="guideSample"><b lang="en">${esc(sample.en)}</b> ${esc(sample.ru)}<small>Примерно «хэло́у»</small>${audioPair(sample.sound)}</div>`,
     )}
     ${step('Проверьте себя', 'В уроке нажмите «Дальше». Когда появится вопрос, выберите ответ. Если ошибётесь, увидите подсказку.')}
    </ol>` +
    primary('back', exit || 'Назад') +
    block(
      'Частые вопросы',
      question('Как открыть уроки в Telegram?', 'Нажмите «Учиться» внизу чата или «Открыть приложение» в профиле бота. Если уже нажали «Старт», ждать сообщения не нужно. Все занятия проходят в приложении.') +
        question('Какой курс выбрать?', '«С нуля с грамматикой» знакомит с буквами, словами и правилами. В разговорном курсе вы слушаете фразы и отвечаете собеседнику. Для путешествий есть курс «Английский в поездке» и разговорник с 48 фразами для 12 ситуаций.') +
        question('Нужно ли проходить тест?', 'Нет. Если уже знаете несколько слов, нажмите «Определить уровень» при первом входе или «Проверить уровень» в настройках. Если сомневаетесь, выбирайте «Не знаю».') +
        question('Как проверить произношение?', 'В задании «Скажите по-английски» произнесите фразу и нажмите «Сверить с образцом». Сравните с записью и выберите «Получилось» или «Ещё раз». Микрофон не нужен.') +
        question('Где повторять слова и ошибки?', 'Откройте «Практику». Когда появятся задания с ошибками, выберите «Работа над ошибками». Результаты занятий можно посмотреть во вкладке «Прогресс».') +
        question('Как сменить режим или поставить цель?', 'На экране «Сегодня» нажмите на название режима. Чтобы выбрать задания или установить цель на день, откройте настройки в правом верхнем углу.') +
        question('Как продолжить с того же шага?', 'Нажмите крестик вверху урока. Чтобы вернуться, нажмите «Продолжить» на экране «Сегодня» в том же режиме. Прерванный урок также можно найти во вкладке «Курс».') +
        question('Как перейти на другое устройство?', 'В Telegram откройте «Настройки» → «Мой прогресс». Дождитесь сообщения «Прогресс сохранён в Telegram» и откройте приложение на другом устройстве под тем же аккаунтом. В браузере сохраните копию в настройках и загрузите её на другом устройстве. Загрузка заменит текущий прогресс после подтверждения.') +
        '<p class="storage" role="status">' + statusText[status] + '</p>',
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
              `<div class="word">${speakButton(t.sound)}<div class="rowtext">${button('card:' + t.id, '<b lang="en">' + esc(t.en) + '</b><small>' + esc(t.ru) + '</small>', 'wordlink')}</div>${favButton(t.id)}</div>`,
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
  const n = due(s).length,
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
            plural(n, 'карточка', 'карточки', 'карточек'),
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
    order: 'Собрать фразу',
    star: 'Избранное',
  }[k]
  if (['due', 'star'].includes(k)) {
    ids = k === 'due' ? due(s) : favoriteBatch(s, s.favorites.filter(valid))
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
  if (k === 'dialog' || k === 'gap') {
    const candidates = list.filter((l) => (k === 'gap' ? !!l.grammar : !l.alphabet))
    const known = candidates.filter((l) => s.done[l.id] || l.terms.some((t) => s.words[t.id]))
    ids = shuffle(known.length ? known : candidates.slice(0, 3)).map((l) =>
      k === 'gap' ? l.id : l.scene.reply.id,
    )
  }
  const selected = k === 'errors' ? reviewErrors(s).slice(0, 8) : ids.slice(0, 8).map((id) => ({ type, id }))
  if (!selected.length) return message('Пока нет подходящих заданий')
  runKey = s.mode + '-practice-' + k
  const existing = s.runs[runKey]
  const staleStar = k === 'star' && existing?.steps.slice(existing.i).some((q) => !s.favorites.includes(q.id))
  const staleErrors =
    k === 'errors' && existing?.steps.slice(existing.i).some((q) => !s.mistakes[q.type + ':' + q.id])
  if (!existing || existing.finished || staleStar || staleErrors) {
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
      `<p class="storage">${statusText[status]}</p><small>Версия 0.1.2</small>` +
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
      features.filter(([id]) => draft.track !== 'trip' || !['letters', 'rule'].includes(id)),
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
  return `<div class="flash"><div class="between"><span class="badge">${letter ? 'Буква' : t.en.includes(' ') ? 'Фраза' : 'Слово'}</span>${favButton(t.id)}</div>
 <div class="focus"><h2 lang="en" class="${t.en.length > 19 ? 'long' : ''}">${esc(t.en)}</h2><p>${letter ? 'Название · ' : ''}${esc(t.ru)}</p></div>
 ${audioPair(t.sound)}
 <div class="tip">${icon('lightbulb', 21)}<span>${esc(t.tip)}</span>${letter ? speakButton(eg) : ''}</div>
 </div>`
}
function finish(r) {
  const l = byId[r.lesson],
    other = next(s)
  if (r.pendingRule)
    return (
      front(r) +
      `<div class="finish">${mini('book-open', 'violet', 36)}
    <h1>Осталось закрепить правило</h1><p>Остальная часть урока сохранена. Ответьте на вопрос по правилу здесь или позже в разделе «Практика».</p>
    ${primary('redo', 'Разобрать ошибки', 'rotate-ccw')}${link('tab:home', 'Сделать перерыв')}</div>`
    )
  if (r.needsReview)
    return (
      front(r) +
      `<div class="finish">${mini('heart-handshake', 'orange', 36)}
 <h1>Давайте закрепим</h1><p>Пока верно ${r.right} из ${r.count}. Слова уже в словаре. Чтобы завершить урок, ответьте верно хотя бы на половину заданий с учётом повторных попыток.</p>
 ${primary('lesson:' + l.id, 'Пройти ещё раз', 'rotate-ccw')}${link('tab:home', 'Сделать перерыв')}</div>`
    )
  return (
    front(r) +
    `<div class="finish">${mini('party-popper', 'mint', 36)}
 <h1>${l ? 'Урок пройден!' : 'Готово!'}</h1><p>${esc(r.title)} · ${r.right} из ${r.count} верно</p>
 ${r.errors.length ? '<p>Вернитесь к заданиям, которые вызвали трудности.</p>' + button('redo', icon('rotate-ccw') + 'Разобрать ошибки', 'soft') : '<p>Все ответы верные. Отличная работа!</p>'}
 ${l && other ? primary('lesson:' + other.id, 'Дальше · ' + other.title) : primary('tab:home', 'На главную')}
 ${l && other ? link('tab:home', 'На главную') : link('tab:practice', 'К практике')}</div>`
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
    main = `<div class="rule">${mini('book-open', 'violet')}<p>${esc(l.grammar.explain)}</p>
  <div class="example"><strong lang="en">${esc(l.grammar.full)}</strong><small>${esc(l.grammar.translation)}</small>${audioPair(l.grammar.full)}</div></div>`
    action = primary('next', 'Попробовать')
  } else {
    switch (q.type) {
      case 'speak': {
        title = 'Скажите по-английски'
        subtitle = 'Произнесите фразу по памяти. Микрофон не нужен.'
        main = `<div class="spoken">${mini('audio-lines', 'mint', 27)}<h2>${esc(t.ru)}</h2>
    ${r.reveal ? '<div class="example"><strong lang="en">' + esc(t.en) + '</strong>' + audioPair(t.sound) + '</div>' : ''}</div>`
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
        main = `<div class="prompt"><h2 lang="en">${esc(t.en)}</h2>${speakButton(t.sound)}</div>`
        break
      case 'reverse':
        title = letter ? 'Найдите букву' : 'Как сказать по-английски?'
        main = '<h2 class="prompt">' + esc(t.ru) + '</h2>'
        break
      case 'listen':
        title = letter ? 'Какая буква звучит?' : 'Что вы услышали?'
        subtitle = letter ? 'Выберите название буквы.' : 'Послушайте и выберите перевод.'
        main = `<div class="ear">${audioPair(t.sound)}${r.reveal || res ? '<strong>' + esc(t.en) + '</strong>' : link('reveal', 'Показать текст')}</div>`
        break
      case 'gap':
        title = 'Заполните пропуск'
        main = `<div class="gap"><h2>${esc(l.grammar.gap).replace('___', '<em>' + (res ? esc(d.answer) : '…') + '</em>')}</h2><p>${l.grammar.translation}</p></div>`
        break
      case 'dialog':
        title = l.alphabet ? 'Прочитайте слово' : 'Что ответите?'
        subtitle = l.scene.situation
        main = `<div class="dialogue">${mini('user-round', 'violet')}<div><b lang="en">${esc(l.scene.line)}</b><small>${esc(l.scene.meaning)}</small></div>${speakButton(l.scene.line)}</div>`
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
    if (!['order', 'speak'].includes(q.type)) {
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
        main += `<div class="feedback ${res.ok ? 'right' : 'retry'}" role="status"><div class="between"><b>${res.ok ? 'Верно!' : res.choice === null ? 'Запомним вместе' : 'Правильный ответ'}</b>${speakButton(d.sound)}</div><strong>${esc(d.full)}</strong><p>${esc(d.help)}</p></div>`
      action = primary('next', r.i === r.steps.length - 1 ? 'Завершить' : 'Дальше')
    }
  }
  return (
    front(r) +
    `<div class="runBody"><div class="runQuestion" aria-live="polite">${q.retry || q.review ? '<span class="badge">' + (q.retry ? 'Ещё раз' : 'Повторение') + '</span>' : ''}<h1>${title}</h1>${subtitle ? '<p>' + esc(subtitle) + '</p>' : ''}</div>
 ${block('', main, 'workcard')}<div class="stick">${action}</div></div>`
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
  const active = copy.resume[copy.mode],
    run = copy.runs[copy.mode + '-' + active]
  const step = run && !run.finished ? ' · «' + esc(run.title) + '», шаг ' + (run.i + 1) : ''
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
    return
  }
  render(true)
}
function save() {
  store.save()
}
function stopAudio() {
  playing++
  if (activeAudio) {
    activeAudio.pause()
    activeAudio = null
  }
  document.querySelectorAll('.playing').forEach((el) => el.classList.remove('playing'))
}
function play(el, text) {
  stopAudio()
  const id = playing
  const audio = new Audio(audioData[text])
  activeAudio = audio
  audio.playbackRate = Number(el.dataset.speed)
  el.classList.add('playing')
  audio.onended = () => {
    if (id === playing) stopAudio()
  }
  audio.play().catch(() => {
    if (id !== playing) return
    stopAudio()
    message('Не удалось включить звук. Можно воспользоваться текстом.')
  })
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
  if (view === 'run' && currentRun()?.finished) {
    delete s.runs[runKey]
    save()
  }
  const prev = previous.pop()
  view = prev?.view || (s.started ? 'home' : 'welcome')
  render()
  window.scrollTo(0, prev?.y || 0)
}
function lesson(id) {
  const l = byId[id]
  if (!l || !path(s).includes(l)) return
  if (view === 'run' && currentRun()?.finished) delete s.runs[runKey]
  runKey = s.mode + '-' + id
  if (!s.runs[runKey] || s.runs[runKey].finished) s.runs[runKey] = courseRun(s, l)
  s.resume[s.mode] = id
  save()
  if (view === 'run') render()
  else go('run')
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
        : q.type === 'order'
          ? (r.order || []).map((i) => d.parts[i]).join(' ')
          : d.options[index]
  mark(s, r, answer === d.answer, answer)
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
      for (const q of r.steps) {
        if (
          !['card', 'rule', 'order', 'speak', 'gap', 'dialog', 'read', 'reverse', 'listen'].includes(
            q.type,
          ) ||
          !Number.isFinite(q.seed) ||
          !Object.hasOwn(['rule', 'gap'].includes(q.type) ? byId : cards, q.id)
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
        !['gap', 'read', 'reverse', 'dialog', 'listen', 'speak', 'order'].includes(q.type)
      )
        throw Error()
      if (q.type === 'gap' ? !byId[q.id]?.grammar : !Object.hasOwn(cards, q.id)) throw Error()
    }
    for (const key of Object.keys(n.pendingRules)) if (!byId[key]?.grammar) throw Error()
    for (const ids of Object.values(n.starSeen))
      if (!Array.isArray(ids) || ids.some((k) => !Object.hasOwn(cards, k))) throw Error()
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
      const focus = lessonUnit ?? next(s)?.unit ?? path(s)[0].unit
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
      if (dialog) dialog.content = cardContent(cards[k])
      return render(true)
    }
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
      if (r.finished && r.lesson) {
        if (r.needsReview) s.resume[s.mode] = r.lesson
        else delete s.resume[s.mode]
      }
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
  if (e.target.id === 'search') {
    query = e.target.value
    $('#list').innerHTML = wordList()
  }
  if (e.target.id === 'name') draft.name = e.target.value
})
root.addEventListener('change', (e) => {
  if (e.target.id === 'file') restore(e.target.files[0])
  if (e.target.id === 'group') {
    group = e.target.value
    $('#list').innerHTML = wordList()
  }
})
document.addEventListener('keydown', (e) => {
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
