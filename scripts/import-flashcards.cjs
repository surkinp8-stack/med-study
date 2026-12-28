const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');

const manifestStart = '\n// BEGIN FLASHCARD IMPORTS\nconst flashcardImports = ';
const manifestEnd = ';\n// END FLASHCARD IMPORTS\n';
const progressStart = '<!-- BEGIN FLASHCARD TOTALS -->';
const progressEnd = '<!-- END FLASHCARD TOTALS -->';
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const read = (root, file) => fs.readFileSync(path.join(root, file), 'utf8');
const hash = text => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');

function loadSite(root, {cardSource, localStorage} = {}) {
  const context = vm.createContext({
    localStorage,
    matchMedia: () => ({addEventListener() {}}),
    document: {addEventListener() {}},
    window: {addEventListener() {}}
  });
  for (const [, file] of read(root, 'index.html').matchAll(/<script defer src="([^?"]+)/g)) {
    if (file === 'app.js') break;
    const source = file === 'flashcard-data.js' && cardSource !== undefined ? cardSource : read(root, file);
    vm.runInContext(source, context, {filename: file});
  }
  return context;
}

function readManifest(source) {
  source = source.replace(/\r\n/g, '\n');
  const start = source.indexOf(manifestStart);
  const end = source.indexOf(manifestEnd, start + manifestStart.length);
  if (start < 0 || end < 0) throw new Error('В flashcard-data.js не найден раздел импортированных партий.');
  return JSON.parse(source.slice(start + manifestStart.length, end));
}

function catalog(context) {
  const rows = vm.runInContext(`
    [...bioTopics.flatMap(({id, title, numbers}) => numbers.filter(n => bioAnswers[n]).map(n => ({
      subject: 'biochemistry',
      topic: id === 't1' ? 'amino-acids-proteins' : id,
      title,
      route: bioBase + 'q' + n
    }))),
    ...subjects.filter(subject => subject.id !== 'biochemistry').flatMap(subject =>
      (theoryLessons[subject.id] ?? []).filter(lesson => isExamLesson(subject, lesson)).flatMap(lesson =>
        lesson.sections.filter(section => section.status === 'Ответ готов').map(section => ({
          subject: subject.id,
          topic: lesson.id,
          title: lesson.title,
          route: '#' + subject.id + '/theory/' + lesson.id + '/' + section.id,
          id: subject.id + '/' + lesson.id + '/' + section.id
        }))))]
      .map(row => ({...row, studyKey: questionStudyKey(row.route)}))
  `, context);
  return new Map(rows.map(row => [row.route, row]));
}

function requireField(condition, message) {
  if (!condition) throw new Error(message);
}

function validateBatch(input, questionsByRoute) {
  const {subject, topic, title, questions} = input ?? {};
  requireField(typeof subject === 'string' && slug.test(subject) && typeof topic === 'string' && slug.test(topic),
    'Поля subject и topic должны содержать ID из каталога.');
  requireField(typeof title === 'string' && title.trim() && Array.isArray(questions) && questions.length,
    'Укажите title и непустой массив questions.');
  const questionIds = new Set();
  const routes = new Set();
  return {subject, topic, title, questions: questions.map(question => {
    const {id, route, studyKey, cards} = question ?? {};
    const expected = questionsByRoute.get(route);
    requireField(expected && expected.subject === subject && expected.topic === topic,
      'Маршрут готового вопроса не найден в теме: ' + route);
    requireField(title === expected.title, 'Заголовок темы в каталоге: ' + expected.title);
    requireField(studyKey === expected.studyKey, 'Ключ изученности для ' + route + ': ' + expected.studyKey);
    const prefix = subject + '/' + topic + '/';
    requireField(typeof id === 'string' && id.startsWith(prefix) && slug.test(id.slice(prefix.length))
      && (!expected.id || id === expected.id), 'Некорректный ID вопроса: ' + id);
    requireField(!questionIds.has(id) && !routes.has(route), 'Дубликат вопроса: ' + id + ' (' + route + ')');
    questionIds.add(id);
    routes.add(route);
    requireField(Array.isArray(cards) && cards.length, 'Нет карточек для ' + id);
    const slugs = new Set();
    return {id, route, studyKey, cards: cards.map(card => {
      const {slug: cardSlug, front, back} = card ?? {};
      requireField(typeof cardSlug === 'string' && slug.test(cardSlug)
        && typeof front === 'string' && front.trim() && typeof back === 'string' && back.trim(),
      'Укажите slug, front и back для карточки вопроса ' + id);
      requireField(!slugs.has(cardSlug), 'Дубликат карточки: ' + id + '/' + cardSlug);
      slugs.add(cardSlug);
      return {slug: cardSlug, front, back};
    })};
  })};
}

function planImport(root, input) {
  const source = read(root, 'flashcard-data.js').replace(/\r\n/g, '\n');
  const index = read(root, 'index.html');
  const progress = read(root, 'PROGRESS.md');
  const imports = readManifest(source);
  const context = loadSite(root, {cardSource: source.slice(0, source.indexOf(manifestStart))});
  const ready = catalog(context);
  const [legacyCount, legacyRoutes] = vm.runInContext('[flashcardData.length, Object.entries(flashcardTheory)]', context);
  const byId = new Map(legacyRoutes);
  const routes = new Set(byId.values());
  let cardCount = legacyCount;
  function collect(batch) {
    for (const {id, route, cards} of batch.questions) {
      requireField(!byId.has(id) && !routes.has(route), 'Вопрос уже импортирован: ' + id + ' (' + route + ')');
      byId.set(id, route);
      routes.add(route);
      cardCount += cards.length;
    }
  }
  const batches = imports.map(batch => validateBatch(batch, ready));
  batches.forEach(collect);
  const batch = validateBatch(input, ready);
  const repeated = batches.some(saved => JSON.stringify(saved) === JSON.stringify(batch));
  if (!repeated) {
    collect(batch);
    batches.push(batch);
  }

  const nextSource = source.slice(0, source.indexOf(manifestStart)) + manifestStart + JSON.stringify(batches, null, 2)
    + source.slice(source.indexOf(manifestEnd));
  const versionPattern = /(<script defer src="flashcard-data\.js\?v=)[^"]+("><\/script>)/;
  requireField(versionPattern.test(index), 'В index.html не найдена версия flashcard-data.js.');
  const versionedIndex = index.replace(versionPattern, (_, start, end) => start + hash(nextSource).slice(0, 12) + end);
  const totalsStart = progress.indexOf(progressStart);
  const totalsEnd = progress.indexOf(progressEnd);
  requireField(totalsStart >= 0 && totalsEnd > totalsStart, 'В PROGRESS.md не найден раздел счётчиков карточек.');
  const newline = progress.includes('\r\n') ? '\r\n' : '\n';
  const totals = [
    progressStart,
    '- Подготовлено карточек — ' + cardCount + '. Покрытие — ' + routes.size + ' из ' + ready.size + ' вопросов MedLab.',
    progressEnd
  ].join(newline);
  const nextProgress = progress.slice(0, totalsStart) + totals + progress.slice(totalsEnd + progressEnd.length);
  const outputs = {'flashcard-data.js': nextSource, 'index.html': versionedIndex, 'PROGRESS.md': nextProgress};
  const changes = Object.entries(outputs).filter(([file, value]) => read(root, file).replace(/\r\n/g, '\n') !== value.replace(/\r\n/g, '\n'));
  return {changes, repeated, cards: cardCount, covered: routes.size, ready: ready.size};
}

function main(args) {
  const dryRun = args[0] === '--dry-run';
  const files = dryRun ? args.slice(1) : args;
  requireField(files.length === 1 && !files[0].startsWith('-'),
    'Использование: node scripts/import-flashcards.cjs [--dry-run] <партия.json>');
  const root = path.join(__dirname, '..');
  const batch = JSON.parse(fs.readFileSync(files[0], 'utf8').replace(/^\uFEFF/, ''));
  const lock = path.join(root, '.flashcard-import.lock');
  // Serialize writes. An exact re-run also finishes cache and progress updates after an interrupted import.
  if (!dryRun) fs.mkdirSync(lock);
  try {
    const {changes, repeated, cards, covered, ready} = planImport(root, batch);
    if (!dryRun) {
      for (const [file, value] of changes) {
        const destination = path.join(root, file);
        const temporary = path.join(lock, file);
        try {
          fs.writeFileSync(temporary, value);
          fs.renameSync(temporary, destination);
        } finally {
          fs.rmSync(temporary, {force: true});
        }
      }
    }
    const result = repeated ? 'Партия уже импортирована' : dryRun ? 'Партия прошла проверку' : 'Партия импортирована';
    console.log(result + '. Карточек: ' + cards + '. Вопросов: ' + covered + '/' + ready + '.');
  } finally {
    if (!dryRun) fs.rmdirSync(lock);
  }
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = {catalog, loadSite, planImport, readManifest};
