/* ushi - UI translation layer.
 *
 * Self-contained: app.js renders English; this file translates the rendered DOM (text nodes and
 * a few attributes) from exact English strings, and keeps translating whatever app.js renders
 * later (MutationObserver). User data (transcript, chat, notes, file / project / window names,
 * logs, the Beautified document) is never touched: see DATA below.
 *
 * Adding a language: add I18N.<code> = { strings: { "English": "…" }, patterns: [[/^…$/, "…$1" | fn]] }
 * and a button in the toggle. Keys are matched after trimming and collapsing whitespace.
 */
(function () {
  'use strict';

  // ── Russian helpers ──────────────────────────────────────────────────────
  // Russian plural form for an integer: 1 строка, 2 строки, 5 строк.
  const pl = (n, one, few, many) => {
    const a = Math.abs(parseInt(n, 10)) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b > 1 && b < 5) return few;
    return many;
  };
  const cnt = (n, one, few, many) => `${n} ${pl(n, one, few, many)}`;
  // Units inside numbers we pass through: "1.5 s" → "1.5 с", "1.2 GB" → "1.2 ГБ".
  const units = s => String(s)
    .replace(/(\d) s\b/g, '$1 с').replace(/\bGB\b/g, 'ГБ').replace(/\bMB\b/g, 'МБ').replace(/\bKB\b/g, 'КБ');
  const dur = s => String(s).replace(/^(\d+)m (\d+)s$/, '$1 мин $2 с').replace(/^(\d+)s$/, '$1 с');

  const I18N = {
    ru: {
      strings: {
        // ── Top bar, tabs, static page ──
        'History': 'История',
        'into…': 'с…',
        'it reads the Beautified document when there is one, else the transcript': 'читает оформленный документ, если он есть, иначе транскрипт',
        'Its samples move to the chosen person.': 'Образцы переходят к выбранному человеку.',
        'OpenAI-compatible endpoint. Local servers: /v1 is added when there is no path.': 'OpenAI-совместимый адрес. Для локальных серверов /v1 добавляется сам, если путь не указан.',
        'Project': 'Проект',
        'Session': 'Сессия',
        'Capture': 'Захват',
        'Manage…': 'Управление…',
        'rename, delete': 'переименовать, удалить',
        'Manage projects: rename, delete, open': 'Управление проектами: переименовать, удалить, открыть',
        'Full screen': 'Весь экран',
        'Area': 'Область',
        'Window': 'Окно',
        'Toggle theme': 'Сменить тему',
        'Settings: AI, screen descriptions, this transcript, recognizer': 'Настройки: ИИ, описания экрана, этот транскрипт, распознаватель',
        'Settings': 'Настройки',
        'Transcript': 'Транскрипт',
        'Beautified': 'Документ',
        '↓ Jump to live': '↓ К текущему моменту',
        'Beautified transcript': 'Оформленный транскрипт',
        'Screenshots': 'Скриншоты',
        'Frames': 'Кадры',
        'Ask': 'Спросить',
        'Notes': 'Заметки',
        'Snap': 'Снимок',
        'Start a new conversation': 'Начать новый разговор',
        'New chat': 'Новый чат',
        'Ask about the transcript…': 'Спросите о транскрипте…',
        'Send (↵)': 'Отправить (↵)',
        'Recording keeps running while you chat.': 'Запись продолжается, пока вы общаетесь.',
        'Ask anything about this transcript.': 'Спросите что угодно об этом транскрипте.',
        'and': 'и',
        "request in this project: who's who, the client, what was wrong last time.": 'в этом проекте: кто есть кто, клиент, что было не так в прошлый раз.',
        'Select text in the transcript': 'Выделите текст в транскрипте,',
        'to add a correction or say who said it. Corrections also guide live recognition.': 'чтобы добавить исправление или указать, кто это сказал. Исправления также подсказывают распознаванию во время записи.',
        'External transcript': 'Внешний транскрипт',
        'Upload external transcript': 'Загрузить внешний транскрипт',
        'Upload…': 'Загрузить…',
        // Notes placeholder: the "## Corrections" / "## Who said it" headings are parsed by the server, keep them.
        'e.g.\nWe are the ... team. Client: ... \nSpeaker at 11:06 is .....\nDon\'t call the system “XXXXX” - it\'s XXXXXY.\n\n## Corrections (speech-to-text: heard → meant)\n- "hybrids" → "Hybris"\n\n## Who said it (quote <-- who said it)\n- "Let\'s come back to pricing later" <-- Jane Doe':
          'например:\nМы - команда ... Клиент: ...\nСпикер в 11:06 - это .....\nНе называть систему «XXXXX» - правильно XXXXXY.\n\n## Corrections (распознано → должно быть)\n- "гибриды" → "Hybris"\n\n## Who said it (цитата <-- кто сказал)\n- "Вернёмся к ценам позже" <-- Иван Петров',
        'Connecting…': 'Подключение…',
        'Connected': 'Подключено',
        'Disconnected from server - retrying…': 'Нет связи с сервером - переподключение…',
        'screenshot': 'скриншот',
        'selected text': 'выделенный текст',
        'full screen': 'весь экран',
        'Recognizer console': 'Консоль распознавателя',
        'Close': 'Закрыть',
        'Click to close': 'Нажмите, чтобы закрыть',

        // ── Projects & sessions ──
        'Projects': 'Проекты',
        // project folders, transcripts, knowledge
        'Summary': 'Сводка',
        'Generate only summary': 'Только сводка',
        'A short summary of the session, without the full document · Summary tab': 'Краткая сводка сессии без полного документа · вкладка «Сводка»',
        'Who said what, when and in what context · Facts tab, and the project\'s knowledge': 'Кто что сказал, когда и в каком контексте · вкладка «Факты» и знания проекта',
        'Beautify (this transcript), Facts and Summary (its project)': 'Beautify (этот транскрипт), факты и сводка (его проект)',
        'Search facts': 'Поиск по фактам',
        'Regenerate': 'Сгенерировать заново',
        'Edit the Markdown': 'Изменить Markdown',
        'Show the file in its folder': 'Показать файл в папке',
        'Delete it': 'Удалить',
        'out of date': 'устарело',
        'edited by hand': 'изменено вручную',
        'New speech or a new Beautified version since it was made': 'С тех пор появилась новая речь или новая версия документа',
        'in the project knowledge:': 'в знаниях проекта:',
        'The other transcripts\' Beautify reads it': 'Его читает Beautify других транскриптов проекта',
        'Context': 'Контекст',
        'show all': 'показать все',
        'Summarizing…': 'Пишу сводку…',
        'Extracting facts…': 'Извлекаю факты…',
        'Summary ready': 'Сводка готова',
        'Facts ready': 'Факты готовы',
        'Edit the summary': 'Изменить сводку',
        'Edit the facts': 'Изменить факты',
        'Delete the summary?': 'Удалить сводку?',
        'Delete the facts?': 'Удалить факты?',
        'Its facts also leave the project knowledge.': 'Его факты уйдут и из знаний проекта.',
        'You can generate it again.': 'Её можно сгенерировать заново.',
        'Import transcripts…': 'Импорт транскриптов…',
        'Beautify each one (final version)': 'Оформить каждый (финальная версия)',
        'Extract facts (into the project knowledge)': 'Извлечь факты (в знания проекта)',
        'Import': 'Импорт',
        'Prompts…': 'Промпты…',
        'Prompts': 'Промпты',
        'Source / transcript': 'Источник / транскрипт',
        'Waiting for facts': 'Ждёт извлечения фактов',
        'Facts extracted': 'Факты извлечены',
        'Waiting for Extract facts (one at a time)': 'Ждёт извлечения фактов (по одному)',
        'Its own version of this prompt is used.': 'Используется своя версия этого промпта.',
        'The built-in prompt is used.': 'Используется встроенный промпт.',
        'Transcripts': 'Транскрипты',
        'Manage transcripts: rename, delete, open': 'Управление транскриптами: переименовать, удалить, открыть',
        'Manage projects…': 'Управление проектами…',
        'knowledge, facts': 'знания, факты',
        'New transcript…': 'Новый транскрипт…',
        'New transcript': 'Новый транскрипт',
        'Create transcript': 'Создать транскрипт',
        'No transcripts in this project yet': 'В этом проекте пока нет транскриптов',
        'Send to project knowledge': 'Отправить в знания проекта',
        'Sent with every': 'Отправляется с каждым запросом',
        'request for this transcript: who\'s who, the client, what was wrong last time.': 'для этого транскрипта: кто есть кто, клиент, что было не так в прошлый раз.',
        'Also': 'Ещё',
        'a folder per client: its transcripts and what is known across them': 'папка на клиента: его транскрипты и всё, что о нём известно',
        'Main window': 'Главное окно',
        'Remove from list': 'Убрать из списка',
        'Back to the main window': 'Назад в главное окно',
        'Loading…': 'Загрузка…',
        'Loading transcripts…': 'Загрузка транскриптов…',
        'Rename': 'Переименовать',
        'Edit': 'Изменить',
        'Open in the main window': 'Открыть в главном окне',
        'Manage its transcripts': 'Его транскрипты',
        'Batch into it': 'Пакетная обработка в него',
        'Ask the project': 'Спросить проект',
        '- coming soon: a chat about everything in this project, built on the knowledge below.': '— скоро: чат обо всём в этом проекте на основе знаний ниже.',
        'Knowledge': 'Знания',
        'Every Beautify in this project reads all of these files: names, terms, what was said before.': 'Каждый Beautify в этом проекте читает все эти файлы: имена, термины, что говорилось раньше.',
        'Open folder': 'Открыть папку',
        '+ New file': '+ Новый файл',
        'Extraction prompt…': 'Промпт извлечения…',
        'Extract facts': 'Извлечь факты',
        'Re-extract': 'Извлечь заново',
        'Every transcript is extracted already. Re-extract one to do it again.': 'Все транскрипты уже извлечены. Чтобы повторить, извлеките один заново.',
        'Give the file a name': 'Укажите имя файла',
        'Project notes': 'Заметки проекта',
        'Facts': 'Факты',
        'File': 'Файл',
        'edited': 'изменён',
        'New': 'Новый',
        'Changed': 'Изменился',
        'Extracted': 'Извлечено',
        'Edited': 'Изменён вручную',
        'Empty': 'Пустой',
        'Extracting facts': 'Извлекаю факты',
        'Stop after this one': 'Остановить после текущего',
        'Done': 'Готово',
        'Stopped': 'Остановлено',
        'Nothing new to extract': 'Нечего извлекать',
        'New knowledge file': 'Новый файл знаний',
        'File name': 'Имя файла',
        'Extraction prompt': 'Промпт извлечения',
        'Reset to default': 'Сбросить к стандартному',
        'This project has its own version.': 'У этого проекта своя версия.',
        'The default prompt.': 'Стандартный промпт.',
        'Folder': 'Папка',
        'Choose the project\'s folder': 'Выберите папку проекта',
        'All projects': 'Все проекты',
        'Video / transcript': 'Видео / транскрипт',
        'Transcript name': 'Имя транскрипта',
        'New project…': 'Новый проект…',
        'Choose…': 'Выберите…',
        'Recording continues in the background.': 'Запись продолжается в фоне.',
        'New project': 'Новый проект',
        'Each project keeps its own transcripts, screenshots and documents in': 'Каждый проект хранит свои транскрипты, скриншоты и документы в',
        'Name': 'Название',
        'e.g. acme-discovery': 'например, acme-discovery',
        'Cancel': 'Отмена',
        'Create project': 'Создать проект',
        'Sessions': 'Сессии',
        'No recordings yet': 'Записей пока нет',
        'Starting…': 'Запуск…',
        'No sessions': 'Нет сессий',
        'New session': 'Новая сессия',
        'Next recording starts a new session': 'Следующая запись начнёт новую сессию',
        'FINAL': 'ФИНАЛ',
        'Recording now': 'Идёт запись',
        'speakers': 'спикеры',
        'Live': 'Запись',

        // ── Recorder control strip ──
        'Transcribe file': 'Распознать файл',
        'Start recording': 'Начать запись',
        'times are positions in the file': 'время - позиция в файле',
        'Appends to': 'Дописывается в',
        'new session instead': 'лучше новая сессия',
        'Starts a new session': 'Начнётся новая сессия',
        'use headphones': 'используйте наушники',
        'Engine': 'Движок',
        'Speech recognition model': 'Модель распознавания речи',
        'Language': 'Язык',
        'Auto': 'Авто',
        'Speakers': 'Спикеры',
        'Detect': 'Определить',
        'Off': 'Выкл',
        'Auto-stop': 'Автостоп',
        'min': 'мин',
        's': 'с',
        'Save audio': 'Сохранять аудио',
        'Auto frames': 'Автокадры',
        'Recognizer error': 'Ошибка распознавателя',
        'Show console': 'Показать консоль',
        'Dismiss': 'Скрыть',
        'Starting recording…': 'Запуск записи…',
        'Preparing the recognizer': 'Подготовка распознавателя',
        'Launching…': 'Запуск…',
        'the first start can take a minute': 'первый запуск может занять минуту',
        'Stopping…': 'Остановка…',
        'Finishing the last phrase': 'Дописываю последнюю фразу',
        'Finalizing session': 'Завершение сессии',
        'Stop now': 'Остановить сразу',
        'Thinking': 'Размышление',
        'Let the model think before answering': 'Модель размышляет перед ответом',
        "Thinking models (Qwen3 and others) on llama.cpp, vLLM or SGLang. Off is much faster, and a long transcript can't run out of context while the model thinks.": 'Модели с размышлением (Qwen3 и другие) на llama.cpp, vLLM или SGLang. Без размышления намного быстрее, и длинной расшифровке не грозит нехватка контекста, пока модель думает.',
        'Stopping now': 'Останавливаю сразу',
        'Transcribing the remaining speech': 'Распознаю оставшуюся речь',
        'then speakers are assigned': 'затем будут определены спикеры',
        'Stop (same as Ctrl+C)': 'Остановить (как Ctrl+C)',
        'Stop': 'Стоп',
        'Stop recording': 'Остановить запись',
        'Resume': 'Продолжить',
        'Pause': 'Пауза',
        'PAUSED': 'ПАУЗА',
        'REC': 'ЗАПИСЬ',
        'Speech recognition engine': 'Движок распознавания речи',
        'SPEAKERS': 'СПИКЕРЫ',
        'Recording in': 'Запись идёт в',
        'Stop auto frames': 'Остановить автокадры',
        'Take a screenshot of the capture area': 'Сделать скриншот области захвата',
        'How long a silence ends a phrase. Shorter: text appears sooner, in smaller pieces. Longer: fewer, longer chunks. Can be changed while recording.':
          'Сколько должна длиться тишина, чтобы фраза закончилась. Короче - текст появляется быстрее, мелкими кусками. Длиннее - кусков меньше, но они длиннее. Можно менять во время записи.',
        'Phrase gap': 'Пауза фразы',
        'Stopping': 'Остановка',
        'Pick the app whose audio to transcribe': 'Выберите приложение, звук которого нужно распознавать',
        'Choose an audio file first': 'Сначала выберите аудиофайл',

        // Audio source
        'Microphone': 'Микрофон',
        'App + mic': 'Приложение + микрофон',
        'App only': 'Только приложение',
        'Audio file': 'Аудиофайл',
        'Video file (real-time player)': 'Видеофайл (плеер, реальное время)',
        'Video file (background)': 'Видеофайл (в фоне)',
        'Transcribe video': 'Распознать видео',
        'Play & transcribe': 'Смотреть и распознавать',
        'Choose a video file first': 'Сначала выберите видеофайл',
        'Set start': 'Начало',
        'Set end': 'Конец',
        'Whole file': 'Весь файл',
        'end': 'конец',
        'Click to move the player here': 'Щёлкните, чтобы перемотать к этому моменту',
        'continue from there': 'продолжить с этого места',
        'Plays from the start mark in real time; Ctrl+Shift+S takes the video frame, not a screenshot':
          'Воспроизводится с отметки начала в реальном времени; Ctrl+Shift+S берёт кадр из видео, а не скриншот',
        'Faster than real time in the background; auto frames come straight from the video':
          'Быстрее реального времени, в фоне; автокадры берутся прямо из видео',
        'Faster than real time': 'Быстрее реального времени',
        'Read faster than real time, not played · the picture shows where the recognizer is':
          'Читается быстрее реального времени, без воспроизведения · кадр показывает, где сейчас распознавание',
        'Use seconds, M:SS or H:MM:SS': 'Укажите секунды, М:СС или Ч:ММ:СС',
        'The end must be after the start': 'Конец должен быть после начала',
        'Save the video frame on screen (full resolution)': 'Сохранить кадр видео с экрана (в полном разрешении)',
        'Loading apps…': 'Загрузка приложений…',
        'App audio is unavailable': 'Звук приложений недоступен',
        'The app whose audio to transcribe': 'Приложение, звук которого нужно распознавать',
        'No apps with audio': 'Нет приложений со звуком',
        'All system audio': 'Весь системный звук',
        '⚠ All apps are recorded': '⚠ Пишутся все приложения',
        "This Windows can't record a single app (it needs Windows 10 2004+ with process loopback, or Windows 11): all system audio is recorded - mute other sounds":
          'Эта версия Windows не умеет записывать одно приложение (нужна Windows 10 2004+ с process loopback или Windows 11): записывается весь системный звук - выключите лишние звуки',
        'Refresh the list of apps': 'Обновить список приложений',
        'Upload another file…': 'Загрузить другой файл…',
        'Choose a file…': 'Выбрать файл…',
        'Source': 'Источник',
        'What to transcribe': 'Что распознавать',
        'FILE': 'ФАЙЛ',
        'App audio → Them, microphone → Me': 'Звук приложения → Собеседник, микрофон → Я',
        'App audio only': 'Только звук приложения',

        // Pipeline status
        'Paused': 'Пауза',
        'microphone muted': 'микрофон выключен',
        'audio muted': 'звук выключен',
        'session continues': 'сессия продолжается',
        'recording': 'запись',
        'in the file': 'в файле',
        'End this phrase now and send it to the recognizer, without waiting for the pause': 'Закончить фразу сейчас и отправить на распознавание, не дожидаясь паузы',
        'Cut': 'Отрезать',
        'Reading the file': 'Читаю файл',
        'Listening': 'Слушаю',
        'waiting for speech': 'жду речь',
        'Up to date': 'Всё распознано',
        'all speech transcribed': 'вся речь расшифрована',
        'Whisper is working through this chunk; text appears as it is recognized.': 'Whisper обрабатывает этот фрагмент; текст появляется по мере распознавания.',
        'Queued': 'В очереди',
        'next': 'следующий',
        'Finishing…': 'Завершение…',
        'transcribing the remaining speech': 'распознаю оставшуюся речь',
        'loading models': 'загрузка моделей',
        'microphone is muted': 'микрофон выключен',
        'press Resume to continue': 'нажмите «Продолжить», чтобы возобновить',
        'Speaking': 'Идёт речь',
        'Listening…': 'Слушаю…',
        'now': 'сейчас',

        // ── Transcript ──
        'Hide this line: it stays here, faded, but Beautify leaves it out': 'Скрыть строку: она останется здесь бледной, но в оформление не попадёт',
        'Show this line again': 'Снова показывать строку',
        'Hide this screenshot: Beautify leaves it out': 'Скрыть скриншот: в оформление он не попадёт',
        'Show this screenshot again': 'Снова показывать скриншот',
        'Hide this frame: Beautify leaves it out': 'Скрыть кадр: в оформление он не попадёт',
        'Show this frame again': 'Снова показывать кадр',
        'Hid this line (no similar ones)': 'Строка скрыта (похожих нет)',
        'Already hidden': 'Уже скрыто',
        'Undo': 'Отменить',
        'Looking for similar pictures…': 'Ищу похожие изображения…',
        'Screenshot': 'Скриншот',
        'Selected text': 'Выделенный текст',
        'Me': 'Я',
        'Them': 'Собеседник',
        'Create a project to begin': 'Создайте проект, чтобы начать',
        'Projects keep transcripts, screenshots and documents together.': 'Проект хранит транскрипты, скриншоты и документы вместе.',
        'Ready when you are': 'Всё готово',
        'Choose what screenshots should capture (top right), then press': 'Выберите, что снимать на скриншотах (справа вверху), затем нажмите',
        '. Speech appears here as it is recognized; press': '. Речь появляется здесь по мере распознавания; нажмите',
        'or': 'или',
        'to capture the screen.': ', чтобы снять экран.',

        // ── Screenshots ──
        'Captured': 'Снято',
        'Delete screenshot': 'Удалить скриншот',
        'No screenshots yet': 'Скриншотов пока нет',
        'Press': 'Нажмите',
        "while recording. Each screenshot is OCR'd and used by Beautify to fix names and identify speakers.": 'во время записи. Текст каждого скриншота распознаётся (OCR) и используется при оформлении, чтобы исправить имена и определить спикеров.',
        'Delete this screenshot?': 'Удалить этот скриншот?',
        'Delete': 'Удалить',
        'Screenshot deleted': 'Скриншот удалён',
        'kept in screenshots/.trash': 'сохранён в screenshots/.trash',
        'Find in transcript': 'Найти в транскрипте',
        'Describe': 'Описать',
        'Describing…': 'Описываю…',
        'Described': 'Описан',
        'described': 'описан',
        'Described · click to describe again': 'Описан · нажмите, чтобы описать заново',
        'Described · Beautify will use it instead of the OCR text': 'Описано · при оформлении будет использовано вместо текста OCR',
        'Described by the vision model: Beautify uses it instead of the OCR text': 'Описан визуальной моделью: при оформлении используется вместо текста OCR',
        'The text on it is recognized (OCR)': 'Текст на нём распознан (OCR)',
        'Screen descriptions': 'Описания экрана',
        'Vision model': 'Визуальная модель',
        'The Describe button next to each screenshot and auto frame sends the image to this model. The same key is used if you pick this provider for Beautify.': 'Кнопка «Описать» у каждого скриншота и автокадра отправляет картинку этой модели. Если выбрать этого провайдера для оформления, будет использован тот же ключ.',
        'Screen notes failed: using the screenshots\' OCR text (see Log)': 'Заметки об экране не получились: используется OCR скриншотов (см. лог)',
        'Loading OCR text…': 'Загрузка текста OCR…',
        'Click again to delete': 'Нажмите ещё раз для удаления',
        '(no text recognized)': '(текст не распознан)',
        'OCR is not ready yet.': 'OCR ещё не готов.',
        'OCR is not available.': 'OCR недоступен.',

        // ── Auto frames ──
        'frames →': 'кадров →',
        'scenes': 'сцен',
        'smart filter loading': 'загружается умный фильтр',
        'idle': 'ожидание',
        'video': 'видео',
        'moving': 'движение',
        'still': 'статично',
        'settling': 'стабилизация',
        'Watching the screen…': 'Слежу за экраном…',
        'Auto frames are off': 'Автокадры выключены',
        'Start auto frames': 'Включить автокадры',
        'Visible frames go to Beautify as screenshots, at their place in the transcript': 'Видимые кадры попадают в оформление как скриншоты, на своё место в транскрипте',
        'Best': 'Лучшие',
        'Keep the N frames with the most said about them (pointing phrases, time on screen) and hide the rest. The eye brings any frame back.':
          'Оставить N кадров, о которых говорили больше всего (указательные фразы, время на экране), остальные скрыть. Кнопка с глазом вернёт любой кадр.',
        'Pick': 'Отобрать',
        'Changed while on screen; the card shows the last state': 'Менялся, пока был на экране; карточка показывает последнее состояние',
        'updated': 'обновлён',
        'scroll': 'прокрутка',
        'Open': 'Открыть',
        'No auto frames': 'Автокадров нет',
        'Turn on': 'Включите',
        'before or during a recording. The screen is captured every second; only frames that show something new and stay still are kept, talking heads and transitions are skipped.':
          'до или во время записи. Экран снимается каждую секунду; сохраняются только кадры с новым содержимым, которые какое-то время не меняются, а говорящие головы и переходы пропускаются.',
        'first and last state': 'первое и последнее состояние',

        // ── Beautify ──
        'update': 'обновление',
        'full rebuild': 'полная пересборка',
        'final': 'финальная',
        'Final': 'Финальная',
        'Final version ready': 'Финальная версия готова',
        'Beautification finished': 'Оформление готово',
        'AI is not set up': 'ИИ не настроен',
        'Beautify': 'Оформить',
        'More options': 'Ещё варианты',
        'Update with new material': 'Дополнить новым материалом',
        'fastest': 'быстрее всего',
        'Full rebuild': 'Полная пересборка',
        'Regenerates the whole document from the transcript': 'Заново создаёт весь документ из транскрипта',
        'Final version': 'Финальная версия',
        'Final version with every speaker identified; also saved to docs/': 'Финальная версия со всеми определёнными спикерами; также сохраняется в docs/',
        'Available after the recording stops (the app then offers to build it, unless that is switched off in Settings)': 'Доступно после остановки записи (приложение затем предложит собрать её, если это не выключено в настройках)',
        'Change the provider (Claude Code, Gemini, OpenAI, …), API key, model': 'Сменить провайдера (Claude Code, Gemini, OpenAI, …), API-ключ, модель',
        'Layout': 'Как оформлять',
        'Model writes the whole document': 'Модель пишет весь документ',
        'Header, styles and footer too · for strong models': 'Вместе с шапкой, стилями и футером · для сильных моделей',
        'App builds the frame': 'Каркас собирает приложение',
        'The model writes only the conversation · for small local models': 'Модель пишет только разговор · для маленьких локальных моделей',
        'Recording finished': 'Запись завершена',
        'transcript saved': 'транскрипт сохранён',
        'Build the final beautified version of': 'Собрать финальную оформленную версию сессии',
        'now? Hidden lines, screenshots and frames are left out. You can always start it later with': 'сейчас? Скрытые строки, скриншоты и кадры не войдут. Запустить можно и позже кнопкой',
        'Not now': 'Не сейчас',
        'Build final version': 'Собрать финальную версию',
        'No beautified version yet': 'Оформленной версии пока нет',
        'Beautify turns the raw transcript and screenshots into a full annotated document: every utterance kept, real speakers identified, callouts compared with what you already know.':
          '«Оформить» превращает сырой транскрипт и скриншоты в полный документ с аннотациями: каждая реплика сохранена, настоящие спикеры определены, выноски сопоставлены с тем, что вы уже знаете.',
        'Beautify now': 'Оформить сейчас',
        'turns': 'реплик',
        'callouts': 'выносок',
        'screenshots': 'скриншотов',
        'covers': 'охватывает',
        'Copy saved in the transcript\'s docs/ folder': 'Копия, сохранённая в папке docs/ транскрипта',
        'docs/ copy': 'копия в docs/',
        'Log': 'Лог',
        'Prompt': 'Промпт',
        '⚠ incomplete': '⚠ неполная',

        // ── Chat ──
        'Something went wrong': 'Что-то пошло не так',
        'Summarize the discussion so far': 'Кратко перескажи обсуждение',
        'List decisions and action items': 'Перечисли решения и задачи',
        'Who is speaking, and what are their roles?': 'Кто говорит и какие у них роли?',
        'What open questions should I follow up on?': 'Какие открытые вопросы стоит уточнить?',
        'Ask about this session': 'Спросите об этой сессии',
        'Answers come from the live transcript.': 'Ответы основаны на текущем транскрипте.',
        'Answers come from the live transcript and its screenshots.': 'Ответы основаны на текущем транскрипте и его скриншотах.',
        'Answers come from the saved transcript.': 'Ответы основаны на сохранённом транскрипте.',
        'Answers come from the saved transcript and its screenshots.': 'Ответы основаны на сохранённом транскрипте и его скриншотах.',
        'Try': 'Попробуйте',
        'Set up': 'Настроить',

        // ── Capture area ──
        'Screenshot area': 'Область скриншота',
        'What': 'Область, которую снимают',
        'and Snap capture.': 'и «Снимок».',
        'always takes the whole screen. Changes apply immediately, even mid-recording, so this window can stay out of your screenshots.':
          'всегда снимает весь экран. Изменения применяются сразу, даже во время записи, так что это окно может не попадать на скриншоты.',
        'main display': 'основной дисплей',
        'drag to select': 'выделите мышью',
        'click a window': 'щёлкните по окну',
        'Saving…': 'Сохранение…',
        'Watching the capture area for ~6 s': 'Наблюдаю за областью захвата ~6 с',
        'keep the video playing': 'не останавливайте видео',
        'Drag on screen to select the area': 'Выделите область на экране',
        'Esc to cancel': 'Esc - отмена',
        'Click the window to capture': 'Щёлкните по окну, которое нужно снимать',
        'Capture preview': 'Предпросмотр захвата',
        'No preview yet': 'Предпросмотра пока нет',
        'Choose from window list': 'Выбрать из списка окон',
        'Refresh preview': 'Обновить предпросмотр',
        'Auto frames:': 'Автокадры:',
        'Screenshots and auto frames:': 'Скриншоты и автокадры:',
        'the framed part only': 'только часть в рамке',
        'drag to move, edges to resize': 'перетаскивайте рамку, края - для изменения размера',
        'Detect again': 'Определить заново',
        'Use whole area': 'Вся область',
        "Screenshots and auto frames use the whole area. If the video is only part of it (a browser or call window), detect it so slide changes aren't drowned out by the page.":
          'Скриншоты и автокадры используют всю область. Если видео занимает лишь её часть (окно браузера или звонка), найдите его, чтобы смена слайдов не терялась на фоне страницы.',
        'Set by hand': 'Задать вручную',
        'Detect video': 'Найти видео',
        'Loading windows…': 'Загрузка окон…',
        'No windows found': 'Окна не найдены',
        'Drag to move': 'Перетащите, чтобы сдвинуть',
        'drag an edge or corner to resize': 'потяните за край или угол, чтобы изменить размер',
        'Drag the frame onto the video': 'Перетащите рамку на видео',
        'Auto frames will keep only the video area': 'Автокадры будут сохранять только область видео',
        'Selection cancelled': 'Выбор отменён',
        "The screen capture didn't answer in 10 s. If macOS is asking about Screen Recording, allow it.":
          'Захват экрана не ответил за 10 с. Если macOS спрашивает про запись экрана - разрешите.',
        'Could not capture the screen: allow Screen Recording for this app (System Settings → Privacy & Security → Screen Recording), then press Refresh preview.':
          'Не удалось снять экран: разрешите этому приложению запись экрана (Системные настройки → Конфиденциальность и безопасность → Запись экрана), затем нажмите «Обновить предпросмотр».',
        'manual': 'вручную',
        // how the video crop was found (video_detect.py), shown after the crop's size
        'border': 'по рамке',
        'activity': 'по движению',

        // ── Settings ──
        'AI for Beautify and chat': 'ИИ для оформления и чата',
        'Beautify model': 'Модель оформления',
        'Chat model': 'Модель чата',
        "Empty: the Beautify model. Test lists the provider's models.": 'Пусто - модель оформления. «Проверить» покажет модели провайдера.',
        'Same as Beautify': 'Как для оформления',
        'Beautify and chat use this model.': 'Эта модель используется для оформления и чата.',
        'Offer to build the final version when recording stops': 'Предлагать собрать финальную версию после остановки записи',
        'Knowledge folder': 'Папка знаний',
        'Claude Code runs in this folder, so the MCP servers configured there (e.g.': 'Claude Code запускается в этой папке, поэтому настроенные там MCP-серверы (например,',
        ') power the NEW / CONFIRMS / UPDATES callouts of Update runs.': ') дают выноски NEW / CONFIRMS / UPDATES при обновлении (Update).',
        'Style reference': 'Образец стиля',
        'Built-in annotated-transcript style': 'Встроенный стиль аннотированного транскрипта',
        'An HTML document whose look to copy (style only, never its content).': 'HTML-документ, оформление которого нужно повторить (только стиль, не содержимое).',
        'Context and corrections live in the': 'Контекст и исправления хранятся на вкладке',
        'tab (': '(',
        'in the transcript\'s folder).': 'в папке транскрипта).',
        'Recognizer': 'Распознаватель',
        'Same as the server': 'Тот же, что у сервера',
        'Check': 'Проверить',
        'The interpreter that has faster-whisper, torch and easyocr installed.': 'Интерпретатор, в котором установлены faster-whisper, torch и easyocr.',
        'Smart filter (CLIP): drop webcam faces, merge look-alike frames': 'Умный фильтр (CLIP): отбрасывать лица с веб-камеры, объединять похожие кадры',
        'Applies to the next recording. Off = pixel comparison only.': 'Применяется к следующей записи. Выкл = только попиксельное сравнение.',
        'Save': 'Сохранить',
        'Settings saved': 'Настройки сохранены',

        // ── AI provider picker ──
        'Installed': 'Установлен',
        'best results: sees screenshots, uses your MCP servers': 'лучший результат: видит скриншоты, использует ваши MCP-серверы',
        'Not installed on this computer (': 'Не установлен на этом компьютере (',
        'get it': 'установить',
        'Key from environment': 'Ключ из переменных окружения',
        'vLLM, llama.cpp, any OpenAI-style API': 'vLLM, llama.cpp, любой API в стиле OpenAI',
        'Runs on this computer': 'Работает на этом компьютере',
        'no key': 'без ключа',
        'Needs an API key': 'Нужен API-ключ',
        'key saved': 'ключ сохранён',   // after the host of an endpoint of the user's own, around a " · "
        'Test Claude Code': 'Проверить Claude Code',
        'API key': 'API-ключ',
        'Host (base URL)': 'Хост (base URL)',
        "OpenAI-compatible endpoint. Leave empty for the provider's default. Local servers: /v1 is added when there is no path.":
          'OpenAI-совместимый адрес. Оставьте пустым, чтобы использовать адрес провайдера по умолчанию. Для локальных серверов /v1 добавляется сам, если путь не указан.',
        'The server answered, but not in the OpenAI format: check the host (base URL). OpenAI-compatible servers usually end with /v1, e.g. http://localhost:1234/v1':
          'Сервер ответил, но не в формате OpenAI: проверьте хост (base URL). Адрес OpenAI-совместимого сервера обычно заканчивается на /v1, например http://localhost:1234/v1',
        'Model': 'Модель',
        'Test': 'Проверить',
        "With an API, Beautify is one pass over the transcript and the screenshots' text (no images, no tools); chat sees the transcript and your notes.":
          'Через API оформление - это один проход по транскрипту и тексту скриншотов (без изображений и инструментов); чат видит транскрипт и ваши заметки.',
        'Using the key from the environment': 'Используется ключ из переменных окружения',
        'Optional for local servers': 'Необязателен для локальных серверов',
        'Paste your API key': 'Вставьте API-ключ',
        'Get one at': 'Получить ключ:',
        '. Stored on this computer only.': '. Хранится только на этом компьютере.',
        'Stored on this computer only.': 'Хранится только на этом компьютере.',
        'Ollama (local)': 'Ollama (локально)',
        'LM Studio (local)': 'LM Studio (локально)',
        'Other (OpenAI-compatible)': 'Другой (OpenAI-совместимый)',
        'Add one: vLLM, llama.cpp, DeepSeek, DIAL, any OpenAI-style API': 'Добавить: vLLM, llama.cpp, DeepSeek, DIAL, любой API в стиле OpenAI',
        'How this endpoint is shown in the list.': 'Как этот endpoint называется в списке.',
        'Remove this endpoint': 'Удалить этот endpoint',
        'Endpoint removed': 'Endpoint удалён',
        'This endpoint is in use: choose another AI first': 'Этот endpoint используется: сначала выберите другой ИИ',
        'Unknown endpoint': 'Неизвестный endpoint',
        'Device': 'Устройство',
        'Auto (GPU when available)': 'Авто (GPU, если есть)',
        'GPU (CUDA)': 'GPU (CUDA)',
        'CPU': 'CPU',
        "Where Whisper and the speaker model run. An NVIDIA GPU makes Whisper several times faster; it falls back to the CPU if CUDA doesn't load.":
          'Где работают Whisper и модель голосов. С видеокартой NVIDIA Whisper в разы быстрее; если CUDA не загрузится, используется CPU.',
        'model name': 'название модели',
        'Asking Claude…': 'Спрашиваю Claude…',
        'Checking…': 'Проверка…',
        'Enter the API key': 'Введите API-ключ',
        'Enter the host (base URL)': 'Введите хост (base URL)',
        'Enter the model name (Test lists the available ones)': 'Введите название модели («Проверить» покажет доступные)',
        'Welcome to ushi': 'Добро пожаловать в ushi',
        'Recording and transcription work fully offline. To turn transcripts into annotated documents (Beautify) and to chat about them, choose an AI. You can change it later in Settings.':
          'Запись и распознавание работают полностью офлайн. Чтобы превращать транскрипты в аннотированные документы («Оформить») и обсуждать их в чате, выберите ИИ. Его можно сменить позже в настройках.',
        'Beautify and chat use this AI. Recording does not need it.': 'Этот ИИ используется для оформления и чата. Для записи он не нужен.',
        'Later': 'Позже',

        // ── Notes & external transcripts ──
        'Saved': 'Сохранено',
        'Not saved': 'Не сохранено',
        'Note deleted': 'Заметка удалена',
        'Editing…': 'Редактирование…',
        'Drop another tool\'s transcript of the same meeting here (.vtt, .srt, .docx, .txt, .md). Beautify takes speaker names from it and keeps our spelling of brands and terms.':
          'Перетащите сюда транскрипт той же встречи из другой программы (.vtt, .srt, .docx, .txt, .md). Beautify берёт из него имена спикеров и сохраняет наше написание брендов и терминов.',
        'All sessions': 'Все сессии',
        'This session': 'Эта сессия',
        'Used for every session in this transcript. Click to use it for this session only.': 'Используется для всех сессий транскрипта. Нажмите, чтобы использовать только для этой сессии.',
        'Used when beautifying this session. Click to use it for every session.': 'Используется при оформлении этой сессии. Нажмите, чтобы использовать для всех сессий.',
        'Belongs to another session. Click to use it for this session.': 'Относится к другой сессии. Нажмите, чтобы использовать для этой.',
        'Remove': 'Удалить',

        // ── Correction popover ──
        'Who said it': 'Кто сказал',
        'Correct the transcript': 'Исправить транскрипт',
        'Fix text': 'Исправить текст',
        'Saved to Notes as': 'Сохраняется в заметки как',
        ', so Beautify attributes this line (and that voice) to the person.': ', чтобы при оформлении эта реплика (и этот голос) была приписана этому человеку.',
        'Saved to Notes as a rule, so Beautify and Ask apply it everywhere, and live recognition uses it as a hint.':
          'Сохраняется в заметки как правило: «Оформить» и «Спросить» применяют его везде, а распознавание во время записи использует как подсказку.',
        'Your own note on this moment, not part of the meeting. Shown in the transcript, and put into the Beautified document here as a callout. Summary and facts see it only through that document.':
          'Ваша заметка об этом моменте, не часть встречи. Показывается в транскрипте и попадает в оформленный документ на это место как выноска. «Сводка» и «Факты» видят её только через этот документ.',
        'Quote': 'Цитата',
        // the moment a comment is attached to, above the quoted text (without one, the label is "On" alone)
        'On': 'Момент',
        'Said by': 'Кто сказал',
        'e.g. Jane Doe': 'например, Иван Петров',
        'save ·': 'сохранить ·',
        'close': 'закрыть',
        'Add to notes': 'Добавить в заметки',
        'Heard': 'Распознано',
        'Should be': 'Должно быть',
        'Comment': 'Комментарий',
        'Comment added': 'Комментарий добавлен',
        '(optional)': '(необязательно)',
        "e.g. product name, person's name": 'например, название продукта, имя человека',

        // ── Boot ──
        'Screenshots are off - pip install mss pillow': 'Скриншоты отключены - pip install mss pillow',
        'screenshot_helper binary is missing - run ./compile.sh': 'Нет бинарника screenshot_helper - запустите ./compile.sh',

        // ── Server messages (server.py, main.py, llm_api.py, beautify.py, claude_cli.py, sessions.py, external.py …) ──
        'A recording is already running': 'Запись уже идёт',
        'GigaAM recognizes Russian only; pick Auto/RU or another engine': 'GigaAM распознаёт только русский; выберите Авто/RU или другой движок',
        'The session to continue was not found': 'Сессия для продолжения не найдена',
        'Not recording': 'Запись не идёт',
        'Beautify is already running for this session': 'Оформление этой сессии уже выполняется',
        'Still answering the previous question': 'Ещё отвечаю на предыдущий вопрос',
        'Starting recognizer': 'Запуск распознавателя',
        'Starting capture': 'Запуск записи',
        "Show this version's HTML file in its folder": 'Показать HTML-файл этой версии в папке',
        'Embed images': 'Встроить картинки',
        'Save this version as one HTML file with the images embedded (vN-emb.html), to share without the image folders':
          'Сохранить эту версию одним HTML-файлом со встроенными картинками (vN-emb.html), чтобы делиться без папок с картинками',
        'Models loaded': 'Модели загружены',
        'Ready to record': 'Можно начинать запись',
        'Models are loaded · recording starts when you press Start': 'Модели загружены · запись начнётся, когда нажмёте «Начать запись»',
        'Models are loaded. Recording has not started yet: start it now?': 'Модели загружены. Запись ещё не началась - начать сейчас?',
        'Ready': 'Готово',
        'models are loaded · press Start recording': 'модели загружены · нажмите «Начать запись»',
        'Recording stops on its own after this many minutes. Can be changed while recording.': 'Через сколько минут запись остановится сама. Можно менять во время записи.',
        'Session finished': 'Сессия завершена',
        'Speakers assigned': 'Спикеры определены',
        'Diarization': 'Разделение по спикерам',
        'Updating the previous version': 'Обновляю предыдущую версию',
        'Rebuilding the full document': 'Пересобираю документ целиком',
        'Building the final version': 'Собираю финальную версию',
        'project knowledge connected': 'знания проекта подключены',
        'Finished': 'Готово',
        'Failed': 'Ошибка',
        'Cancelled': 'Отменено',
        'Beautify failed': 'Оформление не удалось',
        'Chat failed': 'Ошибка чата',
        'Claude Code (the claude CLI) is not installed': 'Claude Code (CLI claude) не установлен',
        "Claude Code CLI ('claude') not found in PATH": "Claude Code CLI ('claude') не найден в PATH",
        'No answer in 90 s': 'Нет ответа за 90 с',
        'Bad engine': 'Неверный движок',
        'Unknown provider': 'Неизвестный провайдер',
        'Empty question': 'Пустой вопрос',
        'Nothing to correct': 'Нечего исправлять',
        'Both the quote and the speaker are needed': 'Нужны и цитата, и спикер',
        'Bad mode': 'Неверный режим',
        'Bad pause value': 'Неверное значение паузы',
        'Bad visibility change': 'Неверное изменение видимости',
        'Unknown picture': 'Неизвестное изображение',
        'Bad capture mode': 'Неверный режим захвата',
        'Bad crop': 'Неверная рамка',
        'Could not capture the screen (check Screen Recording permission)': 'Не удалось снять экран (проверьте разрешение на запись экрана)',
        'No video found: nothing was changing. Play the video and try again.': 'Видео не найдено: ничего не менялось. Запустите видео и попробуйте снова.',
        "Only a small part of the window was changing (probably the speaker's webcam). Wait for the next slide and try again, or select the area by hand.":
          'Менялась лишь небольшая часть окна (вероятно, веб-камера докладчика). Дождитесь следующего слайда и попробуйте снова или выделите область вручную.',
        'Loading Silero VAD': 'Загрузка Silero VAD',
        'Loading speaker model': 'Загрузка модели спикеров',
        'Decoding the audio file': 'Декодирование аудиофайла',
        'auto-stop': 'автостоп',
        'Transcribing remaining speech': 'Распознаю оставшуюся речь',
        'The app audio capture stopped': 'Захват звука приложения остановлен',
        'Screenshots are off: the screenshot helper is missing': 'Скриншоты отключены: нет помощника для скриншотов',
        'no internet connection (the model is downloaded once, on first use)': 'нет подключения к интернету (модель загружается один раз, при первом использовании)',
        'afconvert produced no audio data': 'afconvert не выдал аудиоданных',
        'ffmpeg not found: install it (https://ffmpeg.org) or pip install imageio-ffmpeg': 'ffmpeg не найден: установите его (https://ffmpeg.org) или pip install imageio-ffmpeg',
        'pip install soundcard': 'pip install soundcard',
        'run ./build_audio_helper.sh': 'запустите ./build_audio_helper.sh',
        'Python: expected the path of a python executable': 'Python: нужен путь к исполняемому файлу python',
        'device: auto, cpu or cuda': 'device: auto, cpu или cuda',
        'Style reference: expected an .html file': 'Образец стиля: нужен файл .html',
        'Not a screenshot of this project': 'Это не скриншот этого проекта',
        'The .docx is too large': 'Файл .docx слишком большой',
        'The file is empty': 'Файл пустой',
        'The file is too large': 'Файл слишком большой',
        'No text found in the file': 'В файле не найден текст',
        'No such external transcript': 'Нет такого внешнего транскрипта',
        'Set the API host (base URL)': 'Укажите хост API (base URL)',
        'Choose a model': 'Выберите модель',
        'The API key was rejected': 'API-ключ отклонён',
        "The request doesn't fit the model's context (as loaded on the server: LM Studio loads a model on demand with its default context length; load it yourself with a larger Context Length)": 'Запрос не помещается в контекст модели (так, как она загружена на сервере: LM Studio, загружая модель по запросу, берёт контекст по умолчанию; загрузите её сами с большим Context Length)',
        'Could not reach the API host (internet connection, or the base URL; is the local server running?)': 'Не удалось связаться с хостом API (интернет или base URL; запущен ли локальный сервер?)',
        'The model returned an empty answer': 'Модель вернула пустой ответ',
        // claude_cli.py / beautify.py step labels
        'Reading…': 'Читаю…',
        'Writing document…': 'Пишу документ…',
        'Editing document…': 'Правлю документ…',
        'Editing document': 'Правлю документ',
        'Searching project knowledge…': 'Ищу в знаниях проекта…',
        'Planning': 'Планирую',
        'Reading the transcript': 'Читаю транскрипт',
        'Studying the style reference': 'Изучаю образец стиля',
        'Reading the external transcript': 'Читаю внешний транскрипт',
        // ── Voices (voice bank) ──
        'Who spoke': 'Кто говорил',
        'Confirm all': 'Подтвердить всех',
        'Find names in speech': 'Найти имена в речи',
        'Listening for names…': 'Ищу имена в речи…',
        'Recognized by voice': 'Распознан по голосу',
        'Confirmed by you': 'Подтверждено вами',
        'Probably: confirm or correct': 'Вероятно: подтвердите или исправьте',
        'Not recognized': 'Не распознан',
        'Listen': 'Слушать',
        'Sounds like': 'Похоже на',
        'Other people': 'Другие люди',
        'People in the voice bank': 'Люди в банке голосов',
        'Names found': 'Найденные имена',
        'add': 'добавить',
        'personal': 'личный',
        'me': 'я',
        'New person': 'Новый человек',
        'Full name': 'Имя и фамилия',
        'Personal': 'Личный',
        'Add': 'Добавить',
        'Confirm': 'Подтвердить',
        'This is me': 'Это я',
        'Don’t know': 'Не знаю',
        'Same as…': 'Тот же, что…',
        'Said by…': 'Сказал…',
        'Reset': 'Сбросить',
        'Set for this line': 'Задано для этой строки',
        'Speakers updated · the voice bank learned from it': 'Спикеры обновлены · банк голосов дообучен',
        'Names from the speech are offered on the speakers (click a speaker)': 'Имена из речи предложены у спикеров (нажмите на спикера)',
        'No names found in the speech': 'Имён в речи не найдено',
        'Also mark this line as said by them (when they are in the voice bank)': 'Отметить эту строку как сказанную ими (если они есть в банке голосов)',
        'Voices': 'Голоса',
        'Recordings with Speakers on are named by voice; every confirmed meeting teaches the bank.': 'Записи с включёнными спикерами подписываются по голосу; каждая подтверждённая встреча обучает банк.',
        'Check quality': 'Проверить качество',
        'Re-identify all meetings': 'Переопределить спикеров во всех встречах',
        'Learn from old meetings': 'Обучить на старых встречах',
        'Project voices': 'Голоса проекта',
        'Personal voices': 'Личные голоса',
        'the people of this project': 'люди этого проекта',
        'you and the people you meet everywhere: shared by all your projects': 'вы и люди, с которыми вы встречаетесь везде: общий для всех ваших проектов',
        'with audio clips': 'с аудиоклипами',
        'Export': 'Экспорт',
        'Import…': 'Импорт…',
        'Actions…': 'Действия…',
        'Rename…': 'Переименовать…',
        'Merge into…': 'Слить с…',
        'Split in two': 'Разделить на два',
        'Delete…': 'Удалить…',
        'Move to the personal bank': 'Перенести в личный банк',
        'Move to the project bank': 'Перенести в банк проекта',
        'Name…': 'Назвать…',
        'Said…': 'Что говорил…',
        'Show fewer': 'Свернуть',
        'Nothing to confirm yet: no speaker has a proposed name. Click a speaker to name it, or press Find names in speech.': 'Пока нечего подтверждать: ни у одного спикера нет предложенного имени. Нажмите на спикера, чтобы назвать его, или нажмите «Найти имена в речи».',
        'Learn from Beautify’s speaker names without asking': 'Учиться на именах спикеров из Beautify без подтверждения',
        "Learn from Beautify's speaker names without asking": 'Учиться на именах спикеров из Beautify без подтверждения',
        'Beautify’s speaker names will teach the voice bank': 'Имена спикеров из Beautify будут обучать банк голосов',
        'Beautify’s speaker names will wait for your confirmation': 'Имена спикеров из Beautify будут ждать вашего подтверждения',
        'No transcript lines found for this voice.': 'Строк транскрипта для этого голоса не нашлось.',
        'Could not play this voice': 'Не удалось воспроизвести голос',
        'No recording of this voice: its meetings were recorded without saving the audio': 'Записи этого голоса нет: встречи записаны без сохранения аудио',
        'Unnamed voices': 'Безымянные голоса',
        'heard in several meetings; name one and every meeting gets the name': 'звучали на встречах; назовите голос, и имя появится во всех встречах',
        'Who is this voice?': 'Чей это голос?',
        'Its samples move to the chosen person; the name becomes an alias.': 'Образцы переходят к выбранному человеку, имя становится псевдонимом.',
        'Merge': 'Слить',
        'Import voices': 'Импорт голосов',
        'Add as a new person': 'Добавить как нового человека',
        'Skip': 'Пропустить',
        'same person (id)': 'тот же человек (id)',
        'same voice': 'тот же голос',
        'same name, different voice: added as another person': 'то же имя, другой голос: добавлен как другой человек',
        'Speakers re-identified': 'Спикеры переопределены',
        'Voices learned': 'Голоса выучены',
        'Re-identifying speakers': 'Переопределяю спикеров',
        'Learning voices from old meetings': 'Учу голоса на старых встречах',
        'Quality': 'Качество',
        'no confirmed meetings to test on yet': 'пока нет подтверждённых встреч для проверки',
        'No recorded meetings with speaker data in this project': 'В проекте нет записанных встреч с данными о спикерах',
        'Nobody else in this bank to merge with': 'В этом банке больше не с кем слить',
        'The voice samples and clips are removed from the bank. Transcripts keep their text; their speaker names come back as “Speaker N” after re-identifying.': 'Образцы голоса и клипы удаляются из банка. Текст транскриптов остаётся; после переопределения имена снова станут «Спикер N».',
        'Not available': 'Недоступно',
        'Heard in:': 'Звучал на встречах:',
        'no recording to listen to': 'записи для прослушивания нет',
        // ── Tooltips: the detailed help of a control (data-tip, tooltip.js) ──
        '`↵` saves · `⇧↵` adds a new line · `esc` cancels · an empty text deletes the note.': '`↵` сохраняет · `⇧↵` начинает новую строку · `esc` отменяет · пустой текст удаляет заметку.',
        'A chat about this session: decisions, action items, who is who.\nAnswers come from the transcript and your notes; with Claude Code, also from the screenshots.': 'Чат об этой сессии: решения, задачи, кто есть кто.\nОтветы основаны на транскрипте и ваших заметках; с Claude Code — ещё и на скриншотах.',
        'A correction for the notes: how a misheard word should be written. Beautify and Ask apply it everywhere.': 'Исправление для заметок: как на самом деле пишется неверно расслышанное слово. Beautify и «Спросить» применяют его везде.',
        'A file of the project knowledge: every Beautify of the project reads it.': 'Файл в знаниях проекта: каждый Beautify проекта его читает.',
        'A meeting transcript file (.vtt, .srt, Teams .docx): imported as it is, not transcribed.': 'Файл транскрипта встречи (.vtt, .srt, Teams .docx): импортируется как есть, без распознавания.',
        'A name suggested for this voice (by what was said: Beautify, an external transcript, a note — or by the voice match itself); it is not confirmed yet.': 'Имя, предложенное для этого голоса (по тому, что было сказано: Beautify, внешний транскрипт, заметка — или по самому совпадению голоса); пока не подтверждено.',
        "A note that is true for the whole project (a term, who the client is) belongs in the project's notes, which every transcript of the project gets.\nSelect the lines to send only those; nothing selected sends everything.": 'Заметка, верная для всего проекта (термин, кто клиент), должна быть в заметках проекта: их получает каждый транскрипт проекта.\nВыделите строки, чтобы отправить только их; без выделения уйдёт всё.',
        'A pause, not a stop: the session stays open, and a Snap still goes into the transcript. Nothing is heard or read until you resume.': 'Пауза, а не остановка: сессия остаётся открытой, а «Снимок» по-прежнему попадает в транскрипт. До возобновления ничего не слышно и не читается.',
        'A pause, not a stop: the session stays open, and a Snap still goes into the transcript. Nothing is heard or read until you resume; auto frames wait too.': 'Пауза, а не остановка: сессия остаётся открытой, а «Снимок» по-прежнему попадает в транскрипт. До возобновления ничего не слышно и не читается; автокадры тоже ждут.',
        'A pause, not a stop: the session stays open. Nothing is read until you resume.': 'Пауза, а не остановка: сессия остаётся открытой. До возобновления ничего не читается.',
        'A pause, not a stop: the session stays open. Nothing is read until you resume; auto frames wait too.': 'Пауза, а не остановка: сессия остаётся открытой. До возобновления ничего не читается; автокадры тоже ждут.',
        'A person not in the bank yet: type the full name, then press Add.': 'Человек, которого ещё нет в банке: введите полное имя и нажмите «Добавить».',
        'A project is a folder per client: its transcripts, the knowledge shared by all of them (notes, facts) and its voices.\nClick to switch to another project.': 'Проект — это папка на одного клиента: его транскрипты, общие для них знания (заметки, факты) и голоса.\nНажмите, чтобы перейти к другому проекту.',
        'A recording is running in this transcript right now. The session appears live in the main window.': 'Сейчас в этом транскрипте идёт запись. Сессия видна в главном окне в реальном времени.',
        'A separate model for chat. Empty: the same as for Beautify.': 'Отдельная модель для чата. Пусто — та же, что для Beautify.',
        'A short summary of the session, without the full document.\nIt appears here once it is made from the Beautify menu.': 'Краткая сводка сессии без полного документа.\nПоявится здесь, когда её сделают из меню «Оформить».',
        'A stage failed or was interrupted. Its reason and a Restart button are on the card.': 'Этап не удался или был прерван. Причина и кнопка перезапуска — на карточке.',
        "A transcript for another topic or meeting, in this project. It starts with a copy of the project's notes.": 'Транскрипт для другой темы или встречи в этом проекте. Он начинается с копии заметок проекта.',
        'A transcript keeps the recordings of one topic or meeting: its sessions, screenshots, frames and documents.\nClick to open another transcript of this project or to add one.': 'Транскрипт хранит записи одной темы или встречи: его сессии, скриншоты, кадры и документы.\nНажмите, чтобы открыть другой транскрипт проекта или добавить новый.',
        'A video file from this computer, read where it is.': 'Видеофайл с этого компьютера: читается там, где лежит.',
        'A video from another site, or an HLS stream: downloaded with yt-dlp, then transcribed.': 'Видео с другого сайта или поток HLS: скачивается через yt-dlp, затем распознаётся.',
        'A vision model writes what is on this image; Beautify uses it instead of the OCR text. Useful for slides and diagrams that the OCR reads poorly. Needs a vision model: Settings, Screen descriptions.': 'Визуальная модель описывает, что на картинке; Beautify использует это описание вместо текста OCR. Пригодится для слайдов и схем, которые OCR читает плохо. Нужна визуальная модель: Настройки, «Описания экрана».',
        'A vision model wrote what the image shows.': 'Визуальная модель описала, что на картинке.',
        'Add as a new person, or as the same person already here: the voices are merged.\nSkip leaves this voice out.': 'Добавить как нового человека или как того, кто уже есть: голоса будут слиты.\n«Пропустить» не импортирует этот голос.',
        'Adds an endpoint of your own that speaks the OpenAI API: on this computer (vLLM, llama.cpp) or remote (DeepSeek, DIAL). Its host, key and model are set below.': 'Добавляет собственный endpoint с OpenAI API: на этом компьютере (vLLM, llama.cpp) или удалённый (DeepSeek, DIAL). Его адрес, ключ и модель задаются ниже.',
        'Adds the new person and gives this voice to them.': 'Добавляет нового человека и закрепляет за ним этот голос.',
        'Adds the note to the transcript at the moment shown next to it.': 'Добавляет заметку в транскрипт на момент, показанный рядом.',
        'Adds the note to the transcript at this moment.': 'Добавляет заметку в транскрипт на этот момент.',
        'Adds the speech and screenshots since the latest version, marking what is new, confirmed or changed. The fastest run.': 'Добавляет речь и скриншоты, появившиеся после последней версии, помечая новое, подтверждённое и изменённое. Самый быстрый запуск.',
        'Adds this name to the voice bank and gives it to this voice.': 'Добавляет это имя в банк голосов и закрепляет его за этим голосом.',
        'Also puts the short voice recordings into the exported file.': 'Добавляет в экспортируемый файл и короткие записи голоса.',
        'Also recognize with other engines': 'Также распознавать другими движками',
        'Also recognized by': 'Также распознано',
        'Also sets the speaker of the whole line in the transcript, when the person is in the voice bank.': 'Также задаёт спикера всей строки в транскрипте, если этот человек есть в банке голосов.',
        'An audio file from this computer, read where it is.': 'Аудиофайл с этого компьютера: читается там, где лежит.',
        'An audio file has no frames to keep.': 'В аудиофайле нет кадров, которые можно оставить.',
        'An HTML document whose look Beautify copies: the style only, never its content.': 'HTML-документ, вид которого копирует Beautify: только стиль, никогда не содержание.',
        'An imported transcript has no frames to keep.': 'В импортированном транскрипте нет кадров, которые можно оставить.',
        'Another tool\'s transcript of the same meeting (.vtt, .srt, .docx, .txt, .md). Beautify takes the speaker names from it and keeps our spelling of brands and terms.\nYou can also drop the file anywhere in this tab.': 'Транскрипт той же встречи из другой программы (.vtt, .srt, .docx, .txt, .md). Beautify берёт из него имена спикеров, а наше написание брендов и терминов сохраняется.\nФайл можно также перетащить в любое место этой вкладки.',
        'Applies the choices made above.': 'Применяет выбор, сделанный выше.',
        'Ask anything about this transcript. `↵` sends, `⇧↵` starts a new line.': 'Спросите что угодно об этом транскрипте. `↵` отправляет, `⇧↵` начинает новую строку.',
        'Ask the AI who is who, from the names heard in the speech (“Anna, what do you think?”). Suggestions only: nothing is saved until you confirm.\nNeeds an API model; with Claude Code alone it cannot run.': 'Спрашивает ИИ, кто есть кто, по именам, прозвучавшим в речи («Анна, что вы думаете?»). Только подсказки: ничего не сохраняется, пока вы не подтвердите.\nНужна модель через API; с одним Claude Code не работает.',
        'Asks for confirmation, then deletes it. The file is kept in the transcript\'s screenshots/.trash folder.': 'Запрашивает подтверждение, затем удаляет. Файл остаётся в папке screenshots/.trash транскрипта.',
        'Asks for confirmation, then deletes the file; you can make it again.': 'Запрашивает подтверждение, затем удаляет файл; его можно сделать заново.',
        'Asks for confirmation, then deletes the file; you can make it again. Its facts also leave the project knowledge.': 'Запрашивает подтверждение, затем удаляет файл; его можно сделать заново. Его факты уйдут и из знаний проекта.',
        'Asks the AI to make it from the Beautified document, or from the transcript when there is none.': 'Просит ИИ сделать это по оформленному документу, а если его нет — по транскрипту.',
        'Auto frames in numbers: frames looked at, scenes kept, repeats.': 'Автокадры в цифрах: сколько кадров просмотрено, сцен сохранено, повторов.',
        'Back to the links; they are kept as typed.': 'Назад к ссылкам; они сохранятся такими, как набраны.',
        'Back to the main window: the live transcript and the recorder.': 'Назад в главное окно: живой транскрипт и управление записью.',
        'Back to the main window: the live transcript and the recorder. A transcription that is running is shown there live.': 'Назад в главное окно: живой транскрипт и управление записью. Идущее распознавание видно там в реальном времени.',
        'Batch window': 'Окно Batch',
        'Beautified versions exist; the number is how many finished.': 'Есть оформленные версии; число — сколько из них готово.',
        'Beautify and chat need an AI. Click to choose one: Claude Code, or a model through an API.': 'Для Beautify и чата нужен ИИ. Нажмите, чтобы выбрать: Claude Code или модель через API.',
        'Beautify compares the transcripts of the main engine and of these, and keeps the better wording. Slower, and needs more memory.': 'Beautify сравнит транскрипты основного движка и этих, и выберет лучшую формулировку. Медленнее и требует больше памяти.',
        'Beautify is running.': 'Сейчас идёт Beautify.',
        'Beautify is running. Click to open the Beautified tab and follow its steps.': 'Идёт Beautify. Нажмите, чтобы открыть вкладку «Документ» и следить за шагами.',
        'Beautify is running; the cross on the right cancels it.': 'Идёт Beautify; крестик справа отменяет его.',
        'Belongs to another session. Click to use it for every session.': 'Относится к другой сессии. Нажмите, чтобы использовать для всех сессий.',
        'Brings back what was hidden or deleted.': 'Возвращает скрытое или удалённое.',
        'Builds the final version now: every speaker identified, and a copy saved to docs/. It can take a while.': 'Собирает финальную версию сейчас: все спикеры определены, копия сохранена в docs/. Это может занять время.',
        'Builds the final version once the recording has stopped.': 'Собирает финальную версию, когда запись остановлена.',
        'Builds the final version, with every speaker identified; a copy also goes to docs/.': 'Собирает финальную версию, где определён каждый спикер; копия также идёт в docs/.',
        'Builds the whole document again from the transcript, screenshots and notes.': 'Заново собирает весь документ из транскрипта, скриншотов и заметок.',
        'cancelled': 'отменено',
        'Cancels this Beautify run. The unfinished version stays in the History as cancelled; the earlier ones stay.': 'Отменяет этот запуск Beautify. Незаконченная версия остаётся в «Истории» как отменённая; предыдущие остаются.',
        'Capture this window.': 'Снять это окно.',
        'Changed by hand since the extraction: Extract facts leaves it alone.': 'Изменён вручную после извлечения: «Извлечь факты» его не трогает.',
        'Checks that Claude Code is installed and answers.': 'Проверяет, что Claude Code установлен и отвечает.',
        'Choose files': 'Выбрать файлы',
        'Claude Code is not installed on this computer. The card tells where to get it; recording works without it.': 'Claude Code не установлен на этом компьютере. На карточке сказано, где его взять; запись работает и без него.',
        'Claude Code runs in this folder, so the MCP servers configured there work for Beautify.': 'Claude Code запускается в этой папке, поэтому настроенные в ней MCP-серверы работают для Beautify.',
        'Clears the range: the whole file is transcribed, from beginning to end.': 'Сбрасывает диапазон: распознаётся весь файл от начала до конца.',
        'Clears the search, the person and the tag.': 'Сбрасывает поиск, человека и тег.',
        'Click a window. It is captured even when other windows cover it.': 'Щёлкните окно. Оно будет снято, даже если его закрывают другие окна.',
        'Click once to arm it, once more to delete. The file is kept in the trash folder.': 'Первый щелчок включает удаление, второй — удаляет. Файл остаётся в папке корзины.',
        'Click to ask this.': 'Нажмите, чтобы спросить об этом.',
        'Click to edit the note.\n`↵` saves · `⇧↵` adds a new line · `esc` cancels · an empty text deletes the note.': 'Нажмите, чтобы править заметку.\n`↵` сохраняет · `⇧↵` начинает новую строку · `esc` отменяет · пустой текст удаляет заметку.',
        'Click to find the moment of this screenshot in the transcript.': 'Нажмите, чтобы найти момент этого скриншота в транскрипте.',
        'Click to find the moment this frame was on screen in the transcript.': 'Нажмите, чтобы найти момент, когда этот кадр был на экране, в транскрипте.',
        'Click to find this moment in the transcript.': 'Нажмите, чтобы найти этот момент в транскрипте.',
        'Click to name this voice, or to confirm its name. The time is how much it spoke.': 'Нажмите, чтобы назвать этот голос или подтвердить имя. Время — сколько он говорил.',
        'Click to name this voice: choose a person, add a new one, or say it is you. Once you name a voice, it is recognized by name in the next meetings.': 'Нажмите, чтобы назвать этот голос: выберите человека, добавьте нового или скажите, что это вы. Названный голос в следующих встречах узнаётся по имени.',
        'Click to open the Beautified tab, to try again from there.': 'Нажмите, чтобы открыть вкладку «Документ» и попробовать снова оттуда.',
        'Click to open the Beautified tab: the log of this run opens from there.': 'Нажмите, чтобы открыть вкладку «Документ»: оттуда открывается лог этого запуска.',
        'Click to open the frame: its first and last state if it changed while on screen.': 'Нажмите, чтобы открыть кадр: первое и последнее состояние, если он менялся на экране.',
        'Click to open the screenshot and read its text.': 'Нажмите, чтобы открыть скриншот и прочитать его текст.',
        'Closes the console. The recognizer keeps running.': 'Закрывает консоль. Распознаватель продолжает работать.',
        'Closes the dialog and leaves the Start button: the models stay loaded, recording begins when you press it.': 'Закрывает диалог и оставляет кнопку «Начать запись»: модели остаются загруженными, запись начнётся по нажатию.',
        'Closes the dialog. Recording works without an AI; Beautify and chat ask for one when you use them.': 'Закрывает диалог. Запись работает и без ИИ; Beautify и чат попросят его, когда вы ими воспользуетесь.',
        'Closes the dialog. The final version can be built later from the Beautify menu.': 'Закрывает диалог. Финальную версию можно собрать позже в меню «Оформить».',
        'Closes the dialog; nothing is changed.': 'Закрывает диалог; ничего не меняется.',
        'Closes the dialog; nothing is created.': 'Закрывает диалог; ничего не создаётся.',
        'Closes the dialog; nothing is deleted.': 'Закрывает диалог; ничего не удаляется.',
        'Closes the dialog; nothing is saved, but for the Python path if Check saved it.': 'Закрывает диалог; ничего не сохраняется, кроме пути к Python, если «Проверить» его уже сохранил.',
        'Closes the dialog; nothing is saved.': 'Закрывает диалог; ничего не сохраняется.',
        'Closes the dialog; the file stays as it was.': 'Закрывает диалог; файл остаётся прежним.',
        'Closes the picture and scrolls the transcript to its moment.': 'Закрывает картинку и прокручивает транскрипт к её моменту.',
        'Closes the picture. A click on the dark background does the same.': 'Закрывает картинку. Щелчок по тёмному фону делает то же.',
        'Closes the popover; nothing is saved.': 'Закрывает всплывающее окно; ничего не сохраняется.',
        'Closes the renaming; the name stays.': 'Закрывает переименование; имя остаётся прежним.',
        'Closes this message and brings the Start button back. The error stays in the console.': 'Закрывает это сообщение и возвращает кнопку «Начать запись». Ошибка остаётся в консоли.',
        'Confirms the name suggested for this voice.': 'Подтверждает имя, предложенное для этого голоса.',
        'Continues reading the file from where it paused.': 'Продолжает чтение файла с места паузы.',
        'Continues reading the file from where it paused; auto frames go on.': 'Продолжает чтение файла с места паузы; автокадры возобновляются.',
        'Creates a file in the project knowledge. Every Beautify of the project reads it.': 'Создаёт файл в знаниях проекта. Его читает каждый Beautify проекта.',
        'Creates a project: a folder for one client, anywhere you like. Its transcripts and what is known across them go there.': 'Создаёт проект: папка на одного клиента, где угодно. В ней будут его транскрипты и всё, что о нём известно.',
        'Creates a project: a folder for one client, with the transcripts and the knowledge that belong to it.': 'Создаёт проект: папка на одного клиента с его транскриптами и знаниями.',
        'Creates a transcript from each file, with its speakers and times.': 'Создаёт по транскрипту из каждого файла, со спикерами и временными метками.',
        'Creates the project and opens it.': 'Создаёт проект и открывает его.',
        'Creates the transcript in this project and opens it, ready for a first recording.': 'Создаёт транскрипт в этом проекте и открывает его, готовый к первой записи.',
        'Delete the note': 'Удалить заметку',
        'Deletes the file for good, at once and with no confirmation: the original upload and the transcript made from it. Beautify stops using it.': 'Окончательно удаляет файл — сразу и без подтверждения: и исходную загрузку, и составленный из неё транскрипт. Beautify перестаёт его использовать.',
        'Deletes the file for good. You can generate it again.': 'Окончательно удаляет файл. Его можно сгенерировать заново.',
        'Deletes the file from the knowledge; Beautify stops reading it.': 'Удаляет файл из знаний; Beautify перестаёт его читать.',
        'Deletes the file. This cannot be undone.': 'Удаляет файл. Это нельзя отменить.',
        'Deletes the note. The message that follows can undo it.': 'Удаляет заметку. Появившееся следом сообщение позволит отменить это.',
        'Deletes the screenshot; the file is kept in the trash folder.': 'Удаляет скриншот; файл остаётся в папке корзины.',
        'Do not wait for the phrases still queued, the rest of the frames and their text: keep what is transcribed so far and save.': 'Не ждать фраз, ещё стоящих в очереди, и остальных кадров с их текстом: сохранить то, что уже распознано.',
        'Download': 'Скачивание',
        'Drag a rectangle on the screen. The same one is used every time until you change it.': 'Выделите прямоугольник на экране. Каждый раз используется один и тот же, пока вы его не смените.',
        'Drops webcam faces and merges look-alike frames (CLIP).\nApplies to the next recording.': 'Отбрасывает лица с веб-камеры и объединяет похожие кадры (CLIP).\nПрименяется к следующей записи.',
        'Edit the note': 'Изменить заметку',
        'End of the range': 'Конец диапазона',
        'End this phrase now and send it to the recognizer, without waiting for the pause.': 'Закончить фразу сейчас и отправить её распознавателю, не дожидаясь паузы.',
        'Ends the extraction after the transcript being processed. The rest can be extracted later.': 'Останавливает извлечение после текущего транскрипта. Остальное можно извлечь позже.',
        'Ends the recording. The phrases still queued are transcribed, then the session is saved.': 'Заканчивает запись. Фразы, ещё стоящие в очереди, будут распознаны, затем сессия сохранится.',
        'English speech.': 'Английская речь.',
        'Erases the chat of this session. The transcript and the notes stay.': 'Стирает чат этой сессии. Транскрипт и заметки остаются.',
        'Every Beautify run is kept as a version. Pick one to read it here.': 'Каждый запуск Beautify сохраняется как версия. Выберите версию, чтобы прочитать её.',
        'Every Beautify run is kept: pick a finished one to open it here. Failed and cancelled runs are listed too, greyed out: they cannot be opened. When the last run did not finish, its log opens from the link on the right.': 'Каждый запуск Beautify сохраняется: выберите завершённый, чтобы открыть его. Неудачные и отменённые запуски тоже перечислены, серым: их открыть нельзя. Если последний запуск не закончился, его лог открывается ссылкой справа.',
        'Every second a frame of the video is taken in full resolution; only the frames that show something new are kept, and go into the transcript at their time.\nThe number counts the scenes so far.': 'Кадр видео берётся каждую секунду в полном разрешении; остаются только кадры, где появилось что-то новое, и попадают в транскрипт на своё время.\nЧисло — сколько сцен пока.',
        'Every second a frame of the video is taken in full resolution; only the frames that show something new are kept. They go into the transcript at the moment they were on screen, like screenshots.\nThe Auto button turns this on and off while recording.': 'Кадр видео берётся каждую секунду в полном разрешении; остаются только кадры, где появилось что-то новое. Они попадают в транскрипт на момент, когда были на экране, как скриншоты.\nКнопка «Авто» включает и выключает это во время записи.',
        'Every second the screen is captured; only the frames that show something new are kept, and go into the transcript at their time.\nThe number counts the scenes so far.': 'Экран снимается каждую секунду; остаются только кадры, где появилось что-то новое, и попадают в транскрипт на своё время.\nЧисло — сколько сцен пока.',
        'Every second the screen is captured; only the frames that show something new are kept. They go into the transcript at the moment they were on screen, like screenshots.\nThe Auto button turns this on and off while recording.': 'Экран снимается каждую секунду; остаются только кадры, где появилось что-то новое. Они попадают в транскрипт на момент, когда были на экране, как скриншоты.\nКнопка «Авто» включает и выключает это во время записи.',
        'Everything chosen for it is finished.': 'Всё выбранное для него выполнено.',
        'Everything chosen for them is finished.': 'Всё выбранное для них выполнено.',
        'Existing meeting transcripts (.vtt, .srt, Teams .docx or .txt): a transcript each, ready to beautify.': 'Готовые транскрипты встреч (.vtt, .srt, Teams .docx или .txt): по транскрипту на файл, готовые к оформлению.',
        'Extracts the facts of that transcript again, replacing this file.': 'Извлекает факты того транскрипта заново, заменяя этот файл.',
        'Extracts the facts of this transcript again, replacing its facts file.': 'Извлекает факты этого транскрипта заново, заменяя его файл фактов.',
        'Extracts the facts: who said what, when and in what context. They appear in the Facts tab and go to the project knowledge.': 'Извлекает факты: кто что сказал, когда и в каком контексте. Они появятся на вкладке «Факты» и уйдут в знания проекта.',
        'facts are up to date': 'факты актуальны',
        // How a run ended, inside "Log of the last run (vN, …)"
        'failed': 'не удалось',
        'File to transcribe': 'Файл для распознавания',
        'Finishing without the phrases still queued and the rest of the frames: what is transcribed so far is kept, and the session is saved.': 'Завершает работу без фраз, ещё стоящих в очереди, и остальных кадров: сохраняется то, что уже распознано, и сессия.',
        'For thinking models on local servers. Off is much faster, and a long transcript cannot run out of context while the model thinks.': 'Для размышляющих моделей на локальных серверах. Выключено — намного быстрее, и длинный транскрипт не упрётся в контекст, пока модель размышляет.',
        'Forgets the project here. Nothing on disk is deleted.': 'Убирает проект отсюда. С диска ничего не удаляется.',
        'Forgets the project here; nothing is deleted from the disk.': 'Убирает проект отсюда; с диска ничего не удаляется.',
        'Gives every speaker the name suggested for it and teaches the voice bank. Click a speaker to change a wrong one.': 'Даёт каждому спикеру предложенное ему имя и обучает банк голосов. Нажмите на спикера, чтобы исправить неверное имя.',
        'Gives this voice a name; every meeting gets it.': 'Даёт этому голосу имя; его получит каждая встреча.',
        'Goes through the recorded meetings: names from external transcripts and Who said it notes, known voices, unnamed voices that repeat.': 'Проходит по записанным встречам: имена из внешних транскриптов и заметок «Кто сказал», известные голоса, повторяющиеся безымянные голоса.',
        'Goes through the transcripts not extracted yet, or changed since, and writes a facts file for each: who said what, when and in what context.': 'Проходит по транскриптам, из которых факты ещё не извлечены или которые изменились, и пишет файл фактов для каждого: кто что сказал, когда и в каком контексте.',
        'Hide similar': 'Скрыть похожие',
        'Hide this frame and every picture that looks like it (frames and screenshots). Hidden items stay here, faded, and come back with the eye. Beautify leaves them out; the message offers Undo.': 'Скрыть этот кадр и все похожие изображения (кадры и скриншоты). Скрытое остаётся здесь бледным и возвращается кнопкой с глазом. В оформление оно не попадает; сообщение предлагает «Отменить».',
        'Hide this line and the ones like it (same or nearly the same words). Hidden items stay here, faded, and come back with the eye. Beautify leaves them out; the message offers Undo.': 'Скрыть эту строку и похожие (те же или почти те же слова). Скрытое остаётся здесь бледным и возвращается кнопкой с глазом. В оформление оно не попадает; сообщение предлагает «Отменить».',
        'Hide this picture and every one that looks like it (screenshots and frames). Hidden items stay here, faded, and come back with the eye. Beautify leaves them out; the message offers Undo.': 'Скрыть это изображение и все похожие (скриншоты и кадры). Скрытое остаётся здесь бледным и возвращается кнопкой с глазом. В оформление оно не попадает; сообщение предлагает «Отменить».',
        'How it should be written. It goes into the notes as a correction.': 'Как это должно быть написано. Попадёт в заметки как исправление.',
        'How loud the sound is. Green while speech is detected.': 'Громкость звука. Зелёный, пока обнаружена речь.',
        'How many frames Pick keeps.': 'Сколько кадров оставит «Отобрать».',
        'How many videos download at once (1 to 10). Transcription, Beautify and facts always run one at a time.': 'Сколько видео скачивается одновременно (от 1 до 10). Распознавание, Beautify и извлечение фактов всегда идут по одному.',
        'How much speech of this voice the bank has learned from.': 'Сколько речи этого голоса банк использовал для обучения.',
        'Imported as is: not transcribed. Beautify and facts, if chosen, run on it.': 'Импортируется как есть, без распознавания. Затем по нему выполняются Beautify и факты, если выбраны.',
        'Imported on the Projects page': 'Импортировано на странице «Проекты»',
        'Imported. Beautify runs one at a time: it waits for its turn.': 'Импортирован. Beautify идёт по одному за раз: задача ждёт своей очереди.',
        'Inserts this placeholder at the cursor in the prompt text.': 'Вставляет этот плейсхолдер в позицию курсора в тексте промпта.',
        'Inserts this placeholder at the cursor in the prompt text.\nIt is not in the prompt now, so the model will not get that part of the input.': 'Вставляет этот плейсхолдер в позицию курсора в тексте промпта.\nСейчас его нет в промпте, поэтому модель не получит эту часть входных данных.',
        'It is in the Beautified document.': 'Он в оформленном документе.',
        'Its file is ready. Transcription runs one task at a time: it waits for its turn.': 'Файл готов. Распознавание идёт по одной задаче за раз: эта ждёт своей очереди.',
        'Its moment is placed in the transcript.': 'Его момент размещён в транскрипте.',
        'Its transcript file is ready. Imports run one at a time: it waits for its turn.': 'Его файл транскрипта готов. Импорт идёт по одному за раз: задача ждёт своей очереди.',
        'Keeps the frames of the video that show something new.': 'Оставляет кадры видео, в которых появилось что-то новое.',
        "Keeps the recording as an audio file in the transcript's folder: to listen back to it, or to teach the voice bank from it.": 'Сохраняет запись как аудиофайл в папке транскрипта: чтобы переслушать или обучить банк голосов.',
        'Keeps the screenshot.': 'Оставляет скриншот.',
        'Kept by Pick: one of the frames with the most said about them.': 'Оставлен отбором (кнопка «Отобрать»): один из кадров, о которых сказано больше всего.',
        'Leaves the voice unnamed for now.': 'Пока оставляет голос без имени.',
        'Leaves this source out of the batch.': 'Исключает этот источник из очереди Batch.',
        'Loads a .ushivoices file: merged with these voices, nothing is replaced.': 'Загружает файл .ushivoices: голоса сливаются с этими, ничего не заменяется.',
        'Local audio file': 'Локальный аудиофайл',
        'Local video file': 'Локальный видеофайл',
        'Makes a short summary of the session, without building the full document. It appears in the Summary tab.': 'Делает краткую сводку сессии, не собирая полный документ. Она появится на вкладке «Сводка».',
        'Markdown or plain text. Save puts it into the knowledge, where every Beautify of the project reads it.': 'Markdown или простой текст. «Сохранить» положит его в знания, где его читает каждый Beautify проекта.',
        'Markdown. The tab shows what is saved here.': 'Markdown. Вкладка показывает то, что сохранено здесь.',
        'Meeting transcript (imported, not transcribed)': 'Транскрипт встречи (импортирован, не распознавался)',
        'Merge with another person, or delete.': 'Слить с другим человеком или удалить.',
        'Moves the folder of the transcript to the Trash. Asks first.': 'Перемещает папку транскрипта в Корзину. Сначала запрашивает подтверждение.',
        'Moves the samples to the chosen person.': 'Переносит образцы к выбранному человеку.',
        'Moves the samples to the chosen person; this name becomes an alias.': 'Переносит образцы к выбранному человеку; это имя станет псевдонимом.',
        'Moves the start to where the last run stopped, so nothing is transcribed twice.': 'Ставит начало туда, где остановился прошлый запуск, чтобы ничего не распознать дважды.',
        'Moves the transcript folder to the Trash with everything in it. You can put it back from there.': 'Перемещает папку транскрипта в Корзину со всем содержимым. Оттуда её можно вернуть.',
        'Names the speakers of every recorded meeting of this project again, with the voices the bank has now. Learns nothing.': 'Заново определяет спикеров каждой записанной встречи проекта по голосам, которые есть в банке сейчас. Банк при этом ничему не учится.',
        'Names this voice as that person.': 'Даёт этому голосу имя выбранного человека.',
        'Needs a Beautified version first: run Beautify once from scratch.': 'Сначала нужна оформленная версия: запустите Beautify один раз с нуля.',
        'Needs a session: record or open one first.': 'Нужна сессия: сначала начните запись или откройте существующую.',
        'Needs a transcript: create one in the Transcript menu first.\nPlays the video from the start mark, in real time, and transcribes it as it plays. Snap saves the frame on screen.': 'Нужен транскрипт: сначала создайте его в меню «Транскрипт».\nВоспроизводит видео с отметки начала в реальном времени и распознаёт его по ходу. «Снимок» сохраняет кадр на экране.',
        'Needs a transcript: create one in the Transcript menu first.\nReads the file from the range set below, faster than real time. The text appears as if it were a recording.': 'Нужен транскрипт: сначала создайте его в меню «Транскрипт».\nЧитает файл в пределах заданного ниже диапазона, быстрее реального времени. Текст появляется так, как будто это запись.',
        'Needs a transcript: create one in the Transcript menu first.\nReads the video in the background, faster than real time. Frames come straight from the video.': 'Нужен транскрипт: сначала создайте его в меню «Транскрипт».\nЧитает видео в фоне, быстрее реального времени. Кадры берутся прямо из видео.',
        'Needs a transcript: create one in the Transcript menu first.\nStarts now: the speech appears in the transcript as it is recognized, and goes into the selected session, or into a new one.': 'Нужен транскрипт: сначала создайте его в меню «Транскрипт».\nНачинает сейчас: речь появляется в транскрипте по мере распознавания и идёт в выбранную сессию или в новую.',
        'Needs an AI (Claude Code, or a model through an API); without one, the click opens the AI choice.\nAdds the speech and screenshots since the latest version, marking what is new, confirmed or changed. The fastest run.': 'Нужен ИИ (Claude Code или модель через API); без него нажатие открывает выбор ИИ.\nДобавляет речь и скриншоты, появившиеся после последней версии, помечая новое, подтверждённое и изменённое. Самый быстрый запуск.',
        'Needs an AI (Claude Code, or a model through an API); without one, the click opens the AI choice.\nAsks the AI to make it from the Beautified document, or from the transcript when there is none.': 'Нужен ИИ (Claude Code или модель через API); без него нажатие открывает выбор ИИ.\nПросит ИИ сделать это по оформленному документу, а если его нет — по транскрипту.',
        'Needs an AI (Claude Code, or a model through an API); without one, the click opens the AI choice.\nBuilds the final version, with every speaker identified; a copy also goes to docs/.': 'Нужен ИИ (Claude Code или модель через API); без него нажатие открывает выбор ИИ.\nСобирает финальную версию, где определён каждый спикер; копия также идёт в docs/.',
        'Needs an AI (Claude Code, or a model through an API); without one, the click opens the AI choice.\nBuilds the whole document again from the transcript, screenshots and notes.': 'Нужен ИИ (Claude Code или модель через API); без него нажатие открывает выбор ИИ.\nЗаново собирает весь документ из транскрипта, скриншотов и заметок.',
        'Needs an AI (Claude Code, or a model through an API); without one, the click opens the AI choice.\nExtracts the facts: who said what, when and in what context. They appear in the Facts tab and go to the project knowledge.': 'Нужен ИИ (Claude Code или модель через API); без него нажатие открывает выбор ИИ.\nИзвлекает факты: кто что сказал, когда и в каком контексте. Они появятся на вкладке «Факты» и уйдут в знания проекта.',
        'Needs an AI (Claude Code, or a model through an API); without one, the click opens the AI choice.\nMakes a short summary of the session, without building the full document. It appears in the Summary tab.': 'Нужен ИИ (Claude Code или модель через API); без него нажатие открывает выбор ИИ.\nДелает краткую сводку сессии, не собирая полный документ. Она появится на вкладке «Сводка».',
        'new speech, new sessions or a new Beautified version since the extraction': 'после извлечения появились новая речь, новые сессии или новая оформленная версия',
        'No Beautified document for this session yet. Open the session in the main window and run Beautify.': 'Оформленного документа для этой сессии ещё нет. Откройте сессию в главном окне и запустите Beautify.',
        'No recording to listen to: its meetings were recorded without saving the audio. See what it said instead.': 'Слушать нечего: эти встречи записывались без сохранения аудио. Посмотрите, что этот голос говорил.',
        'no speech yet': 'речи ещё не было',
        'Not available in English': 'Недоступно на английском',
        'not extracted yet': 'факты ещё не извлечены',
        'Not in a Beautified document yet: run Beautify.': 'Ещё нет в оформленном документе: запустите Beautify.',
        'Not run for this task.': 'Не выполняется для этой задачи.',
        'Off for this task: Beautify was not chosen, no document is built.': 'Отключено для этой задачи: «Оформить» не выбрано, документ не собирается.',
        'Off for this task: Extract facts was not chosen, nothing goes into the knowledge.': 'Отключено для этой задачи: «Извлечь факты» не выбрано, в знания ничего не попадает.',
        'Off: names that Beautify works out from the content are offered on the speakers, and teach the bank when you press Confirm all — or when the speech or a Who said it note says the same. On: they teach the bank right away.': 'Выкл: имена, которые Beautify выводит из содержания, предлагаются для спикеров и обучают банк, когда вы нажимаете «Подтвердить всех» — или когда речь или заметка «Кто сказал» называет то же имя. Вкл: они обучают банк сразу.',
        'One recording inside the transcript. By default a new recording is appended to the selected session.\nClick to open another session, or to start the next recording as a new one.': 'Одна запись внутри транскрипта. По умолчанию новая запись добавляется в выбранную сессию.\nНажмите, чтобы открыть другую сессию или начать следующую запись как новую.',
        'Only the sound of the app goes into the transcript; the microphone is not recorded.': 'В транскрипт идёт только звук приложения; микрофон не записывается.',
        'Opens a file dialog: pick an audio or video file. A copy goes into this transcript\'s audio folder and is selected.': 'Открывает диалог выбора файла: укажите аудио- или видеофайл. Копия попадёт в папку audio этого транскрипта и будет выбрана.',
        'Opens a folder dialog.': 'Открывает диалог выбора папки.',
        'Opens in a new tab.': 'Открывается в новой вкладке.',
        'Opens the Batch window, where Beautify and facts run.': 'Открывает окно Batch, где выполняются Beautify и извлечение фактов.',
        'Opens the Batch window, with this project as the destination.': 'Открывает окно Batch с этим проектом как назначением.',
        'Opens the Batch window: paste links (or pick files), each becomes a transcript of the chosen project.\nThe badge counts the tasks not finished yet: running, waiting, queued or on hold.': 'Открывает окно Batch: вставьте ссылки (или выберите файлы), каждая станет транскриптом выбранного проекта.\nЧисло на значке — сколько задач ещё не закончено: выполняются, ждут, стоят в очереди или на удержании.',
        'Opens the Beautified tab with the latest version of the document, or the one chosen in its History.': 'Открывает вкладку «Документ» с последней версией документа или с выбранной в «Истории».',
        'Opens the choice of the AI.': 'Открывает выбор ИИ.',
        'Opens the file in an editor here.': 'Открывает файл для правки прямо здесь.',
        'Opens the file in an editor here. Keep the “### [F01] Title” and “- **Speaker:**” lines: the Facts tab and the search read them.': 'Открывает файл для правки прямо здесь. Сохраните строки «### [F01] Title» и «- **Speaker:**»: вкладка «Факты» и поиск читают их.',
        'Opens the file to read or edit.': 'Открывает файл для чтения или правки.',
        'Opens the folder with the file selected.': 'Открывает папку с выделенным файлом.',
        'Opens the latest Beautified document in a new tab.': 'Открывает последний оформленный документ в новой вкладке.',
        'Opens the note for editing right here. `↵` saves, an empty text deletes it.': 'Открывает заметку для правки прямо здесь. `↵` сохраняет, пустой текст удаляет её.',
        'Opens the Prompts page with the prompts of this project: Facts and Summary.': 'Открывает страницу «Промпты» с промптами этого проекта: «Факты» и «Сводка».',
        'Opens the Prompts page: the prompts of this transcript (Beautify) and of the project (Facts, Summary).': 'Открывает страницу «Промпты»: промпты этого транскрипта (Beautify) и проекта («Факты», «Сводка»).',
        'Opens the provider\'s page in a new tab: a local server needs no key.': 'Открывает страницу провайдера в новой вкладке: локальному серверу ключ не нужен.',
        "Opens the recognizer's console with the full error message.": 'Открывает консоль распознавателя с полным текстом ошибки.',
        'Opens the set-up of each source: its transcript\'s name, frames, Beautify and facts.\nNeeds something to set up: the box is empty, or a link above cannot be used.': 'Открывает настройку каждого источника: имя транскрипта, кадры, Beautify и факты.\nНужен хотя бы один источник: поле пусто или ссылка выше непригодна.',
        'Opens the transcript in the main window.': 'Открывает транскрипт в главном окне.',
        'Opens the video on YouTube, in a new tab.': 'Открывает видео на YouTube в новой вкладке.',
        'Opens this Beautified version of the document.': 'Открывает эту оформленную версию документа.',
        'Opens this prompt in the editor.': 'Открывает этот промпт в редакторе.',
        'Opens this session in the main window: transcript, screenshots, documents.': 'Открывает эту сессию в главном окне: транскрипт, скриншоты, документы.',
        'Opens this session: its transcript, screenshots, documents and chat.': 'Открывает эту сессию: её транскрипт, скриншоты, документы и чат.',
        'Opens this transcript in the main window.': 'Открывает этот транскрипт в главном окне.',
        'Opens this transcript: its sessions, documents and notes.': 'Открывает этот транскрипт: его сессии, документы и заметки.',
        "Optional. Saying what it is (a product, a person's name) helps the AI apply the rule.": 'Необязательно. Если сказать, что это (продукт, имя человека), ИИ лучше применит правило.',
        'Paste links, file paths or cURL commands here, one per line. They are checked as you type; the ones that cannot be used are counted below the box, with the reason.': 'Вставьте сюда ссылки, пути к файлам или команды cURL, по одной в строке. Они проверяются по мере ввода; число непригодных показывается под полем вместе с причиной.',
        'Pick the app that plays the sound: a call in Teams or Zoom, a browser with a video. ● marks an app that is playing sound right now.': 'Выберите приложение, которое воспроизводит звук: звонок в Teams или Zoom, браузер с видео. ● отмечает приложение, из которого сейчас идёт звук.',
        'Pick the window from a list instead of clicking it on the screen.': 'Выберите окно из списка, а не щелчком по экрану.',
        'Pick video, audio or transcript files on this computer: they are read where they are, not copied.': 'Выберите видео, аудио или файлы транскриптов на этом компьютере: они читаются там, где лежат, и не копируются.',
        'Pictures taken automatically every second: of the screen while recording, of the video while transcribing one. Only the ones that show something new are kept.\nTurn Auto frames on before or during a recording.': 'Кадры, снятые автоматически каждую секунду: экран — во время записи, видео — во время его распознавания. Сохраняются только те, где появилось что-то новое.\nВключите автокадры до или во время записи.',
        'Plays a clip of this voice.': 'Воспроизводит фрагмент этого голоса.',
        'Plays the video from the start mark, in real time, and transcribes it as it plays. Snap saves the frame on screen.': 'Воспроизводит видео с отметки начала в реальном времени и распознаёт его по ходу. «Снимок» сохраняет кадр на экране.',
        'Pointing words heard while the frame was on screen (“this”, “here”…): what was being shown at that moment.': 'Указательные слова, прозвучавшие, пока кадр был на экране («этот», «здесь»…): что показывали в тот момент.',
        'Project: this client\'s people only. Personal: you, and the people you meet in every project.': 'Проект: только люди этого клиента. Личный: вы и люди, которых вы встречаете в любом проекте.',
        'Puts a frame on the preview that you can drag and resize.': 'Ставит на предпросмотр рамку, которую можно перетаскивать и растягивать.',
        'Puts a picture of what is on screen now into the transcript, at this moment. Same as `⌃⇧S`.': 'Помещает снимок того, что сейчас на экране, в транскрипт на этот момент. То же, что `⌃⇧S`.',
        'Puts the built-in prompt back. Saved when you press Save.': 'Возвращает встроенный промпт. Сохранится при нажатии «Сохранить».',
        'Puts the tasks in the queue: each is downloaded or read where it is, transcribed or imported and, if chosen, gets Beautify and facts.': 'Ставит задачи в очередь: каждая будет скачана или прочитана там, где лежит, распознана или импортирована и, если выбрано, пройдёт Beautify и извлечение фактов.',
        'Queues a Beautify of each imported transcript in Batch.': 'Ставит в очередь в Batch оформление каждого импортированного транскрипта.',
        'Queues Extract facts for each imported transcript in Batch.': 'Ставит в очередь в Batch извлечение фактов для каждого импортированного транскрипта.',
        'Read where it is, nothing is copied. Keep it there until the transcription is done.': 'Читается там, где лежит, ничего не копируется. Не перемещайте файл, пока распознавание не закончится.',
        'Reads the file from the range set below, faster than real time. The text appears as if it were a recording.': 'Читает файл в пределах заданного ниже диапазона, быстрее реального времени. Текст появляется так, как будто это запись.',
        'Reads the list of the apps playing sound again.': 'Заново читает список приложений, которые воспроизводят звук.',
        'Reads the video in the background, faster than real time. Frames come straight from the video.': 'Читает видео в фоне, быстрее реального времени. Кадры берутся прямо из видео.',
        'Recording time. After the slash: the Auto-stop limit.': 'Время записи. После косой черты — предел автостопа.',
        'Removes the choice made for this line.': 'Убирает выбор, сделанный для этой строки.',
        'Removes the finished tasks from the list. Their transcripts and files stay.': 'Убирает завершённые задачи из списка. Их транскрипты и файлы остаются.',
        'Removes the frame: screenshots and auto frames use the whole area again.': 'Убирает рамку: скриншоты и автокадры снова используют всю область.',
        'Removes the task from the queue. A running stage is stopped; the transcript and its files stay.': 'Удаляет задачу из очереди. Идущий этап останавливается; транскрипт и его файлы остаются.',
        'Removes the voice from the bank. Transcripts keep their text; after Re-identify all meetings their speakers become Speaker N again.': 'Удаляет голос из банка. Транскрипты сохраняют текст; после «Переопределить спикеров во всех встречах» их спикеры снова станут «Спикер N».',
        'Removes this endpoint from the list at once; Cancel does not bring it back.': 'Удаляет этот endpoint из списка сразу: «Отмена» его не вернёт.',
        'Rename, merge with another person, split in two (the smaller half becomes a new unnamed voice), mark as you, move to the other bank, or delete.\nOnly what applies to this voice is offered.': 'Переименовать, слить с другим человеком, разделить на два (меньшая половина становится новым безымянным голосом), отметить как «это я», перенести в другой банк или удалить.\nПредлагается только то, что применимо к этому голосу.',
        'Renames the project in the list; the folder on disk keeps its name.': 'Переименовывает проект в списке; папка на диске сохраняет своё имя.',
        'Renames the transcript and its folder.': 'Переименовывает транскрипт и его папку.',
        'Restart this stage': 'Перезапустить этот этап',
        'Revert': 'Вернуть',
        'Runs Beautify for this source: the final version is built when the transcript is ready, with every speaker identified; a copy also goes to docs/.': 'Запускает Beautify для этого источника: финальная версия собирается, когда транскрипт готов, со всеми определёнными спикерами; копия также идёт в docs/.',
        'Runs Extract facts when the transcript is ready: who said what, when and in what context (Facts tab, project knowledge).': 'Запускает «Извлечь факты», когда транскрипт готов: кто что сказал, когда и в каком контексте (вкладка «Факты», знания проекта).',
        'Runs this engine next to the main one. Beautify compares the transcripts and keeps the better wording.': 'Запускает этот движок вместе с основным. Beautify сравнит транскрипты и выберет лучшую формулировку.',
        'Russian speech.': 'Русская речь.',
        'Samples not learned by voice alone: confirmed by hand, named by an external transcript or a Who said it note, or imported.\nThe rest were learned automatically.': 'Образцы, полученные не только по голосу: подтверждённые вручную, названные во внешнем транскрипте или в заметке «Кто сказал», или импортированные.\nОстальные выучены автоматически.',
        'Saves a .ushivoices file, to give a colleague or to load in another project.\nYour own voice (marked “me”) is not included.': 'Сохраняет файл .ushivoices, чтобы передать коллеге или загрузить в другом проекте.\nВаш собственный голос (с пометкой «я») в него не входит.',
        'Saves everything in this dialog.': 'Сохраняет всё в этом диалоге.',
        'Saves it to the notes as “heard” → “meant”.': 'Сохраняет в заметки как «распознано» → «должно быть».',
        'Saves it to the notes as “quote” <-- name.': 'Сохраняет в заметки как «цитата» <-- имя.',
        'Saves the choice. Test it first if you are not sure.': 'Сохраняет выбор. Если не уверены, сначала проверьте его.',
        'Saves the file into the project knowledge.': 'Сохраняет файл в знания проекта.',
        'Saves the file; the tab shows the new text.': 'Сохраняет файл; вкладка покажет новый текст.',
        'Saves the frame of the video on screen now into the transcript, at this moment. Same as `⌃⇧S`.': 'Сохраняет кадр видео, который сейчас на экране, в транскрипт на этот момент. То же, что `⌃⇧S`.',
        'Saves the name.': 'Сохраняет имя.',
        'Saves the path, then checks that this Python can load the recognizer.': 'Сохраняет путь, затем проверяет, может ли этот Python загрузить распознаватель.',
        'Saves the prompt; the next run uses it. Nothing to save while it is unchanged.\nSame as `⌘S` or `Ctrl+S`.': 'Сохраняет промпт; следующий запуск его использует. Пока ничего не менялось, сохранять нечего.\nТо же, что `⌘S` или `Ctrl+S`.',
        'Scrolls back to the latest line and follows the live recording again.': 'Прокручивает к последней строке и снова следует за живой записью.',
        'Search the facts by their number, title or text.': 'Поиск по фактам: по номеру, заголовку или тексту.',
        'Sends a short question to check the settings, and lists the available models.': 'Отправляет короткий вопрос, чтобы проверить настройки, и перечисляет доступные модели.',
        'Sends the question; the answer appears above as it is written.': 'Отправляет вопрос; ответ появляется выше по мере написания.',
        'Sets who said this one line only; the rest of the session stays as it is.': 'Задаёт, кто сказал только эту строку; остальная сессия не меняется.',
        'Shortcuts that work in any app while ushi is recording, or transcribing a video in real time: a screenshot of the capture area (while a video plays, its frame on screen), one of the whole screen, and the selected text put into the transcript as is.': 'Горячие клавиши, работающие в любом приложении, пока ushi записывает звук или воспроизводит и распознаёт видео в реальном времени: скриншот области захвата (при воспроизведении видео — кадр на экране), снимок всего экрана и выделенный текст, дословно добавленный в транскрипт.',
        'Shows every session of this transcript, or hides the rest again.': 'Показывает все сессии этого транскрипта или снова прячет остальные.',
        'Shows only the facts that have this tag. Click the chip again to see all.': 'Показывает только факты с этим тегом. Чтобы увидеть все, нажмите ещё раз.',
        'Shows only the facts this person said. Click the chip again to see everyone\'s.': 'Показывает только факты этого человека. Чтобы увидеть все, нажмите ещё раз.',
        'Shows only the transcripts whose name or document title contains this text.': 'Показывает только транскрипты, у которых имя или заголовок документа содержит этот текст.',
        'Shows the download log: what yt-dlp did, in detail. Press again to hide it.': 'Показывает лог скачивания: подробно о том, что сделал yt-dlp. Нажмите ещё раз, чтобы скрыть.',
        'Shows the folder of the transcript in the file manager.': 'Показывает папку транскрипта в файловом менеджере.',
        'Shows the knowledge folder in the file manager.': 'Показывает папку знаний в файловом менеджере.',
        'Shows the project folder in the file manager.': 'Показывает папку проекта в файловом менеджере.',
        'Shows the transcripts of one project; All projects shows every one.': 'Показывает транскрипты одного проекта; «Все проекты» — все подряд.',
        'Shows the voices with little speech, or hides them again.': 'Показывает голоса, у которых мало речи, или снова прячет их.',
        'Shows this project: its knowledge, transcripts and voices.': 'Показывает этот проект: его знания, транскрипты и голоса.',
        'Shows what this voice said in the meetings it was heard in.': 'Показывает, что этот голос говорил во встречах, где он звучал.',
        'Some tasks are on hold': 'Некоторые задачи на удержании',
        'Speech is being turned into text, or a transcript file is being imported.': 'Речь превращается в текст, или импортируется файл транскрипта.',
        'Start of the range': 'Начало диапазона',
        'Start transcribing where the player is now, instead of at the beginning of the file.': 'Начать распознавание с текущей позиции плеера, а не с начала файла.',
        'Start typing a name: the names already known are suggested.': 'Начните вводить имя: известные имена подсказываются.',
        'Starts now: the speech appears in the transcript as it is recognized, and goes into the selected session, or into a new one.': 'Начинает сейчас: речь появляется в транскрипте по мере распознавания и идёт в выбранную сессию или в новую.',
        'Stop transcribing where the player is now.': 'Закончить распознавание на текущей позиции плеера.',
        'Stopping the recognizer. Nothing was recorded, so there is no session to save.': 'Останавливает распознаватель. Ничего не записано, поэтому сохранять нечего.',
        'Stops this clip.': 'Останавливает этот фрагмент.',
        'Switch to this project: its transcripts, notes and voices are the ones used from now on.': 'Переключает на этот проект: дальше используются его транскрипты, заметки и голоса.',
        'Switches the interface between light and dark. The choice is remembered.': 'Переключает интерфейс между светлой и тёмной темой. Выбор запоминается.',
        'Takes a new picture of the capture area.': 'Делает новый снимок области захвата.',
        'Takes the stage off hold and runs it again.': 'Снимает этап с удержания и запускает заново.',
        'Takes the stage off hold and runs it again. A transcription continues where it stopped.': 'Снимает этап с удержания и запускает заново. Распознавание продолжается с того места, где остановилось.',
        'Tells the speakers apart by their voices. Detect counts them itself; a number tells it how many to expect. Off is faster, for a single speaker.\nThey are numbered while recording and named by voice once it is over.': 'Различает спикеров по голосам. «Определить» считает их сам; число говорит, сколько их ожидать. «Выкл» быстрее, для одного спикера.\nВо время записи они нумеруются, а по её окончании получают имена по голосу.',
        'Tests the voice bank on its own meetings: how many known voices it names in meetings left out.\nThe thresholds it works out are only shown, not saved: the bank keeps its current ones.': 'Проверяет банк голосов на его же встречах: сколько известных голосов он называет во встречах, не участвовавших в обучении.\nПороги, которые он вычисляет, только показываются, но не сохраняются: банк оставляет текущие.',
        'The AI builds the final version from the transcript, with every speaker identified; a copy also goes to docs/.': 'ИИ собирает финальную версию из транскрипта, где определён каждый спикер; копия также идёт в docs/.',
        'The AI for Beautify and chat, the model that describes screenshots, this transcript\'s knowledge folder and style, and the recognizer (Python, device, auto frames).': 'ИИ для Beautify и чата, модель, описывающая скриншоты, папка знаний и стиль этого транскрипта, а также распознаватель (Python, устройство, автокадры).',
        'The AI is building the Beautified document.': 'ИИ собирает оформленный документ.',
        'The AI is building the Beautified documents.': 'ИИ собирает оформленные документы.',
        'The AI used for Beautify and chat: its provider, key and model.': 'ИИ, используемый для Beautify и чата: его провайдер, ключ и модель.',
        'The API\'s address. Leave empty for the provider\'s default.': 'Адрес API. Оставьте пустым, чтобы использовать адрес провайдера по умолчанию.',
        'The API\'s address. Required: an endpoint of your own has no default.': 'Адрес API. Обязательно: у собственного endpoint нет адреса по умолчанию.',
        'The app writes the page around the conversation the model returns. For small local models that would copy the style example instead.': 'Приложение пишет страницу вокруг разговора, который вернёт модель. Для маленьких локальных моделей, которые иначе скопировали бы пример стиля.',
        'The capture area\'s latest picture; Refresh preview takes a new one.': 'Последний снимок области захвата; «Обновить предпросмотр» делает новый.',
        'The Claude Code model that answers in Ask.': 'Модель Claude Code, которая отвечает в «Спросить».',
        'The Claude Code model that builds the documents.': 'Модель Claude Code, которая собирает документы.',
        'The copy to give away.': 'Копия, которую можно отдать.',
        'The default project: the folder where the app keeps its data. It is always in the list and cannot be removed from it.': 'Проект по умолчанию: папка, в которой приложение хранит свои данные. Он всегда в списке, убрать его из списка нельзя.',
        'The document Beautify builds from the transcript: every utterance, real speakers, summaries and screenshots inline.\nEvery run is kept as a new version.': 'Документ, который Beautify собирает из транскрипта: каждая реплика, настоящие имена спикеров, сводки и скриншоты внутри.\nКаждый запуск сохраняется как новая версия.',
        'The facts are being extracted.': 'Факты извлекаются.',
        'The facts are extracted into the project knowledge.': 'Факты извлекаются в знания проекта.',
        'The facts extracted from a transcript of this project.': 'Факты, извлечённые из транскрипта этого проекта.',
        'the facts file was changed by hand: Extract facts leaves it alone': 'файл фактов изменён вручную: «Извлечь факты» его не трогает',
        'The file to transcribe. It lives in this transcript\'s audio folder; “Upload another file…” adds one.': 'Файл, который будет распознан. Он лежит в папке audio этого транскрипта; «Загрузить другой файл…» добавляет ещё один.',
        'The final version of the document is built, with every speaker identified.': 'Финальная версия документа собрана, со всеми определёнными спикерами.',
        'The folder of the project on disk.': 'Папка проекта на диске.',
        'The folder of the project. A folder that already has an ushi/ folder inside is picked up with everything in it.': 'Папка проекта. Папка, в которой уже есть папка ushi/, подхватывается со всем содержимым.',
        'The folder of this project is not on the disk right now: moved, renamed, or on a drive that is not connected.': 'Папки этого проекта сейчас нет на диске: её переместили, переименовали или диск не подключён.',
        'The folder the transcripts go to.': 'Папка, куда попадают транскрипты.',
        'The language being spoken. Auto lets the recognizer detect it.': 'Язык, на котором говорят. «Авто» — распознаватель определит его сам.',
        'The language the recognizer heard the speech in.': 'Язык, на котором распознаватель услышал речь.',
        'The main engine recognizes Russian only. Choose Auto or Russian, or another engine.': 'Основной движок распознаёт только русский. Выберите «Авто», русский или другой движок.',
        'The main window, with this project selected.': 'Главное окно, где выбран этот проект.',
        'The marked part is what gets transcribed. The line is where the player is, or where the recognizer is while it runs.': 'Отмеченная часть — то, что будет распознано. Линия — где плеер, или где распознаватель, пока идёт работа.',
        'The microphone; an app\'s audio, alone or with your microphone; or an audio or video file.\nFile: read as fast as the recognizer goes. Video file (real-time player): played and transcribed at its own speed. Video file (background): read faster than real time, nothing is played.': 'Микрофон; звук приложения, отдельно или вместе с микрофоном; либо аудио- или видеофайл.\nФайл: читается так быстро, как успевает распознаватель. Видеофайл (плеер, реальное время): воспроизводится и распознаётся в своём темпе. Видеофайл (в фоне): читается быстрее реального времени, ничего не воспроизводится.',
        'The model that turned the speech into text.': 'Модель, которая превратила речь в текст.',
        'The model that turns speech into text. Whisper is the default, GigaAM is Russian only, Parakeet knows Russian and English.\nA model not downloaded yet is fetched on first use.': 'Модель, превращающая речь в текст. Whisper — основная, GigaAM — только русский, Parakeet знает русский и английский.\nМодель, которой ещё нет, скачивается при первом использовании.',
        'The model to use. Test lists the ones the provider has.': 'Модель, которую использовать. «Проверить» покажет модели, которые есть у провайдера.',
        'The model writes the page itself, header, styles and footer included. For strong models.': 'Модель пишет страницу сама, включая шапку, стили и футер. Для сильных моделей.',
        'The moment the note is about: when you started typing.': 'Момент, к которому относится заметка: когда вы начали печатать.',
        'The name of the file. Without .md or .txt at the end, .md is added.': 'Имя файла. Если в конце нет .md или .txt, добавляется .md.',
        'The new name of the project in the list; the folder on disk keeps its name.': 'Новое имя проекта в списке; папка на диске сохраняет своё имя.',
        'The new name of the transcript, and of its folder. Spaces become dashes.': 'Новое имя транскрипта и его папки. Пробелы превращаются в дефисы.',
        'The next recording starts a new session instead of joining this one.': 'Следующая запись начнёт новую сессию, а не присоединится к этой.',
        'The next recording starts a new, empty session of this transcript instead of joining the selected one.': 'Следующая запись начнёт новую пустую сессию этого транскрипта, а не присоединится к выбранной.',
        "The notes are saved as you type, after a short pause, into notes.md in the transcript's folder.": 'Заметки сохраняются по мере ввода, после короткой паузы, в notes.md в папке транскрипта.',
        'The notes of this transcript, notes.md. Sent with every Beautify and Ask request.\nThe headings “## Corrections” and “## Who said it” are read by the app: keep them as they are.': 'Заметки этого транскрипта, notes.md. Отправляются с каждым запросом Beautify и «Спросить».\nЗаголовки «## Corrections» и «## Who said it» читает приложение: оставьте их как есть.',
        'The page where the key is created, in a new tab.': 'Страница, где создаётся ключ, в новой вкладке.',
        'The person this voice is merged into.': 'Человек, с которым сливается этот голос.',
        'The phrases still queued are being transcribed; the session is saved when it ends.': 'Фразы, ещё стоящие в очереди, распознаются; сессия сохранится по завершении.',
        'The player. Before the run, play it to find where to start: Set start and Set end take its position.': 'Плеер. До запуска проиграйте файл, чтобы найти начало: «Начало» и «Конец» берут его позицию.',
        'The project in which the transcripts are created.': 'Проект, в котором создаются транскрипты.',
        'The project this transcript belongs to; opens that project on the Projects page.': 'Проект, которому принадлежит этот транскрипт; открывает его на странице «Проекты».',
        "The project's name in the list.": 'Имя проекта в списке.',
        'The project\'s notes: corrections and who\'s who for every transcript of the project. Every Beautify reads them; new transcripts start with a copy.': 'Заметки проекта: исправления и кто есть кто для каждого транскрипта проекта. Каждый Beautify их читает; новые транскрипты начинаются с копии.',
        'The Projects page: projects, their knowledge (notes, facts, files), voices and prompts.': 'Страница «Проекты»: проекты, их знания (заметки, факты, файлы), голоса и промпты.',
        'The Projects page: rename projects, edit what is known across their transcripts (notes, facts, files), their voices and prompts.': 'Страница «Проекты»: переименование проектов, правка того, что известно по их транскриптам (заметки, факты, файлы), их голоса и промпты.',
        'The prompt itself, as the AI reads it. Words in braces are placeholders: filled in with the transcript, the notes, and so on. Nothing changes until Save.': 'Сам промпт в том виде, в каком его читает ИИ. Слова в фигурных скобках — плейсхолдеры: в них подставляется транскрипт, заметки и т. п. Ничего не меняется до нажатия «Сохранить».',
        'The provider of the model that describes screenshots (the Describe buttons).': 'Провайдер модели, описывающей скриншоты (кнопки «Описать»).',
        "The provider's API key. It is stored on this computer only.": 'API-ключ провайдера. Хранится только на этом компьютере.',
        "The provider's key. It is stored on this computer only.": 'Ключ провайдера. Хранится только на этом компьютере.',
        "The Python that has the recognizer's libraries installed. Empty: the server's own.": 'Python, в котором установлены библиотеки распознавателя. Пусто — тот же, что у сервера.',
        'The recognized speech line by line, with screenshots, auto frames and your own notes at the moment they belong to.\nSelect any text in it to correct it or to say who said it.': 'Распознанная речь строка за строкой, со скриншотами, автокадрами и вашими заметками на своих местах.\nВыделите любой текст, чтобы исправить его или указать, кто его сказал.',
        'The recognizer detects the language itself.': 'Распознаватель определяет язык сам.',
        'The recognizer is starting. The first start can take a minute: its models are being loaded.': 'Распознаватель запускается. Первый запуск может занять минуту: загружаются его модели.',
        "The recognizer's latest message. Click to open the console with its full log: what was recognized, warnings and errors.": 'Последнее сообщение распознавателя. Нажмите, чтобы открыть консоль с полным логом: что распознано, предупреждения и ошибки.',
        'The same person as another voice of this session: the two are merged.': 'Тот же человек, что и другой голос этой сессии: голоса будут слиты.',
        'The screen was scrolled on: another part of the same screen.': 'Экран прокрутили: это другая часть того же экрана.',
        'The screenshot has been taken.': 'Скриншот сделан.',
        'The screenshots taken while recording, newest first. The text on each is read (OCR), and Beautify uses it to fix names and tell speakers apart.\nClick the picture to open it; click the card to find its moment in the transcript.': 'Скриншоты, сделанные во время записи, новые сверху. Текст на каждом распознаётся (OCR), и Beautify использует его, чтобы исправить имена и различить спикеров.\nНажмите на снимок, чтобы открыть его; на карточку — чтобы перейти к её моменту в транскрипте.',
        'The session is being finished and saved; what is being done right now is written under the heading.': 'Сессия завершается и сохраняется; что делается прямо сейчас — написано под заголовком.',
        'The sound is heard again, and auto frames go on. What was said while it was muted did not reach the transcript.': 'Звук снова слышно, автокадры возобновляются. Сказанное на паузе в транскрипт не попало.',
        'The sound is heard again. What was said while it was muted did not reach the transcript.': 'Звук снова слышно. Сказанное на паузе в транскрипт не попало.',
        'The sound of the app goes into the transcript as the other side, and the microphone as you. Without headphones, the other side leaking from the speakers into the microphone is recognized and dropped.': 'Звук приложения попадает в транскрипт как собеседник, а микрофон — как вы. Без наушников утечка собеседника из динамиков в микрофон распознаётся и отбрасывается.',
        'The speech is being turned into text.': 'Речь превращается в текст.',
        'The speech is turned into text, on this computer.': 'Речь превращается в текст на этом компьютере.',
        'The text on it could not be read.': 'Текст на нём не удалось распознать.',
        'The text on it has been read.': 'Текст на нём распознан.',
        'The text on it is being read.': 'Текст на нём распознаётся.',
        'The text on the picture has been read (OCR); it goes into Beautify with the frame.': 'Текст на картинке распознан (OCR) и уходит в Beautify вместе с кадром.',
        'The thumbnail of the video on YouTube.': 'Миниатюра видео на YouTube.',
        'The transcript file is imported as it is.': 'Файл транскрипта импортируется как есть.',
        'The transcript file is imported as it is; nothing is recognized.': 'Файл транскрипта импортируется как есть; распознавания нет.',
        'The transcript\'s name for this source, and the name of its folder. Letters, digits, spaces and . _ - work.': 'Имя транскрипта для этого источника и имя его папки. Подходят буквы, цифры, пробелы и . _ -.',
        "The transcript's name, and the name of its folder. Letters, digits and dashes work best; spaces become dashes.": 'Имя транскрипта и имя его папки. Лучше всего буквы, цифры и дефисы; пробелы станут дефисами.',
        'The Transcripts page of this project.': 'Страница «Транскрипты» этого проекта.',
        'The Transcripts page: every transcript of this project with its sessions and documents.': 'Страница «Транскрипты»: все транскрипты проекта с их сессиями и документами.',
        'The Transcripts page: every transcript, to rename, delete or open.': 'Страница «Транскрипты»: все транскрипты — переименовать, удалить, открыть.',
        'The Transcripts page: rename a transcript, delete it, open its folder.': 'Страница «Транскрипты»: переименовать транскрипт, удалить его, открыть его папку.',
        'The video is being downloaded.': 'Видео скачивается.',
        'The video is downloaded with yt-dlp.': 'Видео скачивается с помощью yt-dlp.',
        'The video plays on from where it paused.': 'Продолжает воспроизведение видео с места паузы.',
        'The video plays on from where it paused; auto frames go on.': 'Продолжает воспроизведение видео с места паузы; автокадры возобновляются.',
        'The videos are being downloaded.': 'Видео скачиваются.',
        "The vision model. Empty: the provider's usual one.": 'Визуальная модель. Пусто — обычная модель провайдера.',
        'The voices are told apart while recording: Speaker 1, Speaker 2… They are named by voice once the recording is over.': 'Голоса различаются во время записи: Спикер 1, Спикер 2… Имена им подбираются по голосу, когда запись закончена.',
        'The whole main display.': 'Весь основной дисплей.',
        'These engines recognized the same speech too; Beautify compares the transcripts and keeps the better wording.': 'Эти движки тоже распознали ту же речь; Beautify сравнит транскрипты и выберет лучшую формулировку.',
        'This engine recognizes Russian only. Set the language to Auto or Russian to add it.': 'Этот движок распознаёт только русский. Чтобы добавить его, выберите язык «Авто» или русский.',
        'This version came back with a warning: part of the document may be cut off, or contain text that is not from the transcript.\nThe Log of this version says what.': 'Эта версия вернулась с предупреждением: часть документа может быть обрезана или содержать текст не из транскрипта.\nПодробности — в логе этой версии.',
        'This voice is you.': 'Это ваш голос.',
        'This voice is yours. It is kept in your personal voice bank, so you are known in every project. Type your name under New person first if it is not there yet.': 'Этот голос — ваш. Он хранится в вашем личном банке голосов, так вас узнают в любом проекте. Если вашего имени там ещё нет, сначала введите его в поле «Новый человек».',
        'Throws away the unsaved changes: the saved text is back.': 'Отбрасывает несохранённые правки: возвращается сохранённый текст.',
        'Time since the run started.': 'Время от начала запуска.',
        'Transcribe': 'Распознавание',
        'Transcribed. Beautify runs one at a time: it waits for its turn.': 'Распознано. Beautify идёт по одному за раз: задача ждёт своей очереди.',
        'Turns Auto frames on or off for every source of the list that can have them.': 'Включает или выключает автокадры для всех источников списка, где они могут быть.',
        'Turns Auto frames on or off for the running recording.': 'Включает или выключает автокадры для идущей записи.',
        'Turns Beautify on or off for every source of the list.': 'Включает или выключает Beautify для всех источников списка.',
        'Turns Extract facts on or off for every source of the list: who said what, when and in what context.': 'Включает или выключает извлечение фактов для всех источников списка: кто что сказал, когда и в каком контексте.',
        'Turns the sound on. The video started without sound because a page may only play sound after a click.': 'Включает звук. Видео началось без звука, потому что страница может воспроизводить звук только после щелчка.',
        'Turns the transcript, the screenshots and the notes into the Beautified document. The first run builds it from scratch; each later run adds what is new to the latest version.\nNeeds an AI: Claude Code, or a model through an API.': 'Превращает транскрипт, скриншоты и заметки в оформленный документ. Первый запуск собирает его с нуля; каждый следующий добавляет новое к последней версии.\nНужен ИИ: Claude Code или модель через API.',
        'Type the name, then press Enter or Save.': 'Введите имя, затем нажмите Enter или «Сохранить».',
        'Unloads the recognizer again; nothing is recorded.': 'Снова выгружает распознаватель; ничего не записывается.',
        'Update, full rebuild or the final version; Summary and Facts; the prompts and the AI (with an API model, also the layout).': 'Дополнить, полная пересборка или финальная версия; «Сводка» и «Факты»; промпты и ИИ (с моделью через API — ещё и как оформлять).',
        'Used for every session in this transcript. Open a session to use it for that one only.': 'Используется для всех сессий транскрипта. Откройте сессию, чтобы использовать только для неё.',
        'Uses the Claude Code installed on this computer. The best results: it sees the screenshots and can use your MCP servers.': 'Использует Claude Code, установленный на этом компьютере. Лучший результат: видит скриншоты и может использовать ваши MCP-серверы.',
        'Uses this provider through its API, with the model chosen below.': 'Использует провайдер через его API с моделью, выбранной ниже.',
        'Uses this provider through its API, with the model chosen below. It runs on this computer: no key needed.': 'Использует провайдер через его API с моделью, выбранной ниже. Работает на этом компьютере: ключ не нужен.',
        'Video or stream': 'Видео или поток',
        'Waiting for a free download slot.': 'Ожидает свободного слота для скачивания.',
        'Waiting for its turn: facts are extracted one at a time.': 'Ждёт своей очереди: факты извлекаются по одному за раз.',
        'Waiting for their turn: downloads wait for a free slot; transcription, Beautify and facts run one task at a time.': 'Ждут своей очереди: скачивания ждут свободного слота; распознавание, Beautify и факты идут по одной задаче за раз.',
        'Waiting to be placed in the transcript.': 'Ждёт размещения в транскрипте.',
        'Watches the capture area for a few seconds and frames the part that moves: the video.': 'Несколько секунд наблюдает за областью захвата и обводит рамкой движущуюся часть: видео.',
        'What a screenshot takes: the whole screen, an area you drag out, or one window.\n`⌃⇧S` and Snap capture it (while a video plays, they take its frame instead); `⌃⇧M` always takes the whole screen. Click to change.': 'Что попадает в скриншот: весь экран, выделенная область или одно окно.\n`⌃⇧S` и «Снимок» снимают выбранное (при воспроизведении видео — кадр видео вместо этого); `⌃⇧M` всегда снимает весь экран. Нажмите, чтобы сменить.',
        'What happened in the last run, which did not finish: every model call and tool call with timings.': 'Что происходило в последнем, не закончившемся запуске: каждый вызов модели и инструмента с указанием времени.',
        'What the AI should know about this transcript: who is who, the client, words it often mishears.\nSent with every Beautify and Ask request; corrections also guide live recognition.': 'Что ИИ должен знать об этом транскрипте: кто есть кто, клиент, слова, которые он часто неверно слышит.\nОтправляется с каждым запросом Beautify и «Спросить»; исправления также подсказывают распознаванию во время записи.',
        'What the model is doing, with timings (refresh to follow)': 'Что делает модель, с указанием времени (обновите, чтобы следить)',
        'What the picture seems to show, guessed by a small model; the number is how sure it is.': 'Предположительное содержание картинки — догадка маленькой модели; число — её уверенность.',
        'What the recognizer is doing: the speech collected so far, and the chunks being transcribed with their progress.': 'Что делает распознаватель: сколько речи собрано, какие фрагменты распознаются и с каким прогрессом.',
        'What you want to add or remember about this moment. It is shown in the transcript and in the Beautified document as a callout.': 'Что вы хотите добавить или запомнить об этом моменте. Это появится в транскрипте и в оформленном документе как выноска.',
        'When a recording stops, ask whether to build the final version right away.': 'Когда запись останавливается, спрашивать, собрать ли финальную версию сразу.',
        'Where Claude Code is installed from, in a new tab.': 'Откуда устанавливается Claude Code, в новой вкладке.',
        'Where the recognizer runs. An NVIDIA GPU (CUDA) is several times faster; it falls back to the CPU when CUDA does not load.': 'Где работает распознаватель. С видеокартой NVIDIA (CUDA) в разы быстрее; если CUDA не загрузится, используется CPU.',
        "Where the sound comes from: the microphone, one app's audio (a call, a browser), or an audio or video file.": 'Откуда идёт звук: микрофон, звук одного приложения (звонок, браузер) или аудио- либо видеофайл.',
        'Where transcription starts: seconds (90), M:SS (1:30) or H:MM:SS (0:01:30).': 'С чего начинается распознавание: секунды (90), М:СС (1:30) или Ч:ММ:СС (0:01:30).',
        'Where transcription stops, written the same way. Left empty: to the end of the file.': 'Где распознавание заканчивается, в том же формате. Пусто — до конца файла.',
        'Who said the selected text. Saved to the notes, so Beautify gives this line, and that voice, to the person.': 'Кто сказал выделенный текст. Сохраняется в заметки, чтобы Beautify приписал эту строку и этот голос этому человеку.',
        'Who said what, when and in what context, one card per fact. Click a person to see only their facts, a tag to see only facts that have it.\nThey come from the Beautify menu (Extract facts), and also go to the project knowledge: the other transcripts of the project read them.': 'Кто что сказал, когда и в каком контексте; по одной карточке на факт. Нажмите на человека, чтобы остались только его факты, на тег — только факты с ним.\nФакты приходят из меню «Оформить» («Извлечь факты») и также попадают в знания проекта: их читают другие транскрипты проекта.',
        'Without headphones the microphone hears the other side through the speakers too. That echo is recognized and dropped; headphones keep your own lines clean.': 'Без наушников микрофон слышит и собеседника через динамики. Эта утечка распознаётся и отбрасывается, а наушники держат ваши реплики чистыми.',
        'Your own comment on this moment: kept with the session, not in the notes, and put into the Beautified document as a callout.': 'Ваш комментарий к этому моменту: хранится вместе с сессией, а не в заметках, и попадает в оформленный документ как выноска.',
        'Your own comment on this moment: kept with the session, not in the notes, and put into the Beautified document as a callout.\nNeeds a session: record or open one first.': 'Ваш комментарий к этому моменту: хранится вместе с сессией, а не в заметках, и попадает в оформленный документ как выноска.\nНужна сессия: сначала начните запись или откройте существующую.',
        'Your own comment on what is being said right now. It is kept apart from the transcript and put into the Beautified document as a callout.\n`↵` adds it, `⇧↵` starts a new line, `esc` clears it.': 'Ваш собственный комментарий к тому, что говорится прямо сейчас. Он хранится отдельно от транскрипта и попадает в оформленный документ как выноска.\n`↵` добавляет его, `⇧↵` начинает новую строку, `esc` очищает.',
        'YouTube video': 'Видео на YouTube',
      },

      // Strings with numbers / names. Tried in order after an exact match fails; a capture group
      // that holds a name, file or quote is passed through untouched.
      patterns: [
        // A title that stands as a tooltip's heading, built with a number or a name
        [/^(\d+) task\(s\) in progress$/, (n) => `${n} ${pl(n, 'задача', 'задачи', 'задач')} в работе`],
        [/^Speaker (\d+), recognized by voice$/, 'Спикер $1, распознан по голосу'],
        [/^Speaker (\d+)$/, 'Спикер $1'],
        [/^Also recognize with (.+)$/, (s) => `Также распознавать: ${tr(s)}`],
        [/^The exact prompt sent for (v\d+)$/, 'Точный промпт для $1'],
        [/^What happened during (v\d+): every model call and tool call with timings$/, 'Что происходило в $1: каждый вызов модели и инструмента с указанием времени'],
        [/^Log of the last run \((v\d+), (.+)\)$/, (v, s) => `Лог последнего запуска (${v}, ${tr(s)})`],
        // The version heading "<title> · built <date>": the title is usually the AI's own, which is no string
        // of this table and stays as it is; without one, the page writes its own "Beautified transcript"
        [/^(.+) · built (.+)$/, (title, date) => `${tr(title)} · собрано ${date}`],
        [/^Extracted from the transcript “(.+)”$/, (name) => `Извлечено из транскрипта «${name}»`],
        // "Heard in: <meetings> (1.5 min) · no recording to listen to" on the Projects page: the names are
        // not translated, so the line reaches the translator as separate text nodes
        [/^\((\d+(?:\.\d+)?) (min|s)\)(,?)$/, (n, u, c) => `(${n} ${u === 'min' ? 'мин' : 'с'})${c}`],
        // voices
        [/^(\d+)m (\d\d)s$/, '$1 мин $2 с'],
        [/^(\d+(?:\.\d+)?) min$/, '$1 мин'],
        [/^\+(\d+) short$/, (n) => `+${n} ${pl(n, 'короткий', 'коротких', 'коротких')}`],
        [/^Beautify described roles, not people \((.+)\): roles are not added to the voice bank\. Click a speaker to give the real name\.$/, 'Beautify назвал роли, а не людей ($1): роли не попадают в банк голосов. Нажмите на спикера, чтобы указать настоящее имя.'],
        [/^(\d+) meetings?$/, (n) => cnt(n, 'встреча', 'встречи', 'встреч')],
        [/^(\d+)% confirmed$/, '$1% подтверждено'],
        [/^(\d+) (person|people)$/, (n) => cnt(n, 'человек', 'человека', 'человек')],
        [/^(\d+) samples$/, (n) => cnt(n, 'образец', 'образца', 'образцов')],
        [/^Imported: (\d+) added, (\d+) merged, (\d+) samples$/, (a, m, s) => `Импортировано: добавлено ${a}, слито ${m}, ${cnt(s, 'образец', 'образца', 'образцов')}`],
        // the Quality line and the thresholds of "Check quality" (Projects page): the check only shows the
        // thresholds it works out, the bank keeps its current ones (the page asks /api/voices/eval without
        // "save", see server.py)
        [/^(\d+)% of (\d+) known voices? recognized in meetings left out$/, (n, m) =>
          `${n}% из ${cnt(m, 'известного голоса', 'известных голосов', 'известных голосов')} распознано во встречах, не участвовавших в обучении`],
        [/^(\d+)% named with confidence$/, '$1% названы уверенно'],
        [/^Suggested thresholds \(only shown, not saved\): sure ≥ ([\d.]+), maybe ≥ ([\d.]+)$/,
          (s, m) => `Предложенные пороги (только показываются, но не сохраняются): уверенно ≥ ${s}, вероятно ≥ ${m}`],
        [/^Not enough confirmed meetings to calibrate yet \((\d+) of (\d+) trials\); using the default thresholds\.$/,
          (n, m) => `Мало подтверждённых встреч для подбора порогов (${n} из ${cnt(m, 'проверки', 'проверок', 'проверок')}); используются стандартные пороги`],
        [/^Thresholds: sure ≥ ([\d.]+) \(tuned on (\d+) tests?\)$/, (t, n) => `Пороги: уверенно ≥ ${t} (подобраны на ${cnt(n, 'проверке', 'проверках', 'проверках')})`],
        [/^Thresholds: sure ≥ ([\d.]+) \(defaults\)$/, 'Пороги: уверенно ≥ $1 (стандартные)'],
        [/^voice match ([\d.]+)$/, 'совпадение голоса $1'],
        [/^same person as Speaker (\d+)$/, 'тот же человек, что и Спикер $1'],
        [/^Only this line · (.+)$/, 'Только эта строка · $1'],
        [/^Condensing what was on screen \((\d+) images\)$/, (n) => `Сжимаю заметки о том, что было на экране (${cnt(n, 'картинка', 'картинки', 'картинок')})`],
        [/^Screen notes: (\d+) images → ([\d,]+) characters$/, (n, c) => `Заметки об экране: ${cnt(n, 'картинка', 'картинки', 'картинок')} → ${c} ${pl(Number(c.replace(/,/g, '')), 'символ', 'символа', 'символов')}`],
        // numbers with units
        [/^(\d+(?:\.\d+)?) s$/, '$1 с'],
        [/^Saved (v\d+-emb\.html) \((\d+(?:\.\d+)?) MB\)$/, 'Сохранено: $1 ($2 МБ)'],
        [/^Saved (.+) \((\d+(?:\.\d+)?) MB\)$/, 'Сохранено: $1 ($2 МБ)'],
        [/^(\d+)m (\d+)s$/, '$1 мин $2 с'],
        [/^(\d+)s$/, '$1 с'],
        [/^(\d+) min ago$/, '$1 мин назад'],
        [/^just now$/, 'только что'],
        [/^\/ (\d+) min$/, '/ $1 мин'],
        // counts
        [/^(\d+) sessions?$/, (n) => cnt(n, 'сессия', 'сессии', 'сессий')],
        [/^(\d+) lines?$/, (n) => cnt(n, 'строка', 'строки', 'строк')],
        [/^(\d+) screenshots?$/, (n) => cnt(n, 'скриншот', 'скриншота', 'скриншотов')],
        [/^(\d+) frames?$/, (n) => cnt(n, 'кадр', 'кадра', 'кадров')],
        // auto frames are not sent to the model: they are added to the document after the run
        [/^(\d+) frames? \(added after\)$/, (n) => `${cnt(n, 'кадр', 'кадра', 'кадров')} (добавляются после)`],
        [/^(\d+) turns?$/, (n) => cnt(n, 'реплика', 'реплики', 'реплик')],
        [/^(\d+) speakers?$/, (n) => cnt(n, 'спикер', 'спикера', 'спикеров')],
        [/^(\d+) speakers?: (.+)$/, (n, names) => `${cnt(n, 'спикер', 'спикера', 'спикеров')}: ${names}`],
        [/^(\d+) repeats?$/, (n) => cnt(n, 'повтор', 'повтора', 'повторов')],
        [/^(\d+) faces skipped$/, 'пропущено лиц: $1'],
        // downloads
        [/^Downloading (.+) \(first use\): (.+?)(?: of ~(.+))?$/, (l, d, tot) => `Загрузка ${l} (первый запуск): ${units(d)}${tot ? ` из ~${units(tot)}` : ''}`],
        [/^Could not download (.+?): (.+)$/, (l, e) => `Не удалось загрузить ${l}: ${tr(e)}`],
        [/^(.+) downloaded$/, '$1: загружено'],
        // A knowledge file just saved (Projects): its name ends in .md or .txt. Not any text that ends in
        // "saved": one with parts around " · " is translated part by part ("Recording finished · transcript
        // saved"), and a greedy rule here took the whole of it. The page accepts a name ending in .MD too.
        [/^(.+\.(?:md|txt)) saved$/i, '$1 сохранён'],
        [/^downloads (.+) on first use$/, (s) => `загрузит ${units(s)} при первом использовании`],
        // projects, sources, recorder
        [/^Project “(.+)” created$/, 'Проект «$1» создан'],
        [/^Transcript “(.+)” created$/, 'Транскрипт «$1» создан'],
        [/^(\d+) facts$/, (n) => cnt(n, 'факт', 'факта', 'фактов')],
        [/^Import (\d+) transcripts?$/, (n) => `Импорт: ${cnt(n, 'транскрипт', 'транскрипта', 'транскриптов')}`],
        [/^(\d+) transcripts? imported: Beautify \/ facts are queued in Batch$/, (n) =>
          `Импортировано транскриптов: ${n} — Beautify и факты поставлены в очередь в Batch`],
        [/^(\d+) transcripts? imported$/, (n) => `Импортировано транскриптов: ${n}`],
        [/^Transcripts with the same names exist elsewhere, so these stay hidden: ([\s\S]*)$/,
          'Транскрипты с такими же именами есть в других проектах, поэтому эти скрыты: $1'],
        [/^Importing (\d+) of (\d+)…$/, 'Импорт $1 из $2…'],
        [/^Nothing yet: (.+) from the Beautify menu\.$/, (a) => `Пока пусто: «${tr(a)}» в меню «Оформить».`],
        [/^(Summary|Facts) ready · (.+)$/, (k, r) => `${k === 'Summary' ? 'Сводка готова' : 'Факты готовы'} · ${r}`],
        [/^Remove “(.+)” from the list\?$/, 'Убрать «$1» из списка?'],
        [/^(\d+) transcripts?$/, (n) => cnt(n, 'транскрипт', 'транскрипта', 'транскриптов')],
        // the counters of the extraction and voice jobs on the Projects page ("Extracting facts · 2 of 5:")
        [/^(\d+) of (\d+)(:?)$/, '$1 из $2$3'],
        [/^(\d+) transcripts? extracted$/, (n) => `извлечено транскриптов: ${n}`],
        [/^(\d+) in this project$/, (n) => `в проекте: ${n}`],
        [/^Extract facts \((\d+)\)$/, 'Извлечь факты ($1)'],
        [/^(\d+) lines? added to the notes of the project “(.+)”$/, (n, f) => `${cnt(n, 'строка добавлена', 'строки добавлены', 'строк добавлено')} в заметки проекта «${f}»`],
        [/^The project “(.+)” already has these notes$/, 'В проекте «$1» эти заметки уже есть'],
        [/^\+ (Whisper|GigaAM|Parakeet)$/, '+ $1'],
        [/^extracted (.+)$/, 'извлечено $1'],
        [/^Transcript · (.+)$/, 'Транскрипт · $1'],
        [/^Uploading (.+)…$/, 'Загрузка $1…'],
        [/^(.+) is ready\. Press “Transcribe file”\.$/, '$1 готов. Нажмите «Распознать файл».'],
        [/^(.+) is ready\. Set the range if needed and press the red button\.$/,
          '$1 готов. При необходимости задайте диапазон и нажмите красную кнопку.'],
        [/^FILE (.+)$/, 'ФАЙЛ $1'],
        [/^(.+) \(not running\)$/, '$1 (не запущено)'],
        [/^(● )?All system audio \((.+)\)$/, (dot, dev) => `${dot || ''}Весь системный звук (${dev})`],
        [/^Phrase gap set to (.+) s, applies from the next phrase$/, 'Пауза фразы: $1 с, со следующей фразы'],
        [/^Speech ([\d.:]+(?: s)?)$/, (s) => `Речь ${units(s)}`],
        [/^sent after a (.+) s pause$/, 'отправка после паузы $1 с'],
        [/^goes to transcription after a (.+) s pause$/, 'уйдёт на распознавание после паузы $1 с'],
        [/^Transcribing ([\d.:]+(?: s)?)$/, (s) => `Распознаю ${units(s)}`],
        // the duration comes in two shapes: "45.0 s" / "1:20" (fmtSec) and "45s" / "1m 20s" (fmtSpeech)
        [/^Transcribing ((?:\d+m )?\d+s|[\d.:]+(?: s)?) of speech$/, (s) => `Распознаю ${units(dur(s))} речи`],
        [/^((?:\d+m )?\d+s|[\d.:]+(?: s)?) of speech$/, (s) => `${units(dur(s))} речи`],
        [/^(\d+) more queued \((.+)\)$/, (n, s) => `ещё ${n} в очереди (${units(s)})`],
        [/^(\d+) chunks? queued$/, (n) => `${cnt(n, 'фрагмент', 'фрагмента', 'фрагментов')} в очереди`],
        [/^#(\d+) in line$/, '№$1 в очереди'],
        [/^The recognizer's Python can't load its models: (.+)$/, (e) => `Python распознавателя не может загрузить модели: ${tr(e)}`],
        [/^Recognizer exited with code (-?\d+)$/, 'Распознаватель завершился с кодом $1'],
        [/^exit code (-?\d+)$/, 'код выхода $1'],
        // [^·]: the recognizer's step can come with a tail (" · the first start can take a minute"),
        // which the translator then takes part by part
        [/^Loading Whisper ([^·]+)$/, 'Загрузка Whisper $1'],
        [/^Auto-stop set to (\d+) min$/, 'Автостоп: $1 мин'],
        [/^Already recording for (\d+) min: pick a later auto-stop$/, 'Запись идёт уже $1 мин: выберите автостоп позже'],
        [/^Clustering (\d+) voice samples$/, (n) => `Кластеризация ${cnt(n, 'образца', 'образцов', 'образцов')} голоса`],
        [/^Labelling (\d+) speakers$/, (n) => `Разметка: ${cnt(n, 'спикер', 'спикера', 'спикеров')}`],
        [/^Loading ([^·]+)$/, 'Загрузка $1'],
        [/^Unknown engine: (.+)$/, 'Неизвестный движок: $1'],
        [/^Unknown source: (.+)$/, 'Неизвестный источник: $1'],
        [/^App audio needs audio_helper \((.+)\)$/, (h) => `Для звука приложений нужен audio_helper (${tr(h)})`],
        [/^audio_helper is missing \((.+)\)$/, (h) => `Нет audio_helper (${tr(h)})`],
        [/^Audio file not found: (.+)$/, 'Аудиофайл не найден: $1'],
        [/^Not an audio file this app can read: (.+)$/, 'Этот аудиофайл не поддерживается: $1'],
        [/^Can't read (.+?): (.+)$/, 'Не удалось прочитать $1: $2'],
        [/^CUDA is not usable \((.+)\); recognizing on the CPU$/, 'CUDA недоступна ($1); распознавание на CPU'],
        [/^picture filter is off: (.+)$/, 'фильтр кадров отключён: $1'],
        [/^screenshot text recognition is off: (.+)$/, (e) => `распознавание текста на скриншотах отключено: ${tr(e)}`],
        // "where: message" error toasts from the recognizer (main.py events "error")
        [/^(GPU|app audio|transcription|OCR|screenshots|audio_helper|frames): (.+)$/, (w, m) =>
          `${({ 'app audio': 'звук приложения', transcription: 'распознавание', screenshots: 'скриншоты', frames: 'кадры' })[w] || w}: ${tr(m)}`],
        // visibility
        [/^Hid (\d+) similar lines$/, 'Скрыто похожих строк: $1'],
        [/^Hid (.+) that look alike$/, (s) => `Скрыты похожие: ${s
          .replace(/(\d+) frames?/, (_, n) => cnt(n, 'кадр', 'кадра', 'кадров'))
          .replace(/(\d+) screenshots?/, (_, n) => cnt(n, 'скриншот', 'скриншота', 'скриншотов'))
          .replace(' and ', ' и ')}`],
        // transcript / frames
        [/^Auto frame #(\d+)$/, 'Автокадр №$1'],
        // The media player's status line: where it is now (with its tenth: "0:12.5"), and the range to
        // transcribe ("range 0:00 – end" in the recorder hint, "range 0:00–1:30" under the player)
        [/^paused at ([\d:.]+)$/, 'пауза на $1'],
        [/^playing ([\d:.]+)$/, 'играет $1'],
        [/^reading ([\d:.]+)$/, 'читает $1'],
        [/^range (.+) – (.+)$/, (a, b) => `диапазон ${a} – ${tr(b)}`],
        [/^range (.+)–(.+)$/, 'диапазон $1–$2'],
        // The label of a frame in the transcript is one text of parts around " · " ("on screen 1m 05s ·
        // shown 3× · still"): this takes the first part alone, and the translator takes the others.
        [/^on screen ([^·]+)$/, (d) => `на экране ${dur(d)}`],
        [/^shown (\d+)×$/, 'показан $1×'],
        [/^Beautified v(\d+)$/, 'Оформлено v$1'],
        // The visible count stands in its own <b> before this text ("<b>1</b> of 5 frames go to Beautify"): a verb
        // would have to agree with that count, which this text does not carry, so there is none.
        [/^of (\d+) frames go to Beautify$/, (n) => `из ${n} ${Number(n) % 10 === 1 && Number(n) % 100 !== 11 ? 'кадра' : 'кадров'} — в оформление`],
        [/^Shown (\d+) times$/, (n) => `Показан ${cnt(n, 'раз', 'раза', 'раз')}`],
        [/^Looks like a scrolled #(\d+)$/, 'Похоже на прокрученный №$1'],
        [/^Level 1 \(CLIP\) guess, (\d+)%$/, 'Догадка уровня 1 (CLIP), $1%'],
        [/^“(\d+) pointers?”$/, (n) => `«${cnt(n, 'указание', 'указания', 'указаний')}»`],
        [/^score (.+)$/, 'оценка $1'],
        [/^frame #(\d+)$/, 'кадр №$1'],
        [/^Shown ([\d:]+)–([\d:]+)$/, 'Показан $1–$2'],
        [/^(\d+)% different from the previous scene$/, 'отличается от предыдущей сцены на $1%'],
        [/^(\d+)% masked as moving \(webcam\)$/, '$1% замаскировано как движущееся (веб-камера)'],
        // The quotes after ": " are transcript text: kept as is.
        [/^(\d+) words spoken · (\d+) pointing phrases?(: [\s\S]*)?$/, (w, d, q) =>
          `произнесено слов: ${w} · ${cnt(d, 'указательная фраза', 'указательные фразы', 'указательных фраз')}${q || ''}`],
        // Beautify
        [/^Beautifying v(\d+)$/, 'Оформление v$1'],
        [/^⚠ v(\d+) failed$/, '⚠ v$1: ошибка'],
        [/^(.+) - click to set up$/, (p) => `${tr(p)} - нажмите, чтобы настроить`],
        [/^Extends v(.+) with new speech and screenshots$/, 'Дополняет v$1 новой речью и скриншотами'],
        [/^AI: (.+)$/, 'ИИ: $1'],
        [/^Beautified (.+) \(v(\d+)\)$/, 'Оформлено: $1 (v$2)'],
        [/^v(\d+) \(final\)$/, 'v$1 (финальная)'],
        [/^Beautify failed: ([\s\S]*)$/, (e) => `Оформление не удалось: ${tr(e)}`],
        // the two runs of the Beautify menu (Summary, Facts), failed with the server's reason
        [/^Generate only summary failed: ([\s\S]*)$/, (e) => `Не удалось сгенерировать сводку: ${tr(e)}`],
        [/^Extract facts failed: ([\s\S]*)$/, (e) => `Не удалось извлечь факты: ${tr(e)}`],
        [/^(\d+) KB generated$/, 'сгенерировано $1 КБ'],
        [/^of ([\d:]+–[\d:]+)$/, 'из $1'],
        [/^([\d:]+) to generate$/, 'генерация: $1'],
        [/^Beautify is not set up: (.+) \(Settings → AI\)$/, (p) => `Оформление не настроено: ${tr(p)} (Настройки → ИИ)`],
        [/^Chat is not set up: (.+) \(Settings → AI\)$/, (p) => `Чат не настроен: ${tr(p)} (Настройки → ИИ)`],
        [/^AI is not set up: (.+) \(Settings → AI\)$/, (p) => `ИИ не настроен: ${tr(p)} (Настройки → ИИ)`],
        // Beautify progress steps (server.py, claude_cli.py, beautify.py)
        [/^Writing the document with (.+)$/, 'Пишу документ с помощью $1'],
        [/^Writing the document · (.+) characters$/, 'Пишу документ · $1 симв.'],
        [/^Part (\d+)\/(\d+) (\(.+?\))( \(continuing\))? · (.+) characters$/,
          (k, n, range, cont, c) => `Часть ${k}/${n} ${range}${cont ? ' (продолжение)' : ''} · ${c} симв.`],
        [/^Header & footer( \(continuing\))? · (.+) characters$/,
          (cont, c) => `Шапка и подвал${cont ? ' (продолжение)' : ''} · ${c} симв.`],
        [/^Document( \(continuing\))? · (.+) characters$/, (cont, c) => `Документ${cont ? ' (продолжение)' : ''} · ${c} симв.`],
        [/^The model got stuck repeating itself \((.+) characters into the reply\); try again, or another model$/,
          'Модель зациклилась и повторяет один и тот же текст ($1 симв. ответа); запустите ещё раз или возьмите другую модель'],
        [/^Claude \((.*)\) started$/, 'Claude ($1) запущен'],
        [/^Reading previous version v(\d+)$/, 'Читаю предыдущую версию v$1'],
        [/^Looking at (.+)$/, 'Смотрю $1'],
        [/^Reading ([^·]+)$/, 'Читаю $1'],
        [/^Writing document \((.+) KB\)$/, 'Пишу документ ($1 КБ)'],
        [/^Editing document \(\+(.+) KB\)$/, 'Правлю документ (+$1 КБ)'],
        [/^Searching files: (.*)$/, 'Поиск по файлам: $1'],
        [/^Project knowledge \((.+?)\): ([\s\S]*)$/, 'Знания проекта ($1): $2'],
        [/^Project knowledge: (.+)$/, 'Знания проекта: $1'],
        [/^Using (.+)$/, 'Использую $1'],
        // chat
        [/^Chat needs AI set up: (.*)$/, (p) => `Для чата нужно настроить ИИ: ${tr(p)}`],
        // capture
        [/^(\d+) × (\d+) at (-?\d+), (-?\d+)$/, '$1 × $2, от точки $3, $4'],
        [/^\((\d+)% × (\d+)%(?:, (.+))?\)$/, (w, h, m) => `(${w}% × ${h}%${m ? ', ' + tr(m) : ''})`],
        // a paused video: the crop was found by its border alone (video_detect.py)
        [/^border \(paused\)$/, 'по рамке (видео на паузе)'],
        [/^Screenshots will capture: (.+)$/, (s) => `Скриншоты будут снимать: ${tr(s)}`],
        // settings / AI picker
        [/^✓ (.+) is ready$/, '✓ $1 готов'],
        [/^✓ Works(?: \(answered “([\s\S]*)”\))?(?: · (\d+) models available)?$/, (r, n) =>
          `✓ Работает${r != null ? ` (ответ: «${r}»)` : ''}${n ? ` · доступно моделей: ${n}` : ''}`],
        [/^✗ ([\s\S]+)$/, (e) => `✗ ${tr(e)}`],
        [/^Key saved \((.+)\)$/, 'Ключ сохранён ($1)'],
        [/^Saved: (.+) - type to replace$/, 'Сохранён: $1 - введите новый, чтобы заменить'],
        // the vision model chosen on its own (the "now" form first: it would fit the generic one too)
        [/^Auto: now (.+) · (.+)\. Describe sends the image to it\.$/,
          (p, m) => `Авто: сейчас ${p} · ${m}. «Описать» отправляет картинку этой модели.`],
        [/^Auto: (.+)$/, (p) => `Авто: ${tr(p)}`],
        [/^Saved, but: ([\s\S]*)$/, (p) => `Сохранено, но: ${tr(p)}`],
        [/^Add the (.+) API key$/, 'Добавьте API-ключ $1'],
        [/^Not found \(wrong model name or host\): ([\s\S]*)$/, 'Не найдено (неверное имя модели или хост): $1'],
        [/^Rate limit or quota exceeded: ([\s\S]*)$/, 'Превышен лимит запросов или квота: $1'],
        [/^(.+): expected a number$/, '$1: нужно число'],
        [/^Invalid name: (.+)$/, 'Недопустимое имя: $1'],
        [/^Unsupported file type (.+): use \.vtt, \.docx, \.txt, \.srt or \.md$/, 'Неподдерживаемый тип файла $1: используйте .vtt, .docx, .txt, .srt или .md'],
        // notes / external
        [/^Added (.+?)(?: · (\d+) speakers)?\. Beautify will use it\.$/, (f, n) =>
          `Добавлен ${f}${n ? ` · ${cnt(n, 'спикер', 'спикера', 'спикеров')}` : ''}. Он будет использован при оформлении.`],
        [/^Removed (.+)$/, 'Удалён $1'],
        [/^Quote · (.+)$/, 'Цитата · $1'],
        // the moment a comment is attached to, above the quoted text
        [/^On · (.+)$/, 'Момент · $1'],
        [/^Comment added at (.+)$/, 'Комментарий добавлен к моменту $1'],
        [/^Added to Notes: “([\s\S]*)” <-- (.+)$/, 'Добавлено в заметки: «$1» <-- $2'],
        [/^Added to Notes: “([\s\S]*)” → “([\s\S]*)”$/, 'Добавлено в заметки: «$1» → «$2»'],
      ],
    },
  };

  // ── Translator ───────────────────────────────────────────────────────────
  const LS_KEY = 'voicerec.lang';
  const LANGS = ['en', 'ru'];
  const norm = s => String(s).replace(/\s+/g, ' ').trim();

  function detectLang() {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (LANGS.includes(saved)) return saved;
    } catch (_) { /* storage blocked */ }
    const nav = (typeof navigator !== 'undefined' && (navigator.language || (navigator.languages || [])[0])) || '';
    return /^ru\b/i.test(nav) ? 'ru' : 'en';
  }

  let table = null;     // Map of normalized English → translation
  let patterns = [];
  const cache = new Map();

  function load(lang) {
    const d = I18N[lang];
    table = null; patterns = []; cache.clear();
    if (!d) return;
    table = new Map(Object.entries(d.strings).map(([k, v]) => [norm(k), v]));
    patterns = d.patterns || [];
  }

  // Exact string, then patterns. null when nothing matches.
  function lookup(key) {
    if (!table) return null;
    const hit = table.get(key);
    if (hit != null) return hit;
    for (const [re, rep] of patterns) {
      const m = re.exec(key);
      if (m) return typeof rep === 'function' ? rep(...m.slice(1)) : key.replace(re, rep);
    }
    return null;
  }

  // Translate one string; unknown strings come back unchanged. Strings built from parts
  // ("v3 · update · 5 min ago") are translated part by part around the " · " separators.
  function tr(str) {
    if (!table || str == null) return str;
    const key = norm(str);
    if (!key || !/[A-Za-z]/.test(key)) return str;
    if (cache.has(key)) { const c = cache.get(key); return c == null ? str : c; }
    let out = lookup(key);
    if (out == null && key.includes('·')) {
      const parts = key.split(/(\s*·\s*)/);
      let any = false;
      for (let i = 0; i < parts.length; i += 2) {
        const p = parts[i];
        if (!p || !/[A-Za-z]/.test(p)) continue;
        const r = lookup(p);
        if (r != null) { parts[i] = r; any = true; }
      }
      if (any) out = parts.join('');
    }
    if (cache.size > 4000) cache.clear();
    cache.set(key, out);
    return out == null ? str : out;
  }

  // Node (tests / tooling): expose the dictionary and a translator, nothing else.
  if (typeof module === 'object' && module.exports) {
    module.exports = { I18N, translator(lang) { load(lang); return tr; } };
  }
  if (typeof document === 'undefined') return;

  const lang = detectLang();
  load(lang);
  document.documentElement.lang = lang;
  window.i18n = { lang, langs: LANGS.slice(), t: s => (lang === 'en' ? s : tr(s)), setLang };

  function setLang(l) {
    if (!LANGS.includes(l)) return;
    try { localStorage.setItem(LS_KEY, l); } catch (_) { /* storage blocked */ }
    location.reload();
  }

  // ── What is never translated ─────────────────────────────────────────────
  // User data. A node inside one of these is left alone, unless it is inside a "chrome
  // island" (a UI label that app.js renders inside a data element).
  const DATA = [
    '[data-no-i18n]',
    '#transcript .row:not(.ghost-row) .body > p',   // recognized speech
    '#transcript .sel-quote',                         // selected text (its "Selected text" label is chrome)
    '.chunk-text:not(.muted)',                        // text being recognized
    '.shot-inline:not(.frame-inline) .lbl',           // screenshot file name ("Screenshot" label is chrome)
    '.shot-card .name',                               // screenshot file name
    '#chatLog .msg.user', '#chatLog .msg .md',        // chat messages (both sides)
    '#consoleLog',                                    // recognizer log
    '#notesPath',                                     // notes file path (the notes text is a <textarea> value)
    '.ext-name',                                      // external transcript file name
    '#projectMenu [data-p] .mi-title',                // transcript names
    '#folderMenu [data-f] .mi-title', '#folderName',  // project (folder) names
    '.pf-item-name', '.pf-h1', '.pm-name', '.pf-tname', '.pm-fchip', '.pm-title', '.pf-err .mono',
    '#folderSel option:not([value=""])', '.b-folder option', '.pf-job-main .mono',
    '#sumBody .md', '.facts-head h1', '.facts-overview', '.facts-topic', '.fact-head b', '.fact-meta',
    '.fact-ctx', '.fact-stmt', '.fact-q', '.fact-tags', '#factsBody > .md', '.ins-run .mono', '.ins-run.bad .ins-meta',
    '#winList .wo', '#winList .wt',                   // window owners / titles
    '#fixPop .orig', 'datalist',                      // selected transcript text, speaker names
    '#control .state-sub.mono',                       // recognizer error output
    '#control .state-sub > b', '.rec-hint > b',       // project / session names
    '.lb-head b',                                     // lightbox time
    '#bStatus #bStep, #bStatus.failed .s2',           // Beautify's step text, the error of a failed run (the finished line is UI)
  ].join(',');
  const CHROME = ['.sel-quote > .k', '.shot-inline .lbl > b', '.fact-ctx > .lbl'].join(',');
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'KBD', 'NOSCRIPT', 'IFRAME', 'SVG', 'svg']);

  // Mixed elements: only these known UI strings are translated, everything else there is data
  // (log lines, the OCR text, project / window / app / file names).
  const isArea = s => /^\d+ × \d+ at -?\d+, -?\d+$/.test(s);
  const RESTRICTED = [
    ['#lastLog', s => ['Connecting…', 'Connected', 'Disconnected from server - retrying…'].includes(s)],
    ['#lbOcr', s => ['Loading OCR text…', '(no text recognized)', 'OCR is not ready yet.', 'OCR is not available.'].includes(s)],
    ['#projectName', s => s === 'Choose…'],
    ['.pf-item-name', s => s === 'default'],
    ['#captureLabel, .pv-label', s => s === 'Full screen' || isArea(s)],
    ['#appSel', s => s === 'No apps with audio' || / \(not running\)$/.test(s) || /^(● )?All system audio/.test(s)],
    ['#fileSel', s => s === 'Upload another file…'],
  ];
  // Attributes whose value is data although the element itself is UI.
  const ATTR_DATA = '.ext-name, .ftag.hot, #aiClaudeRes, #notesPath, #bStatus';   // #bStatus: the error of a failed run

  // Inside a data container, and not in a UI label within it.
  function inData(el) {
    const d = el.closest(DATA);
    if (!d) return false;
    const c = el.closest(CHROME);
    return !(c && d.contains(c) && !d.matches('[data-no-i18n]'));
  }

  // 'skip' | 'normal' | 'lines' | allow-function
  function modeOf(el) {
    if (!el || SKIP_TAGS.has(el.tagName)) return 'skip';
    if (el.closest('pre, code, textarea, script, style, kbd')) return 'skip';
    if (inData(el)) return 'skip';
    for (const [sel, allow] of RESTRICTED) if (el.closest(sel)) return allow;
    // Frame lightbox info: UI lines, then "OCR:" and the screen text (data).
    if (el.closest('.lb-ocr')) return 'lines';
    return 'normal';
  }

  function translateLines(text) {
    const lines = text.split('\n');
    let changed = false;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim() === 'OCR:') break;
      const r = tr(lines[i]);
      if (r !== lines[i]) { lines[i] = r; changed = true; }
    }
    return changed ? lines.join('\n') : text;
  }

  // Keep the node's own leading / trailing whitespace; drop it before punctuation
  // that Russian attaches to the previous word (", чтобы …").
  function wrap(orig, core, out) {
    const lead = orig.match(/^\s*/)[0], trail = orig.match(/\s*$/)[0];
    return (/^[,.;:)]/.test(out) ? '' : lead) + out + trail;
  }

  const seenText = new WeakMap();   // text node → value we last wrote / checked
  function trText(node) {
    const v = node.nodeValue;
    if (!v || seenText.get(node) === v || !/[A-Za-z]/.test(v)) return;
    seenText.set(node, v);
    const mode = modeOf(node.parentElement);
    if (mode === 'skip') return;
    const core = v.trim();
    let out;
    if (mode === 'lines') out = translateLines(v);
    else if (typeof mode === 'function') out = mode(norm(core)) ? wrap(v, core, tr(core)) : v;
    else out = wrap(v, core, tr(core));
    if (out !== v) { seenText.set(node, out); node.nodeValue = out; }
  }

  // data-tip: a control's tooltip (tooltip.js), translated where it stands like title.
  const ATTRS = ['title', 'data-tip', 'placeholder', 'aria-label', 'alt', 'data-q'];
  const seenAttr = new WeakMap();   // element → {attr: value}
  function trAttr(el, name) {
    const v = el.getAttribute(name);
    if (!v || !/[A-Za-z]/.test(v)) return;
    let seen = seenAttr.get(el);
    if (!seen) seenAttr.set(el, (seen = {}));
    if (seen[name] === v) return;
    seen[name] = v;
    // data-tip is text the app wrote for the user (tooltip.js), so it is translated wherever it
    // stands; any other attribute of a data zone is data, and stays as it is.
    if (name !== 'data-tip' && (el.matches(ATTR_DATA) || inData(el))) return;
    if (name === 'value' && !(el.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type))) return;
    const out = tr(v);
    if (out !== v) { seen[name] = out; el.setAttribute(name, out); }
  }

  const ATTR_SEL = ATTRS.map(a => `[${a}]`).join(',') + ',input[type=button],input[type=submit],input[type=reset]';
  function translateTree(root) {
    if (root.nodeType === 3) { trText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) trText(n);
    const els = root.querySelectorAll ? [...root.querySelectorAll(ATTR_SEL)] : [];
    if (root.nodeType === 1 && root.matches(ATTR_SEL)) els.push(root);
    for (const el of els) {
      for (const a of ATTRS) if (el.hasAttribute(a)) trAttr(el, a);
      if (el.tagName === 'INPUT' && el.hasAttribute('value')) trAttr(el, 'value');
    }
  }

  // ── Language toggle (EN | RU) in the top bar ─────────────────────────────
  function addToggle() {
    const bar = document.querySelector('.top-actions');
    if (!bar || bar.querySelector('.lang-seg')) return;
    const seg = document.createElement('div');
    seg.className = 'seg lang-seg';
    seg.setAttribute('data-no-i18n', '');
    seg.title = lang === 'ru' ? 'Язык интерфейса' : 'Interface language';
    // Its tooltip says the same in the language chosen (the switch itself is never translated).
    seg.setAttribute('data-tip', lang === 'ru' ? 'Язык интерфейса: английский или русский. Выбор запоминается.' : 'The interface language: English or Russian. The choice is remembered.');
    seg.style.cssText = 'padding:1px';
    seg.innerHTML = LANGS.map(l => `<button type="button" data-lang="${l}" class="${l === lang ? 'on' : ''}" style="padding:3px 8px;font-size:12px">${l.toUpperCase()}</button>`).join('');
    seg.addEventListener('click', e => {
      const b = e.target.closest('[data-lang]');
      if (b && b.dataset.lang !== lang) setLang(b.dataset.lang);
    });
    bar.insertBefore(seg, document.getElementById('themeBtn') || bar.firstChild);
  }

  function start() {
    addToggle();
    if (lang === 'en' || !table) return;

    // Native dialogs are not DOM: translate their message.
    const wrapDialog = name => {
      const orig = window[name];
      if (typeof orig !== 'function') return;
      window[name] = function (msg, ...rest) { return orig.call(window, msg == null ? msg : tr(String(msg)), ...rest); };
    };
    ['alert', 'confirm', 'prompt'].forEach(wrapDialog);

    translateTree(document.body);
    const obs = new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === 'characterData') trText(m.target);
        else if (m.type === 'attributes') trAttr(m.target, m.attributeName);
        else m.addedNodes.forEach(translateTree);
      }
      obs.takeRecords();   // drop the records of our own edits
    });
    obs.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS.concat('value'),
    });
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
