import { additions } from './curriculum.js'
import { practiceText } from './activities.js'
// Stable ids are used in progress records. Append new content without reusing ids.
export const levels = [
  ['A0', 'Первые шаги'],
  ['A1', 'Простые разговоры'],
  ['A2', 'Повседневное общение'],
  ['B1', 'Самостоятельная речь'],
  ['B2', 'Уверенная речь'],
]
export const units = [],
  lessons = [],
  cards = {}
function unit(level, title, icon) {
  units.push({ level, title, icon, items: [] })
}
function lesson(id, title, goal, words, rule, scene, alphabet = false) {
  const u = units.at(-1)
  const terms = words.split('|').map((entry, i) => {
    const [en, ru, tip, sound] = entry.split('~')
    const card = { id: id + '-' + i, lesson: id, en, ru, tip, sound: sound || en }
    cards[card.id] = card
    return card
  })
  const [name, explain, gap, translation, answer, ...wrong] = rule ? rule.split('|') : []
  const [situation, line, meaning, reply, why] = scene.split('|')
  const row = {
    id,
    title,
    goal,
    terms,
    unit: units.length - 1,
    level: u.level,
    alphabet,
    grammar: rule
      ? { name, explain, gap, translation, answer, wrong, full: gap.replace('___', answer) }
      : null,
    scene: { situation, line, meaning, reply: terms[+reply], why },
  }
  u.items.push(row)
  lessons.push(row)
}
unit('A0', 'Первый разговор', 'messages-square')
lesson(
  'hello',
  'Привет и пока',
  'Поздороваемся и попрощаемся.',
  'Hello!~Здравствуйте!~Можно сказать и другу, и незнакомому человеку.|Hi!~Привет!~Короткое приветствие для друзей.|Bye!~Пока!~Так прощаются.',
  'Буквы и звуки|В слове Hi две буквы. Первая, H, звучит как лёгкий выдох. Вторая, i, здесь читается «ай». Заглавная H и маленькая h — одна буква.|___i!|Привет!|H|B|L',
  'Вы уходите. Попрощайтесь с другом.|Bye!|Пока!|2|При расставании говорят Bye. Hello и Hi используют при встрече.',
)
lesson(
  'name',
  'Как вас зовут?',
  'Представимся и спросим имя.',
  'I am Anna.~Я Анна.~I означает «я». Произнесите «ай эм» и добавьте своё имя.|My name is Max.~Меня зовут Макс.~My name — «моё имя». Вместо Max назовите себя.|What is your name?~Как вас зовут?~В конце голос немного меняется. Послушайте и повторите.|Nice to meet you!~Приятно познакомиться!~Так отвечают, когда услышали имя.',
  'Я и слово am|По-русски говорим «Я Анна». По-английски между «я» и именем нужно слово-связка am. I пишется с большой буквы. I am можно сократить до I’m.|I ___ Anna.|Я Анна.|am|is|are',
  'Собеседник спрашивает, как вас зовут. Представьтесь как Макс.|What is your name?|Как вас зовут?|1|My name is … — удобный способ назвать своё имя.',
)
lesson(
  'kind',
  'Вежливые слова',
  'Поблагодарим и ответим на благодарность.',
  'Please.~Пожалуйста (при просьбе).~Добавьте в конце просьбы.|Thank you!~Спасибо!~Для первого звука слегка высуньте кончик языка между зубами и выдохните.|You’re welcome!~Не за что!~Ответ на благодарность.|Sorry!~Извините!~Так можно извиниться за небольшую оплошность.',
  'Слова в устойчивой фразе|Thank — «благодарить», you — «тебя» или «вас». Вместе они означают «спасибо». Порядок слов важен.|Thank ___!|Спасибо!|you|I|am',
  'Вы помогли человеку. Ответьте на его благодарность.|Thank you!|Спасибо!|2|На благодарность отвечают You’re welcome. Please добавляют к просьбе.',
)
lesson(
  'mood',
  'Как дела?',
  'Спросим о настроении и ответим.',
  'How are you?~Как дела?~Спросите после приветствия.|I’m fine, thanks.~У меня всё хорошо, спасибо.~I’m — короткое I am.|I’m tired.~Я устал.~Tired значит «уставший». Фраза подходит и женщине.|And you?~А у вас?~Так можно задать тот же вопрос в ответ.',
  'Как сказать о себе|После I am или I’m можно назвать своё состояние. Например, fine — «в порядке», tired — «уставший». Отдельное слово для «мужского» или «женского» рода не нужно.|I ___ tired.|Я устал.|am|you|is',
  'Скажите, что у вас всё хорошо, и поблагодарите.|How are you?|Как дела?|1|I’m fine описывает самочувствие, а thanks означает «спасибо».',
)
unit('A0', 'Алфавит и чтение', 'case-sensitive')
const names = 'эй би си ди и эф джи эйч ай джей кей эл эм эн оу пи кью ар эс ти ю ви дабл-ю экс уай зи'.split(
  ' ',
)
const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const sounds =
  'Apple~яблоко|Bag~сумка|Cat~кот|Dog~собака|Egg~яйцо|Fish~рыба|Go~идти|Hat~шляпа|It~это|Jam~джем|Key~ключ|Lamp~лампа|Milk~молоко|Nose~нос|Orange~апельсин|Pen~ручка|Queen~королева|Red~красный|Sun~солнце|Tea~чай|Up~вверх|Van~фургон|Water~вода|Box~коробка|Yes~да|Zoo~зоопарк'.split(
    '|',
  )
;[
  [
    0,
    5,
    'Буквы A – E',
    'Буква A называется «эй», но в слове cat звучит ближе к широкому «э». Буква C перед a в этом слове передаёт звук «к».',
    '___at',
    'Кот',
    'C',
    'B',
    'E',
  ],
  [
    5,
    10,
    'Буквы F – J',
    'Букву H называют «эйч». В начале слова hat она звучит как лёгкий выдох. Попробуйте выдохнуть на ладонь.',
    '___at',
    'Шляпа',
    'H',
    'F',
    'J',
  ],
  [
    10,
    15,
    'Буквы K – O',
    'В слове milk буква i даёт короткий звук, похожий на «и». В hi эта же буква читается «ай». Учите звучание вместе со словом.',
    '___ilk',
    'Молоко',
    'M',
    'L',
    'N',
  ],
  [
    15,
    20,
    'Буквы P – T',
    'Буква Q часто стоит вместе с u. В слове queen сочетание qu читается слитно, приблизительно как «кв».',
    '___ueen',
    'Королева',
    'Q',
    'P',
    'T',
  ],
  [
    20,
    26,
    'Буквы U – Z',
    'Для W округлите губы. Для V слегка коснитесь нижней губы верхними зубами. Сравните water и van. В box буква X звучит как «кс».',
    '___ater',
    'Вода',
    'W',
    'V',
    'X',
  ],
].forEach(([a, b, title, tip, gap, ru, yes, no, no2]) => {
  const list = abc
    .slice(a, b)
    .split('')
    .map((letter, i) => {
      const [word, tr] = sounds[a + i].split('~')
      return (
        letter +
        ' ' +
        letter.toLowerCase() +
        '~' +
        names[a + i] +
        '~' +
        word +
        ' — ' +
        tr +
        '. ' +
        (letter === 'X' ? 'Здесь X в конце слова.' : 'Сначала послушайте название буквы, затем слово.') +
        '~' +
        letter
      )
    })
    .join('|')
  const num = abc.indexOf(yes),
    [ex] = sounds[num].split('~')
  lesson(
    'abc' + a,
    title,
    'Узнаем названия букв и послушаем примеры.',
    list,
    ['Как это читается', tip, gap, ru, yes, no, no2].join('|'),
    [
      'С какой буквы начинается это слово?',
      ex,
      ru,
      num - a,
      'Сравните первую букву слова и её маленькую пару.',
    ].join('|'),
    true,
  )
})
lesson(
  'reading',
  'Две буквы, один звук',
  'Узнаем сочетания sh, ch, ee и oo.',
  'Shop~Магазин~Sh звучит близко к «ш».|Cheese~Сыр~Ch звучит близко к «ч». В середине ee — долгий «и».|Green~Зелёный~Сочетание ee передаёт долгий звук «и».|Moon~Луна~Здесь oo звучит как долгий «у».',
  'Читаем по частям|В слове shop четыре буквы, а звуков три. Первые две буквы, sh, произносим как один звук. Сравните с началом cheese.|___op|Магазин|Sh|Ch|Th',
  'Покажите на этикетку со словом «сыр».|Cheese, please.|Сыр, пожалуйста.|1|Слово cheese начинается с ch.',
  true,
)
unit('A0', 'Слова на каждый день', 'hash')
lesson(
  'number',
  'От одного до пяти',
  'Назовём количество и сделаем заказ.',
  'One~Один~Для первого звука округлите губы.|Two~Два~Буква w здесь не звучит.|Three~Три~Для th слегка высуньте кончик языка между зубами и выдохните. Затем сразу произнесите «ри».|Four~Четыре~В конце не раскатывайте звук r.|Five~Пять~Буква i здесь звучит как «ай».',
  'Один и несколько|Book — «книга». Когда предметов несколько, к названию часто добавляют -s. Одна книга — one book, две книги — two books.|Two ___|Две книги|books|book|a book',
  'У вас три билета. Назовите число.|How many tickets?|Сколько билетов?|2|Three означает «три».',
)
lesson(
  'more',
  'От шести до десяти',
  'Поймём номер комнаты или автобуса.',
  'Six~Шесть~Последний звук — «кс».|Seven~Семь~Ударение на первом слоге.|Eight~Восемь~Буквы gh здесь не произносятся.|Nine~Девять~Буква e в конце не читается.|Ten~Десять~Короткий гласный между t и n.',
  'Порядок слов и номер|Если называем номер автобуса, сначала говорим bus — «автобус», затем число. Если считаем автобусы, сначала называем число.|Bus ___|Автобус номер восемь|eight|six|ten',
  'Назовите номер своей комнаты. У вас комната 7.|What room number?|Какой номер комнаты?|1|Seven — семь.',
)
lesson(
  'tea',
  'Чай или вода?',
  'Закажем напиток в кафе.',
  'Tea, please.~Чай, пожалуйста.~Tea — «чай». Две гласные ea дают один долгий звук.|Water, please.~Воду, пожалуйста.~Water — «вода».|Yes, please.~Да, пожалуйста.~Вежливо согласитесь на предложение.|No, thank you.~Нет, спасибо.~Так можно вежливо отказаться.',
  'Как попросить напиток|В короткой просьбе сначала называем то, что хотим. После запятой добавляем please, чтобы просьба звучала вежливо.|Tea, ___.|Чай, пожалуйста.|please|no|you',
  'Вам предлагают чай. Вежливо откажитесь.|Tea?|Чай?|3|No даёт отрицательный ответ, а thank you делает его вежливым.',
)
lesson(
  'help',
  'Если непонятно',
  'Научимся просить о помощи.',
  'I don’t understand.~Я не понимаю.~Скажите это, если не уловили смысл.|Please speak slowly.~Говорите медленно, пожалуйста.~Slowly — «медленно».|Can you repeat that?~Можете повторить?~Repeat — «повторить».|Can you help me?~Можете мне помочь?~Help — «помочь», me — «мне».',
  'Вежливая просьба|Начните с Can you — «можете вы». Затем назовите действие, например help или repeat. Вопрос на письме заканчивается знаком вопроса.|Can you ___ me?|Можете мне помочь?|help|slowly|please',
  'Вы не расслышали номер. Попросите повторить.|Bus number six.|Автобус номер шесть.|2|Repeat означает «повторить».',
)
unit('A1', 'О себе и семье', 'users')
lesson(
  'from',
  'Откуда вы?',
  'Расскажем, из какого мы города.',
  'I am from Moscow.~Я из Москвы.~После from назовите свой город.|Where are you from?~Откуда вы?~Where — «где» или «откуда» в сочетании с from.|She is from London.~Она из Лондона.~She — «она».|We are from Russia.~Мы из России.~We — «мы».',
  'Глагол to be|To be значит «быть». В настоящем времени у него три формы. С I ставим am, с he, she, it — is, с you, we, they — are. По-русски эту связку часто опускаем.|We ___ from Russia.|Мы из России.|are|am|is',
  'Вы из Москвы. Ответьте за себя.|Where are you from?|Откуда вы?|0|Когда говорим о себе, начинаем с I am.',
)
lesson(
  'work',
  'Профессии',
  'Узнаем, кем работает собеседник.',
  'I am a teacher.~Я учитель.~Teacher — человек, который учит.|He is a doctor.~Он врач.~He — «он».|She is an artist.~Она художница.~An ставим перед гласным звуком.|What do you do?~Кем вы работаете?~Обычный вопрос о профессии.',
  'Артикли a и an|Перед названием профессии одного человека обычно нужно короткое слово — артикль. Ставим a перед согласным звуком, an перед гласным. Сравните a doctor и an artist.|She is ___ artist.|Она художница.|an|a|are',
  'Скажите, что вы учитель.|What do you do?|Кем вы работаете?|0|Перед teacher нужен артикль a.',
)
lesson(
  'family',
  'Моя семья',
  'Представим близких людей.',
  'This is my mother.~Это моя мама.~This is — «это».|This is my father.~Это мой папа.~Mother и father — родители.|Her name is Anna.~Её зовут Анна.~Her — «её».|His name is Tom.~Его зовут Том.~His — «его».',
  'Мой, твой, его, её|Перед предметом или именем ставим my — «мой», your — «ваш», his — «его», her — «её». Выбор зависит от того, кому что принадлежит. Перед my и her артикль не нужен.|___ name is Anna.|Её зовут Анна.|Her|His|My',
  'Покажите на фото мамы и представьте её.|Who is this?|Кто это?|0|This is my mother — так можно представить маму.',
)
lesson(
  'people',
  'Кто рядом?',
  'Научимся задавать вопрос и отвечать кратко.',
  'Are you a student?~Вы студент?~В вопросе are встаёт перед you.|Yes, I am.~Да, я студент.~Короткий ответ на вопрос о себе с Are you…?|No, I’m not.~Нет, я не студент.~Not добавляет отрицание.|They are my friends.~Они мои друзья.~They — «они», friends — «друзья».',
  'Вопрос и отрицание с be|В утверждении говорим You are a student. Чтобы спросить, переставьте are перед you. Для отрицания после am, is или are добавьте not. I am not — «я не …».|___ you a student?|Вы студент?|Are|Is|Am',
  'Вас приняли за студента. Вежливо скажите, что это не так.|Are you a student?|Вы студент?|2|В отрицательном ответе есть not.',
)
unit('A1', 'Дом и вещи', 'house')
lesson(
  'room',
  'В комнате',
  'Опишем, что есть в комнате.',
  'There is a table.~Здесь есть стол.~Table — «стол».|There are two chairs.~Здесь два стула.~Chair — «стул».|There is a bed.~Здесь есть кровать.~Bed — «кровать».|Is there a window?~Здесь есть окно?~Window — «окно».',
  'There is и there are|Когда сообщаем, что где-то что-то есть, начинаем с there. Для одного предмета используем is, для нескольких — are. В вопросе is или are переносим в начало.|There ___ two chairs.|Здесь два стула.|are|is|am',
  'Скажите, что в комнате два стула.|What is in the room?|Что в комнате?|1|Для нескольких стульев используем there are.',
)
lesson(
  'keys',
  'Где ключи?',
  'Скажем, где лежат вещи.',
  'The keys are on the table.~Ключи на столе.~On — «на поверхности».|The book is in the bag.~Книга в сумке.~In — «внутри».|The cat is under the bed.~Кот под кроватью.~Under — «под».|Where is my phone?~Где мой телефон?~Where is — «где находится».',
  'Предлоги места|On значит «на», in — «в», under — «под». Когда оба человека понимают, о каком конкретном предмете речь, перед ним часто стоит the. Например, the table — тот самый стол.|The book is ___ the bag.|Книга в сумке.|in|on|under',
  'Подскажите, что ключи лежат на столе.|Where are the keys?|Где ключи?|0|Keys — «ключи», on the table — «на столе».',
)
lesson(
  'bag',
  'Что у вас есть?',
  'Расскажем о своих вещах.',
  'I have a bag.~У меня есть сумка.~I have — «у меня есть».|She has a bike.~У неё есть велосипед.~Bike — «велосипед».|We have a car.~У нас есть машина.~We — «мы».|Do you have a pen?~У вас есть ручка?~A pen — «ручка».',
  'Have и has|Have значит «иметь». С I, you, we, they используем have. Если говорим про he, she, it или одного человека по имени, в утвердительной фразе ставим has.|She ___ a bike.|У неё есть велосипед.|has|have|is',
  'Скажите, что у вас есть сумка.|What do you have?|Что у вас есть?|0|I have — ответ о себе.',
)
lesson(
  'color',
  'Цвет и размер',
  'Уточним, о какой вещи идёт речь.',
  'This bag is red.~Эта сумка красная.~Red — «красный».|That car is blue.~Та машина синяя.~Blue — «синий».|These shoes are black.~Эти туфли чёрные.~Shoes всегда обозначает пару или несколько туфель.|Those boxes are big.~Те коробки большие.~Box — «коробка», boxes — «коробки».',
  'Этот, тот, эти, те|Рядом — this для одного и these для нескольких. Вдали — that для одного и those для нескольких. У прилагательных вроде red и big нет окончания множественного числа.|___ shoes are black.|Эти туфли чёрные.|These|This|That',
  'Ответьте, что сумка красная.|What color is this bag?|Какого цвета эта сумка?|0|Red значит «красный».',
)
unit('A1', 'Обычный день', 'sunrise')
lesson(
  'routine',
  'Мой распорядок',
  'Расскажем об утренних делах.',
  'I get up at seven.~Я встаю в семь.~Get up — «вставать».|I have breakfast.~Я завтракаю.~Have breakfast запоминаем вместе.|I go to work.~Я иду на работу.~Go to work — «идти на работу».|She works at home.~Она работает дома.~At home — «дома».',
  'Обычные действия|Для привычек используем простое настоящее время — Present Simple. После I, you, we, they ставим действие без окончания. После he, she, it в утверждении обычно добавляем -s. I work, но she works.|She ___ at home.|Она работает дома.|works|work|working',
  'Расскажите, во сколько встаёте.|What time do you get up?|Во сколько вы встаёте?|0|At seven — «в семь часов».',
)
lesson(
  'like',
  'Что вы любите?',
  'Поговорим об увлечениях.',
  'I like music.~Мне нравится музыка.~Like — «нравиться».|He likes football.~Ему нравится футбол.~После he слышно окончание -s.|Do you like reading?~Любите читать?~Reading — «чтение».|Does she like tea?~Она любит чай?~После does у like нет окончания -s.',
  'Вопросы с do и does|Чтобы задать вопрос об обычном действии, добавьте do перед I, you, we, they или does перед he, she, it. После does у действия уже нет -s. He likes → Does he like? |___ she like tea?|Она любит чай?|Does|Do|Is',
  'Спросите собеседника, любит ли он читать.|I like books.|Мне нравятся книги.|2|Do you like …? — способ узнать об интересах.',
)
lesson(
  'negative',
  'Что я не делаю',
  'Расскажем о привычках с отрицанием.',
  'I don’t drink coffee.~Я не пью кофе.~Drink — «пить».|We don’t eat meat.~Мы не едим мясо.~Eat — «есть».|He doesn’t drive.~Он не водит машину.~Drive — «вести машину».|She doesn’t work here.~Она здесь не работает.~Here — «здесь».',
  'Отрицание в Present Simple|Перед действием ставим don’t или doesn’t. Don’t — сокращение do not. Для he, she, it используем doesn’t, сокращение does not. Само действие оставляем без -s.|He ___ drive.|Он не водит машину.|doesn’t|don’t|isn’t',
  'Вам предлагают кофе. Объясните, что вы его не пьёте.|Coffee?|Кофе?|0|I don’t drink — «я не пью».',
)
lesson(
  'time',
  'Когда и как часто',
  'Договоримся о времени встречи.',
  'It’s nine o’clock.~Сейчас девять часов.~O’clock означает ровное время.|I work on Monday.~Я работаю в понедельник.~Дни недели пишем с заглавной буквы.|I always walk to work.~Я всегда хожу на работу пешком.~Always — «всегда», walk — «идти пешком».|See you at six!~Увидимся в шесть!~See you — «увидимся».',
  'Время и частота|Перед точным временем ставим at, перед днём недели — on, перед месяцем — in. Слова always («всегда») и often («часто») обычно идут перед основным действием.|See you ___ six!|Увидимся в шесть!|at|on|in',
  'Ответьте, что сейчас девять часов.|What time is it?|Который час?|0|It’s … o’clock — способ назвать время.',
)
unit('A1', 'Еда и покупки', 'shopping-bag')
lesson(
  'order',
  'За столиком',
  'Сделаем заказ и попросим счёт.',
  'I’d like some soup.~Я бы хотел суп.~I’d like — вежливое «я бы хотел».|A cup of tea, please.~Чашку чая, пожалуйста.~Cup — «чашка».|Can I see the menu?~Можно посмотреть меню?~Can I …? — «можно мне …?»|The bill, please.~Счёт, пожалуйста.~В США часто говорят the check.',
  'Считаем предметы и порции|Можно посчитать чашки, но чай обычно измеряют порциями. Поэтому говорят a cup of tea — «чашка чая» или some tea — «немного чая». Some подходит и для soup.|I’d like ___ soup.|Я бы хотел немного супа.|some|a|an',
  'Вы уже поели. Попросите счёт.|Anything else?|Что-нибудь ещё?|3|The bill — «счёт».',
)
lesson(
  'store',
  'В продуктовом',
  'Составим список покупок.',
  'We need some eggs.~Нам нужны яйца.~Need — «нуждаться».|Do we have any milk?~У нас есть молоко?~Milk — «молоко».|We don’t have any bread.~У нас нет хлеба.~Bread — «хлеб».|I need two apples.~Мне нужно два яблока.~Apple — «яблоко».',
  'Some и any|В утвердительной фразе часто используем some — «немного» или «несколько». В обычном вопросе и отрицании ставим any. В предложении угощения можно сказать Would you like some tea?|Do we have ___ milk?|У нас есть молоко?|any|a|many',
  'Уточните, есть ли дома молоко.|We need some eggs.|Нам нужны яйца.|1|Вопрос о наличии начинаем с Do we have.',
)
lesson(
  'price',
  'Сколько стоит?',
  'Спросим цену и количество.',
  'How much is it?~Сколько это стоит?~Так спрашивают о цене одного предмета.|How many bags do you need?~Сколько пакетов вам нужно?~Bag здесь — «пакет».|It’s fifteen dollars.~Это стоит пятнадцать долларов.~В fifteen ударение обычно на втором слоге.|That’s too much.~Это слишком много.~Too much — «слишком много».',
  'How much и how many|Для того, что можно посчитать поштучно, используем how many. Для жидкости или суммы денег — how much. How much is it? — готовый вопрос о цене.|How ___ bags do you need?|Сколько пакетов вам нужно?|many|much|any',
  'Вы продаёте книгу за 15 долларов. Назовите цену.|How much is it?|Сколько это стоит?|2|Fifteen — пятнадцать.',
)
lesson(
  'clothes',
  'В магазине одежды',
  'Попросим примерить и сравним размеры.',
  'Can I try it on?~Можно примерить?~Try on — «примерять».|It’s too small.~Это слишком мало.~Too перед признаком — «слишком».|I need a bigger size.~Мне нужен размер побольше.~Size — «размер».|I’ll take it.~Я это возьму.~Так говорят, когда решили купить вещь.',
  'Сравниваем размеры|К коротким прилагательным часто добавляют -er. Small превращается в smaller — «меньше». В big последняя буква удваивается, получается bigger — «больше».|I need a ___ size.|Мне нужен размер побольше.|bigger|smaller|biggest',
  'Одежда оказалась мала. Попросите размер побольше.|Does it fit?|Подходит по размеру?|2|A bigger size — «размер побольше».',
)
unit('A1', 'Город и дорога', 'map')
lesson(
  'street',
  'Как пройти?',
  'Спросим дорогу и поймём указания.',
  'Where is the station?~Где вокзал?~Station — «станция» или «вокзал».|Go straight ahead.~Идите прямо.~Straight ahead — «прямо».|Turn left here.~Здесь поверните налево.~Left — «налево».|Turn right at the bank.~У банка поверните направо.~Right — «направо».',
  'Просьбы и указания|Чтобы дать указание, начните сразу с действия. Например, Turn left. Перед запретом ставим Don’t. Don’t turn left значит «не поворачивайте налево».|___ right at the bank.|У банка поверните направо.|Turn|Turns|Turning',
  'Объясните, что здесь нужно повернуть налево.|Where do I turn?|Где мне повернуть?|2|Turn left — «поверните налево».',
)
lesson(
  'near',
  'Ориентиры',
  'Опишем дорогу к нужному месту.',
  'It’s next to the park.~Это рядом с парком.~Next to — «рядом с».|It’s opposite the hotel.~Это напротив отеля.~Opposite — «напротив».|It’s behind the bank.~Это за банком.~Behind — «позади».|Is it far from here?~Это далеко отсюда?~Far — «далеко».',
  'Предлоги и ориентиры|Next to состоит из двух слов, оба обязательны. После opposite и behind сразу называем ориентир. The перед названием знакомого места показывает, что вы оба знаете, о чём речь.|It’s next ___ the park.|Это рядом с парком.|to|in|at',
  'Аптека напротив отеля. Объясните, где она.|Where is the pharmacy?|Где аптека?|1|Opposite — на другой стороне, напротив.',
)
lesson(
  'travel',
  'На вокзале',
  'Купим билет и узнаем время отправления.',
  'A ticket to London, please.~Билет до Лондона, пожалуйста.~Ticket — «билет».|When does the train leave?~Когда отправляется поезд?~Leave — «отправляться».|Which platform?~Какая платформа?~Which — «какой из вариантов».|It leaves at ten.~Он отправляется в десять.~It здесь заменяет train.',
  'Вопросы о времени|Сначала ставим вопросительное слово when — «когда». Затем does, предмет и действие без -s. В ответе про один поезд у действия появляется окончание -s.|When ___ the train leave?|Когда отправляется поезд?|does|do|is',
  'Вы у кассы. Попросите билет до Лондона.|Where are you going?|Куда вы едете?|0|To показывает направление.',
)
lesson(
  'hotel',
  'В гостинице',
  'Заселимся и попросим ключ.',
  'I have a reservation.~У меня есть бронь.~Reservation — «бронь».|Can I have the key?~Можно ключ?~Can I have …? — способ попросить предмет.|Can you show me my room?~Покажете мне мою комнату?~Show me — «покажите мне».|I can’t open the door.~Я не могу открыть дверь.~Can’t — «не могу».',
  'Могу и не могу|После can и can’t ставим действие без to и без окончания. Для вопроса переставляем can в начало. I can open → Can I open? |I can’t ___ the door.|Я не могу открыть дверь.|open|opens|to open',
  'Сообщите о сделанной заранее брони.|How can I help you?|Чем могу помочь?|0|I have a reservation означает, что вы уже забронировали номер.',
)
unit('A1', 'Здесь и сейчас', 'clock')
lesson(
  'now',
  'Что происходит?',
  'Опишем действие в этот момент.',
  'I’m reading a book.~Я сейчас читаю книгу.~I’m — короткое I am.|She is cooking.~Она сейчас готовит.~Cook — «готовить еду».|They are playing.~Они сейчас играют.~Play — «играть».|What are you doing?~Что вы сейчас делаете?~Doing — форма от do.',
  'Действие сейчас|Когда что-то происходит прямо сейчас, используем Present Continuous. Сначала am, is или are, затем действие с окончанием -ing. Например, I am reading. Одного reading здесь мало.|She ___ cooking.|Она сейчас готовит.|is|are|am',
  'Скажите, что сейчас читаете книгу.|What are you doing?|Что вы сейчас делаете?|0|I’m reading — «я сейчас читаю».',
)
lesson(
  'weather',
  'Погода',
  'Расскажем, какая погода на улице.',
  'It’s sunny.~Солнечно.~Sunny — «солнечно».|It’s cold today.~Сегодня холодно.~Today — «сегодня».|It’s raining.~Идёт дождь.~Rain — «дождь» или «идти» о дожде.|Is it snowing?~Идёт снег?~Snow — «снег».',
  'Безличное it|По-русски достаточно сказать «холодно». В английской фразе о погоде нужно it. Если описываем признак, говорим It is cold. Если действие — It is raining.|___ is cold today.|Сегодня холодно.|It|He|They',
  'Скажите, что за окном идёт дождь.|What’s the weather like?|Какая погода?|2|It’s raining описывает дождь прямо сейчас.',
)
lesson(
  'call',
  'По телефону',
  'Уточним, можно ли говорить.',
  'Can you hear me?~Вы меня слышите?~Hear — «слышать».|I’m not working now.~Сейчас я не работаю.~Now — «сейчас».|Are you driving?~Вы сейчас за рулём?~От drive отбрасываем e перед -ing.|Please call me later.~Позвоните мне позже, пожалуйста.~Later — «позже».',
  'Вопрос о действии сейчас|В вопросе ставим am, is или are перед человеком. В отрицании после связки добавляем not. You are driving → Are you driving? → You are not driving.|___ you driving?|Вы сейчас за рулём?|Are|Do|Is',
  'Вы заняты. Попросите перезвонить позже.|Can we talk now?|Можем сейчас поговорить?|3|Call me later — «позвоните мне позже».',
)
lesson(
  'health',
  'Самочувствие',
  'Объясним, что нам нужно.',
  'I have a headache.~У меня болит голова.~Headache — «головная боль».|I feel better now.~Мне сейчас лучше.~Feel — «чувствовать себя».|I need to sit down.~Мне нужно сесть.~Sit down — «садиться».|Can you call a doctor?~Можете вызвать врача?~Call — «вызвать» или «позвонить».',
  'Need и действие|Перед названием вещи говорим need. Например, I need water. Если нужно что-то сделать, перед действием добавляем to. I need to sit down.|I need ___ sit down.|Мне нужно сесть.|to|at|a',
  'Вас спрашивают о самочувствии. Скажите, что вам стало лучше.|How do you feel?|Как вы себя чувствуете?|1|Better — «лучше».',
)
unit('A1', 'Вчера и выходные', 'calendar-days')
lesson(
  'was',
  'Где вы были?',
  'Расскажем, где были вчера.',
  'I was at home.~Я был дома.~Was — «был» или «была».|We were at the park.~Мы были в парке.~Were — «были».|She wasn’t at work.~Её не было на работе.~Wasn’t — was not.|Were you busy?~Вы были заняты?~Busy — «занят».',
  'Was и were|В прошедшем времени am и is меняются на was, а are — на were. Для отрицания добавляем not. Чтобы спросить, переносим was или were в начало.|We ___ at the park.|Мы были в парке.|were|was|are',
  'Скажите, что вчера были дома.|Where were you yesterday?|Где вы были вчера?|0|Yesterday указывает на прошлое.',
)
lesson(
  'weekend',
  'Вчерашний день',
  'Расскажем, как провели день.',
  'I worked yesterday.~Вчера я работал.~Yesterday — «вчера».|We watched a film.~Мы посмотрели фильм.~Watch — «смотреть».|She visited a friend.~Она навестила друга.~Visit — «навещать».|They played tennis.~Они играли в теннис.~Play tennis — «играть в теннис».',
  'Прошедшее время и -ed|В Past Simple к правильному глаголу добавляем -ed. Форма для всех лиц одна. Послушайте, как по-разному звучит окончание в worked, played и visited.|We ___ a film.|Мы посмотрели фильм.|watched|watch|watching',
  'Расскажите о фильме, который посмотрели вместе.|What did you do yesterday?|Что вы делали вчера?|1|Watched — завершённое действие в прошлом.',
)
lesson(
  'went',
  'Поездка за город',
  'Поговорим о том, что увидели и купили.',
  'I went to the lake.~Я ездил на озеро.~Went — прошедшая форма go.|We saw a boat.~Мы увидели лодку.~Saw — прошедшая форма see.|I bought some fruit.~Я купил фрукты.~Bought — прошедшая форма buy.|We had a picnic.~Мы устроили пикник.~Had — прошедшая форма have.',
  'Неправильные глаголы|У некоторых глаголов особая прошедшая форма. Её запоминаем в паре с основной. Go — went, see — saw, buy — bought, have — had. Окончание -ed им не нужно.|I ___ to the lake.|Я ездил на озеро.|went|go|goes',
  'Ответьте, что ездили на озеро.|Where did you go?|Куда вы ездили?|0|I went — «я ездил» или «я ходил».',
)
lesson(
  'did',
  'Как прошли выходные?',
  'Спросим о прошлом и ответим.',
  'Did you go out?~Вы куда-нибудь ходили?~Go out — «выходить из дома».|I didn’t go out.~Я никуда не ходил.~Didn’t — сокращение did not.|What did you see?~Что вы увидели?~See сохраняет основную форму.|Yes, I did.~Да, ходил.~Короткий ответ на вопрос с did.',
  'Did и didn’t|В вопросе о прошлом используем did, в отрицании — didn’t. Они уже показывают прошлое, поэтому действие возвращается к основной форме. I went → Did you go? Это правило не нужно для was и were.|Did you ___ out?|Вы куда-нибудь ходили?|go|went|going',
  'Вы провели вечер дома. Ответьте полной отрицательной фразой.|Did you go out?|Вы куда-нибудь ходили?|1|После didn’t говорим go.',
)
unit('A1', 'Планы и общение', 'calendar-check')
lesson(
  'plan',
  'Планы на завтра',
  'Расскажем о намерениях.',
  'I’m going to study.~Я собираюсь учиться.~Study — «учиться».|We’re going to travel.~Мы собираемся путешествовать.~We’re — we are.|Are you going to cook?~Собираетесь готовить?~В вопросе are встаёт впереди.|I’m going to rest tomorrow.~Завтра я собираюсь отдохнуть.~Tomorrow — «завтра».',
  'Планы с going to|Для намерения используем am, is или are, затем going to и действие. Например, I am going to study. Перед действием обязательно оставляем to.|We’re going ___ travel.|Мы собираемся путешествовать.|to|at|in',
  'Скажите, что завтра собираетесь отдохнуть.|What are your plans for tomorrow?|Какие у вас планы на завтра?|3|Rest — «отдыхать».',
)
lesson(
  'invite',
  'Приглашение',
  'Пригласим друга и договоримся о встрече.',
  'Would you like to come?~Хотите прийти?~Would you like …? звучит вежливо.|I’d love to!~С удовольствием!~Так с радостью принимают приглашение.|Let’s meet at five.~Давай встретимся в пять.~Meet — «встречаться».|Sorry, I’m busy.~Извини, я занят.~Так можно мягко отказаться.',
  'Предлагаем вместе|Let’s означает «давай» или «давайте». После него сразу ставим действие без to. В приглашении Would you like to come? слово to, наоборот, нужно.|Let’s ___ at five.|Давай встретимся в пять.|meet|to meet|meeting',
  'Примите приглашение с радостью.|Would you like to come?|Хотите прийти?|1|I’d love to — готовая фраза согласия.',
)
lesson(
  'promise',
  'Предложить помощь',
  'Предложим помочь и пообещаем позвонить.',
  'I’ll help you.~Я вам помогу.~I’ll — сокращение I will.|I’ll call you tomorrow.~Я позвоню вам завтра.~Call you — «позвоню вам».|I won’t be late.~Я не опоздаю.~Won’t — сокращение will not.|Will you be there?~Вы там будете?~There — «там».',
  'Обещания с will|Для обещания или решения, принятого сейчас, можно использовать will. После него ставим действие без to. Отрицательная форма — will not или won’t.|I will ___ you tomorrow.|Я позвоню вам завтра.|call|called|to call',
  'У друга тяжёлая сумка. Предложите помощь.|This bag is heavy.|Эта сумка тяжёлая.|0|I’ll help you — спонтанное предложение помощи.',
)
lesson(
  'connect',
  'Небольшой рассказ',
  'Свяжем несколько мыслей в рассказ.',
  'I live here and I work here.~Я здесь живу и работаю.~And добавляет мысль.|I’m tired but I’m happy.~Я устал, но я счастлив.~But противопоставляет две мысли.|I stayed home because it rained.~Я остался дома, потому что шёл дождь.~Because объясняет причину.|I’ll see you tomorrow.~Увидимся завтра.~Завершите разговор этой фразой.',
  'Связки and, but и because|And соединяет похожие мысли, but показывает контраст, because называет причину. Попробуйте сказать две фразы о себе, соединив их одним из этих слов.|I stayed home ___ it rained.|Я остался дома, потому что шёл дождь.|because|but|or',
  'Объясните другу, почему остались дома.|Why did you stay home?|Почему вы остались дома?|2|На вопрос Why («почему») можно ответить с because.',
)
// The travel track has independent ordering and reuses the same review scheduler.
unit('Trip', 'Аэропорт и дорога', 'plane')
lesson(
  'airport',
  'В аэропорту',
  'Найдём стойку и выход на посадку.',
  'Where is the check-in desk?~Где стойка регистрации?~Check-in — регистрация на рейс.|Here is my passport.~Вот мой паспорт.~Here is … — «вот …».|I have one bag.~У меня одна сумка.~One bag — одно место багажа.|Where is my gate?~Где мой выход на посадку?~Gate — выход на посадку. Номер есть на посадочном талоне.',
  null,
  'Сотрудник просит паспорт. Передайте его.|Your passport, please.|Ваш паспорт, пожалуйста.|1|Here is my passport — так говорят, когда передают документ.',
)
lesson(
  'border',
  'Паспортный контроль',
  'Скажем, зачем приехали и на сколько.',
  'I’m here on vacation.~Я здесь в отпуске.~Vacation — отпуск или каникулы.|I’m staying for a week.~Я остаюсь на неделю.~For a week — на неделю.|I’m staying at a hotel.~Я остановлюсь в отеле.~At a hotel — в отеле.|Here is my return ticket.~Вот мой обратный билет.~Return ticket — обратный билет.',
  null,
  'Вы приехали на неделю. Уточните срок.|How long are you staying?|На сколько вы приехали?|1|How long — вопрос о длительности. Указывайте фактический срок своей поездки.',
)
lesson(
  'taxi',
  'Такси и трансфер',
  'Назовём адрес и уточним цену.',
  'Please take me to this address.~Отвезите меня по этому адресу, пожалуйста.~Покажите адрес на телефоне.|How much will it cost?~Сколько будет стоить поездка?~Cost — «стоить».|Can I pay by card?~Можно оплатить картой?~By card — картой.|Please stop here.~Остановитесь здесь, пожалуйста.~Here — «здесь».',
  null,
  'Покажите водителю адрес отеля.|Where to?|Куда едем?|0|This address означает «этот адрес».',
)
lesson(
  'lost',
  'Если багаж потерялся',
  'Обратимся в службу розыска багажа.',
  'My suitcase is missing.~Мой чемодан пропал.~Suitcase — чемодан.|Here is my baggage tag.~Вот моя багажная бирка.~Tag — бирка.|It’s a black suitcase.~Это чёрный чемодан.~Black — чёрный.|Where can I get help?~Куда мне обратиться за помощью?~Help — помощь.',
  null,
  'Вас попросили описать багаж. Скажите, что чемодан чёрный.|What does it look like?|Как он выглядит?|2|Когда спрашивают о внешнем виде, назовите цвет и предмет.',
)
unit('Trip', 'Отель и отдых', 'tree-palm')
lesson(
  'checkin',
  'Заселение',
  'Заселимся и спросим про завтрак.',
  'I’d like to check in.~Я хочу заселиться.~Check in в гостинице — заселиться.|I booked a room.~Я забронировал номер.~Booked означает, что бронь уже есть.|Is breakfast included?~Завтрак включён?~Included — включено в стоимость.|What’s the Wi-Fi password?~Какой пароль от вайфая?~Password — пароль.',
  null,
  'Уточните, входит ли завтрак в стоимость.|Here is your room key.|Вот ключ от вашего номера.|2|Is breakfast included? — вопрос об оплате завтрака.',
)
lesson(
  'reception',
  'На ресепшене',
  'Попросим полотенце или помощь с номером.',
  'The air conditioner is broken.~Кондиционер сломан.~Broken — сломан.|Can I change rooms?~Можно поменять номер?~Change — поменять.|I need a towel, please.~Мне нужно полотенце, пожалуйста.~Towel — полотенце.|There is no hot water.~Нет горячей воды.~Hot water — горячая вода.',
  null,
  'Сообщите, что нет горячей воды.|What’s the problem?|В чём проблема?|3|No перед hot water означает, что горячей воды нет.',
)
lesson(
  'meal',
  'В кафе и ресторане',
  'Уточним состав блюда и попросим счёт.',
  'A table for two, please.~Столик на двоих, пожалуйста.~For two — на двоих.|Does this contain nuts?~Здесь есть орехи?~Contain — содержать.|Do you have halal food?~У вас есть халяльная еда?~Food — еда.|Can I have the bill, please?~Можно счёт, пожалуйста?~Bill — счёт в ресторане.',
  null,
  'Вы пришли вдвоём. Попросите столик.|How many people?|Сколько человек?|0|A table for two — столик на двоих.',
)
lesson(
  'beach',
  'Пляж и экскурсии',
  'Спросим, как пройти к пляжу и где встреча.',
  'How do I get to the beach?~Как пройти на пляж?~Beach — пляж.|Where do we meet?~Где мы встречаемся?~Meet — встречаться.|What time do we leave?~Во сколько мы выезжаем?~What time — во сколько.|Two tickets, please.~Два билета, пожалуйста.~Two — два.',
  null,
  'Купите два билета на экскурсию.|How many tickets would you like?|Сколько билетов вы хотите?|3|Two tickets — два билета.',
)
unit('Trip', 'В городе и на обратном пути', 'map-pin')
lesson(
  'around',
  'Дорога по городу',
  'Найдём остановку и нужный автобус.',
  'Where is the bus stop?~Где остановка автобуса?~Bus stop — остановка.|Does this bus go downtown?~Этот автобус идёт в центр?~Downtown — центр города.|Please show me on the map.~Покажите мне на карте, пожалуйста.~Map — карта.|I’m lost.~Я заблудился.~Подходит и женщине, и мужчине.',
  null,
  'Вы не поняли объяснение. Попросите показать путь на карте.|Turn left after the bridge.|После моста поверните налево.|2|Show me on the map — просьба показать место на карте.',
)
lesson(
  'market',
  'Покупки и оплата',
  'Узнаем цену, попросим чек и пакет.',
  'How much is this?~Сколько это стоит?~Можно показать на товар.|I’ll pay in cash.~Я заплачу наличными.~In cash — наличными.|Can I have a receipt?~Можно чек?~Receipt — чек после оплаты. Буква p не читается.|I don’t need a bag.~Пакет не нужен.~Bag — пакет или сумка.',
  null,
  'Скажите, что хотите заплатить наличными.|Cash or card?|Наличными или картой?|1|In cash — наличными, by card — картой.',
)
lesson(
  'urgent',
  'Нужна помощь',
  'Сможем попросить о срочной помощи.',
  'I need help.~Мне нужна помощь.~Короткая просьба о помощи.|Please call an ambulance.~Вызовите скорую, пожалуйста.~Ambulance — скорая помощь.|I lost my passport.~Я потерял паспорт.~Lost — потерял или потеряла.|Where is the nearest pharmacy?~Где ближайшая аптека?~Nearest — ближайший.',
  null,
  'Уточните, где ближайшая аптека.|Can I help you?|Могу вам помочь?|3|Pharmacy — аптека.',
)
lesson(
  'home',
  'Обратный рейс',
  'Выедем из отеля и уточним статус рейса.',
  'I’d like to check out.~Я хочу выехать из отеля.~Check out — оформить выезд.|Can I leave my bags here?~Можно оставить здесь багаж?~Leave здесь значит «оставить».|Is my flight delayed?~Мой рейс задержан?~Flight — рейс, delayed — задержан.|Where is passport control?~Где паспортный контроль?~Passport control — паспортный контроль.',
  null,
  'Вы освобождаете номер и хотите оформить выезд.|How can I help you today?|Чем я могу вам помочь?|0|Check out — выезд, check in — заселение.',
)
// Content is ordered by stable lesson anchors, never by a saved numeric position.
function practice(lines) {
  const [en, ru, contrast] = lines[0].split('|')
  const [phrase, translation, ...wrong] = lines[1].split('|')
  const [text, question, answer, ...others] = lines[2].split('|')
  const key = phrase.match(/\[([^\]]+)\]/)[1]
  return {
    model: { en, ru, contrast },
    transfer: {
      gap: phrase.replace('[' + key + ']', '___'),
      full: phrase.replace(/[\[\]]/g, ''),
      translation,
      answer: key,
      wrong,
    },
    story: { text, question, answer, wrong: others },
  }
}
const blocks = (text) =>
  text.trim()
    ? text
        .trim()
        .split(/\n\s*\n/)
        .map((b) => b.split('\n'))
    : []
for (const [id, ...lines] of blocks(practiceText)) {
  Object.assign(
    lessons.find((l) => l.id === id),
    practice(lines),
  )
}
for (const [after, title, icon, data] of additions) {
  const anchor = units.find((u) => u.items.some((l) => l.id === after))
  unit(anchor.level, title, icon)
  for (const [header, words, scene, ...lines] of blocks(data)) {
    const [id, name, topic, explain] = header.split('|')
    const extra = practice(lines)
    const t = extra.transfer
    const reply = Number(scene.split('|')[3])
    const why = words.split('|')[reply].split('~')[2]
    lesson(
      id,
      name,
      topic + '.',
      words,
      [topic, explain, t.gap, t.translation, t.answer, ...t.wrong].join('|'),
      scene + '|' + why,
    )
    const current = lessons.at(-1)
    Object.assign(current, extra)
    current.sample = current.terms[0]
  }
  const created = units.pop()
  units.splice(units.indexOf(anchor) + 1, 0, created)
}
lessons.length = 0
units.forEach((u, index) => {
  u.id = u.items[0].id
  for (const l of u.items) {
    l.unit = index
    lessons.push(l)
  }
})
export const byId = Object.fromEntries(lessons.map((l) => [l.id, l]))
// Each stage has three items. Two correct answers allow the next stage.
export const placement = [
  [
    'A1',
    [
      ['Как поприветствовать друга?', 'Привет!', 'Hi!', 'Bye!', 'Thanks!'],
      ['Выберите пропущенное слово', 'I ___ from Moscow.', 'am', 'is', 'are'],
      [
        'Что спросил собеседник?',
        'Where is my bag?',
        'Где моя сумка?',
        'Это моя сумка?',
        'Сколько стоит сумка?',
      ],
    ],
  ],
  [
    'A2',
    [
      [
        'Что она делала вчера?',
        'She went to the market yesterday.',
        'Ходила на рынок',
        'Готовила обед',
        'Пойдёт на рынок',
      ],
      ['Выберите пропущенное слово', '___ your brother work here?', 'Does', 'Is', 'Do'],
      [
        'Как сказать по-английски?',
        'Мы сейчас ждём поезд.',
        'We are waiting for the train.',
        'We waited for the train.',
        'We wait the train now.',
      ],
    ],
  ],
  [
    'B1',
    [
      ['Выберите подходящую форму', 'I have lived here ___ 2020.', 'since', 'for', 'during'],
      [
        'Что произошло сначала?',
        'When I arrived, the film had already started.',
        'Начался фильм',
        'Я пришёл',
        'Фильм закончился',
      ],
      [
        'Закончите условную фразу',
        'If it rains tomorrow, we ___ at home.',
        'will stay',
        'stayed',
        'would have stayed',
      ],
    ],
  ],
  [
    'B2',
    [
      ['Выберите подходящую форму', 'I wish I ___ more time to read these days.', 'had', 'have', 'will have'],
      [
        'Что имеет в виду автор?',
        'The plan is far from perfect, but it’s worth a try.',
        'Есть недостатки, но попробовать стоит',
        'План безупречен',
        'Пробовать бессмысленно',
      ],
      [
        'Закончите предложение',
        'Had I known about the delay, I ___ later.',
        'would have left',
        'will leave',
        'would leave',
      ],
    ],
  ],
]
