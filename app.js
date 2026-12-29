const $ = id => document.getElementById(id);
const catalog = $('catalog');
const preparation = $('preparation');
const favorites = $('favorites');
const globalSearch = $('global-search');
const detail = $('detail');
const practice = $('practice');
const tests = $('tests');
const theory = $('theory');
const simulation = $('simulation');
const flashcards = $('flashcards');
const dashboard = $('dashboard');
const practical = $('practical');
const smartStudy = $('smart-study');
const knowledge = $('knowledge');
const mistakes = $('mistakes');
const intro = document.querySelector('.intro');
const title = 'MedLab — учебная лаборатория';
const plural = new Intl.PluralRules('ru');
let attempt;
let stopSimulation;
let stopFlashcards;

function countLabel(count, forms) {
  return `${count} ${forms[plural.select(count)]}`;
}

function symbol(subject) {
  return `<span class="symbol ${subject.color}"><svg viewBox="0 0 24 24" aria-hidden="true">${subject.icon}</svg></span>`;
}

function overview(subject) {
  if (subject.id === 'biochemistry') {
    return {topics: bioTopics.length, ready: bioNumbers.filter(number => bioAnswers[number]).length, total: bioNumbers.length};
  }
  const lessons = theoryLessons[subject.id] ?? [];
  const questions = lessons.filter(lesson => isExamLesson(subject, lesson)).flatMap(lesson => lesson.sections);
  return {topics: lessons.length, ready: questions.filter(question => question.status === 'Ответ готов').length, total: questions.length};
}

const subjectOverview = new Map(subjects.map(subject => [subject.id, overview(subject)]));

function renderHome() {
  const counts = [...subjectOverview.values()].filter(item => item.total);
  const ready = counts.reduce((sum, item) => sum + item.ready, 0);
  const total = counts.reduce((sum, item) => sum + item.total, 0);
  $('home-stat').innerHTML = `<strong>${ready}<span> / ${total}</span></strong>
    <span>Готовых ответов · ${countLabel(counts.length, {one: 'дисциплина', few: 'дисциплины', many: 'дисциплин'})}</span>`;

  const graph = theoryGraphs.action;
  const [min, max] = graph.yRange;
  const x = time => 28 + time / graph.xMax * 276;
  const y = potential => 120 - (potential - min) / (max - min) * 112;
  $('feature-graph').innerHTML = `<path class="feature-axis" d="M28 14v106h276"/>
    ${graph.guides.map(({value, label}) => `<path class="feature-guide" d="M28 ${y(value)}h276"/>
      <text x="21" y="${y(value) + 4}" text-anchor="end">${label}</text>`).join('')}
    <text x="28" y="12">мВ</text><text x="304" y="138" text-anchor="end">${graph.xLabel}</text>
    <polyline class="feature-curve" points="${graph.curve.map(([time, value]) => `${x(time)},${y(value)}`).join(' ')}"/>`;
}

function renderCatalog() {
  const row = subject => {
    const {topics, ready, total} = subjectOverview.get(subject.id);
    return `<a class="subject-row" href="#${subject.id}">
      ${symbol(subject)}<span class="subject-label"><strong>${subject.name}</strong><span>${total ? countLabel(topics, {one:'тема',few:'темы',many:'тем'}) : 'Будущий раздел'}</span></span>
      <span class="subject-count">${total ? `<strong>${ready} / ${total}</strong><span>ответов готово</span>` : '<span>В подготовке</span>'}</span>
      <span class="arrow" aria-hidden="true">→</span></a>`;
  };
  $('grid').innerHTML=subjects.filter(s=>subjectOverview.get(s.id).total).map(row).join('');
  $('coming-grid').innerHTML=subjects.filter(s=>!subjectOverview.get(s.id).total).map(row).join('');
  $('empty').hidden=true;
  intro.hidden=catalog.hidden;
}

function renderSubject(subject) {
  const module = simulations[subject.id];
  const topics = navSubjectTopics(subject.id);
  const {ready, total} = subjectOverview.get(subject.id);
  const studied = topics.reduce((sum,t)=>sum+t.questionRoutes.filter(questionStudied).length,0);
  $('subject').innerHTML = `${symbol(subject)}<h1 tabindex="-1">${subject.name}</h1><p>${subject.description}</p>
    <p class="subject-meta">${total ? `Ответы: ${ready} / ${total} · Изучено: ${studied} · Тем: ${topics.length}` : 'Теория готовится'}</p>`;
  if(!topics.length){ $('topics').innerHTML='<div class="placeholder">Учебные материалы для этой дисциплины ещё готовятся.</div>';return; }
  $('topics').innerHTML = `<div class="nav-subject-tools">
    <a href="#cards/${subject.id}"><span class="eyebrow">Повторение</span><strong>Карточки предмета</strong><span>→</span></a>
    <a href="#${subject.id}/tests"><span class="eyebrow">Самопроверка</span><strong>Все тесты предмета</strong><span>→</span></a>
    ${subject.id === 'dentistry' ? `<a href="#dentistry/practical"><span class="eyebrow">Практика ЧГУ</span><strong>Практические задания</strong><span>154 задания →</span></a>` : ''}
    ${module ? `<a href="#${subject.id}/${module.id}"><span class="eyebrow">Симуляция</span><strong>${module.title}</strong><span>→</span></a>` : ''}
  </div><div class="section-head nav-topic-heading"><h2>Темы</h2><label class="search"><input id="topic-filter" type="search" placeholder="Найти тему" aria-label="Найти тему"></label></div><div id="nav-topic-list" class="nav-topic-list"></div>`;
  const list=$('nav-topic-list'),input=$('topic-filter');
  const render=()=>{const query=navNormalize(input.value);const rows=topics.filter(t=>navNormalize(t.title).includes(query));list.innerHTML=rows.length?rows.map(t=>{const done=t.questionRoutes.filter(questionStudied).length;return `<article class="nav-topic-row"><div class="nav-topic-number">${String(t.number).padStart(2,'0')}</div><div class="nav-topic-copy"><a class="nav-topic-title" href="${t.route}">${dashboardEscape(t.title)}</a><small>Вопросы: ${done} / ${t.questionRoutes.length} изучено</small>${dashboardMeter(done,t.questionRoutes.length,'Изучено')}</div><div class="nav-topic-actions"><a class="primary-button" href="${t.route}">Теория</a>${t.cardLink?`<a class="secondary-button" href="${t.cardLink}">Карточки</a>`:''}${t.testLink?`<a class="secondary-button" href="${t.testLink}">Тест</a>`:''}<a class="nav-map-link" href="#knowledge/${subject.id}/${t.route.split('/').pop()}" aria-label="Связи темы на карте" title="Связи темы на карте">Карта ↗</a></div></article>`}).join(''):'<p class="placeholder">Темы не найдены.</p>';};
  input.addEventListener('input',render);render();
}

function renderTests(subject) {
  if (!subject) {
    tests.innerHTML = `<h1 tabindex="-1">Тесты</h1><a class="secondary-button" href="#mistakes">Работа над ошибками (${mistakeCounts().open}) →</a><div class="subject-list">${subjects.filter(item => quizzes[item.id]?.length).map(item => `
      <a class="subject-row" href="#${item.id}/tests">${symbol(item)}
        <span class="subject-label"><strong>${item.name}</strong>
          <span>${countLabel(quizzes[item.id].length, {one: 'тест', few: 'теста', many: 'тестов'})}</span>
        </span><span class="arrow" aria-hidden="true">→</span>
      </a>`).join('')}</div>`;
    return;
  }
  const topics = quizzes[subject.id] ?? [];
  const themed = topics.filter(topic => topic.examTopic);
  const original = topics.filter(topic => !topic.examTopic);
  const cards = entries => entries.map(topic => `
    <a class="subject-card topic-card" href="#${subject.id}/tests/${topic.id}">
      <h3>${topic.title}</h3><p>${topic.description}</p>
      <div class="card-bottom"><span>${countLabel(topic.questions.length, {one: 'задание', few: 'задания', many: 'заданий'})}</span><span class="arrow" aria-hidden="true">↗</span></div>
    </a>`).join('');
  tests.innerHTML = `
    <a class="back" href="#${subject.id}">← ${subject.name}</a>
    <h1 tabindex="-1">Тесты</h1>
    <a class="secondary-button" href="#mistakes">Работа над ошибками →</a>
    ${topics?.length ? `
      <div class="topics">
        ${themed.length ? `<h2>По экзаменационным темам</h2><div class="grid">${cards(themed)}</div>` : ''}
        ${original.length ? `<h2>${themed.length ? 'Дополнительные тесты' : 'Тематические тесты'}</h2><div class="grid">${cards(original)}</div>` : ''}
      </div>` : `
      <div class="placeholder"><p>Для этой дисциплины пока нет тестов.</p></div>`}
  `;
}

function mountFlow(container) {
  const frame = document.createElement('iframe');
  frame.title = 'Радиус и кровоток — закон Пуазейля';
  frame.style.cssText = 'display:block;width:100%;height:850px;border:0';
  frame.src = 'flow.html?v=7d4bf08f00c4';
  container.append(frame);
  return () => frame.remove();
}

simulations.physiology = {
  id: 'flow-simulation',
  title: 'Радиус и кровоток',
  description: 'Меняй радиус сосуда и наблюдай за кровотоком и сопротивлением.',
  caption: 'Закон Пуазейля',
  mount(container) {
    container.innerHTML = `
      <a class="back" href="#simulations">Все симуляции</a>
      <h1 tabindex="-1">Радиус и кровоток</h1>
      <div data-flow></div>
      <a class="back" href="#physiology/theory/cardiovascular/hemodynamics">К вопросу по гемодинамике</a>`;
    return mountFlow(container.querySelector('[data-flow]'));
  }
};

const simulationCatalog = {
  title: 'Симуляции',
  mount(container) {
    container.innerHTML = `<h1 tabindex="-1">Симуляции</h1>
      <div class="grid">${Object.entries(simulations).map(([id, item]) => `
        <a class="subject-card simulation-card" href="#${id}/${item.id}">
          <span class="material-type">${subjects.find(subject => subject.id === id).name}</span>
          <h3>${item.title}</h3><p>${item.description}</p>
          <span class="card-bottom">${item.caption}</span>
        </a>`).join('')}</div>`;
  }
};

function route(event) {
  const [first, second, third, fourth, ...extra] = location.hash.slice(1).split('/');
  const showPreparation = first === 'prepare' && !second;
  const showFavorites = first === 'favorites' && !second;
  const showGlobalSearch = first === 'search' && !extra.length;
  const showFlashcards = first === 'cards' && fourth === undefined;
  const showDashboard = location.hash === '#dashboard';
  const showMistakes = first === 'mistakes' && !second;
  const showMistakeReview = first === 'mistakes' && second === 'review' && !fourth && (!third || subjects.some(s=>s.id===third && quizzes[s.id]?.length));
  const showKnowledge = first === 'knowledge' && !fourth && (!second || (Object.hasOwn(examQuizTopics,second) && examQuizTopics[second].some(t=>t.id===third)));
  const showSmartStudy = first === 'study' && !third && (!second || Object.hasOwn(smartDurations,Number(second)));
  const practicalMode = third || 'skills';
  const practicalNumber = fourth === undefined ? undefined : Number(fourth);
  const showPractical = first === 'dentistry' && second === 'practical' && !extra.length && Object.hasOwn(practicalData, practicalMode) && (fourth === undefined || (Number.isInteger(practicalNumber) && practicalNumber > 0 && practicalNumber <= practicalData[practicalMode].length));
  const questionId = [first, third, fourth].join('/');
  const theoryAlias = second === 'theory' && fourth && !extra.length && Object.hasOwn(flashcardTheory, questionId)
    ? flashcardTheory[questionId] : location.hash;
  const [subjectId, sectionId, testId, ...rest] = theoryAlias.slice(1).split('/');
  const subject = subjects.find(item => item.id === subjectId);
  const module = location.hash === '#simulations' ? simulationCatalog : simulations[subject?.id];
  const showSimulation = module === simulationCatalog || Boolean(module && sectionId === module.id && !testId);
  const showTests = location.hash === '#tests' || Boolean(subject && sectionId === 'tests' && !testId);
  const theoryLesson = sectionId === 'theory' && rest.length <= 1
    ? theoryLessons[subject?.id]?.find(item => item.id === testId)
      ?? (subject?.id === 'biochemistry' && testId ? bioPage(testId) : undefined)
      ?? (subject?.id === 'microbiology' ? microbiologyLessons.find(item => item.id === testId) : undefined)
      ?? (subject?.id === 'physiology' ? physiologyExamLessons.find(item => item.legacyIds.includes(testId)) : undefined)
    : undefined;
  const question = rest.length === 1 && theoryLesson?.sections?.find(section => section.id === rest[0]);
  const lesson = !rest.length || question ? theoryLesson : undefined;
  const showTheory = Boolean(lesson);
  const topicId = sectionId === 'tests' ? testId : !testId ? sectionId : undefined;
  const topic = rest.length ? undefined : quizzes[subject?.id]?.find(item => item.id === topicId);
  const showCatalog = !subjectId;
  const showDetail = subject && !sectionId;
  const showError = !(showCatalog || showDetail || showPreparation || showFavorites || showGlobalSearch || showFlashcards || showDashboard || showMistakes || showMistakeReview || showKnowledge || showSmartStudy || showPractical || showTheory || showSimulation || showTests || topic);
  const activeSection = showGlobalSearch ? '' : showDashboard || showKnowledge ? 'dashboard' : showPreparation || showFavorites || showSmartStudy || showFlashcards || showTests || topic || showMistakes || showMistakeReview || showPractical ? 'prepare' : showSimulation ? 'simulation' : 'theory';
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (!showError && link.dataset.nav === activeSection) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  attempt = undefined;
  stopSimulation?.();
  stopSimulation = undefined;
  stopFlashcards?.();
  stopFlashcards = undefined;

  catalog.hidden = !showCatalog;
  intro.hidden = !showCatalog;
  preparation.hidden = !showPreparation;
  favorites.hidden = !showFavorites;
  globalSearch.hidden = !showGlobalSearch;
  $('search').value=showGlobalSearch ? navSafeDecode(second) : '';
  detail.hidden = !showDetail;
  $('route-error').hidden = !showError;
  practice.hidden = !(topic || showMistakeReview);
  tests.hidden = !showTests;
  simulation.hidden = !showSimulation;
  theory.hidden = !showTheory;

  dashboard.hidden = !showDashboard;
  practical.hidden = !showPractical;
  smartStudy.hidden = !showSmartStudy;
  knowledge.hidden = !showKnowledge;
  mistakes.hidden = !showMistakes;
  flashcards.hidden = !showFlashcards;
  if (showPreparation) {
    document.title = 'Подготовка — MedLab';renderPreparation(preparation);preparation.querySelector('h1').focus({preventScroll:true});
  } else if (showFavorites) {
    document.title = 'Избранное — MedLab';renderFavorites(favorites);favorites.querySelector('h1').focus({preventScroll:true});
  } else if (showGlobalSearch) {
    document.title = 'Поиск — MedLab';renderGlobalSearch(globalSearch,navSafeDecode(second),third,fourth);globalSearch.querySelector('h1').focus({preventScroll:true});
  } else if (showDashboard) {
    document.title = 'Мой прогресс — MedLab';
    renderDashboard();
    dashboard.querySelector('h1').focus({preventScroll: true});
  } else if (showMistakes) {
    document.title = 'Работа над ошибками — MedLab';
    renderMistakes(mistakes);
    mistakes.querySelector('h1').focus({preventScroll:true});
  } else if (showMistakeReview) {
    document.title = 'Повторение ошибок — MedLab';
    const reviewQuestions = mistakeReviewQuestions(third || '');
    if (!reviewQuestions.length) {
      practice.innerHTML='<a class="back" href="#mistakes">← Работа над ошибками</a><h1 tabindex="-1">Нет открытых ошибок</h1><p>Здесь появятся вопросы с неверными ответами после прохождения тестов.</p><a class="primary-button" href="#tests">К тестам</a>';
      practice.querySelector('h1').focus({preventScroll:true});
    } else {
      attempt={subject:subjects.find(s=>s.id===third)||subjects[0],topic:{id:'mistakes',title:'Повторение ошибок',questions:reviewQuestions},answers:[],index:0,errorReview:true};
      renderQuestion();
    }
  } else if (showKnowledge) {
    document.title = 'Карта знаний — MedLab';
    renderKnowledge(knowledge,second,third);
    knowledge.querySelector('h1').focus({preventScroll:true});
  } else if (showSmartStudy) {
    document.title = 'План на сегодня — MedLab';
    renderSmartStudy(smartStudy,smartMinutes(second));
    smartStudy.querySelector('h1').focus({preventScroll: true});
  } else if (showPractical) {
    document.title = 'Практическая подготовка — MedLab';
    renderPractical(practical, practicalMode, practicalNumber);
    practical.querySelector('h1').focus({preventScroll: true});
  } else if (showFlashcards) {
    document.title = 'Карточки — MedLab';
    stopFlashcards = mountFlashcards(flashcards, second, third);
  } else if (showTheory) {
    document.title = `${question?.title ?? lesson.title} — MedLab`;
    renderTheory(subject, lesson, question);
    const flow = theory.querySelector('[data-flow]');
    if (flow) stopSimulation = mountFlow(flow);
    theory.querySelectorAll('[data-study-question]').forEach(updateStudyControls);
    if(question || (subject.id==='biochemistry' && /^q\d+$/.test(lesson.id))) navMountQuestionBookmark(theory,question ? theoryQuestionUrl(subject,lesson,question) : bioBase+lesson.id);
    const heading = question ? $(`theory-section-${question.id}`) : theory.querySelector('h1');
    heading.focus({preventScroll: true});
  } else if (showSimulation) {
    document.title = `${module.title} — MedLab`;
    stopSimulation = module.mount(simulation, subject);
    simulation.querySelector('h1').focus({preventScroll: true});
  } else if (topic) {
    document.title = `${topic.title} — MedLab`;
    attempt = {subject, topic, answers: [], index: 0};
    renderQuestion();
  } else if (showTests) {
    document.title = subject ? `Тесты · ${subject.name} — MedLab` : 'Тесты — MedLab';
    renderTests(subject);
    tests.querySelector('h1').focus({preventScroll: true});
  } else if (showError) {
    document.title = 'Страница не найдена — MedLab';
    $('route-error').querySelector('h1').focus({preventScroll: true});
  } else if (showDetail) {
    document.title = `${subject.name} — MedLab`;
    renderSubject(subject);
    if (event) $('subject').querySelector('h1').focus({preventScroll: true});
  } else {
    document.title = title;navRenderResume();
    if (event) (intro.hidden ? $('catalog-heading') : intro.querySelector('h1')).focus({preventScroll: true});
  }
  window.scrollTo(0, 0);
}

theory.addEventListener('click', event => {
  const button = event.target.closest('.study-controls button');
  if (!button) return;
  const controls = button.closest('[data-study-question]');
  const url = controls.dataset.studyQuestion;
  setQuestionStudied(url, !questionStudied(url));
  if (questionStudied(url)) dashboardRecordActivity('study', url);
  updateStudyControls(controls);
});

window.addEventListener('storage', event => {
  if (!dashboard.hidden && (isStudyStorageKey(event.key) || event.key === flashcardKey || event.key?.startsWith(dashboardPrefix))) renderDashboard();
  if (!smartStudy.hidden && (isStudyStorageKey(event.key)||event.key===flashcardKey||event.key?.startsWith(dashboardPrefix))) renderSmartStudy(smartStudy,smartMinutes(location.hash.split('/')[1]));
  if (!knowledge.hidden && (isStudyStorageKey(event.key)||event.key===flashcardKey||event.key?.startsWith(dashboardPrefix))) { const [,subject,topic]=location.hash.slice(1).split('/'); renderKnowledge(knowledge,subject,topic); }
  if (!mistakes.hidden && (event.key===null||event.key?.startsWith(dashboardPrefix+mistakePrefix))) renderMistakes(mistakes);
  if (!theory.hidden && isStudyStorageKey(event.key)) {
    theory.querySelectorAll('[data-study-question]').forEach(updateStudyControls);
  }
});

function practiceHeader(subject, topic) {
  if (attempt?.errorReview) return '<a class="back" href="#mistakes">← Работа над ошибками</a><h1>Повторение ошибок</h1>';
  const exam = subject.id === 'physiology';
  const lesson = topic.theoryId ? {id: topic.theoryId} : theoryLessons[subject.id]?.find(item => exam ? item.legacyIds.includes(topic.id) : item.id === topic.id);
  return `
    <a class="back" href="#${subject.id}/tests">← Тесты · ${subject.name}</a>
    ${lesson ? `<a class="back practice-theory" href="#${subject.id}/theory/${lesson.id}">${topic.examTopic || exam ? 'К экзаменационным вопросам' : 'К теории'}</a>` : ''}
    <h1>${topic.title}</h1>`;
}

function renderQuestion() {
  const {subject, topic, answers, index} = attempt;
  const question = topic.questions[index];
  const total = topic.questions.length;
  const selected = answers[index];
  const answered = Number.isInteger(selected);
  const isCorrect = answered && selected === question.correct;
  practice.innerHTML = `
    ${practiceHeader(subject, topic)}
    <div class="practice-card">
      <div class="progress-label">Задание ${index + 1} из ${total}</div>
      <progress value="${index + 1}" max="${total}" aria-label="Номер задания"></progress>
      <form id="answer-form">
        <fieldset>
          <legend tabindex="-1">${question.prompt}</legend>
          ${question.figure ?? ''}
          ${question.options.map((option, choice) => `
            <label class="answer-option${answered && choice === question.correct ? ' is-correct' : ''}${answered && choice === selected && !isCorrect ? ' is-incorrect' : ''}">
              <input type="radio" name="answer" value="${choice}" ${selected === choice ? 'checked' : ''} ${answered ? 'disabled' : 'required'}>
              <span>${option}${answered && choice === question.correct ? ' <span class="answer-badge">✓ Верно</span>' : answered && choice === selected ? ' <span class="answer-badge">✗ Ошибка</span>' : ''}</span>
            </label>`).join('')}
        </fieldset>
        ${answered ? `<section id="quiz-feedback" class="quiz-feedback ${isCorrect ? 'is-correct' : 'is-incorrect'}" role="status" tabindex="-1">
          <p class="quiz-verdict">${isCorrect ? '✓ Верно!' : '✗ Неверно'}</p>
          ${isCorrect ? '' : `<p>Правильный ответ: <strong>${question.options[question.correct]}</strong></p>`}
          <p>${question.explanation}</p>
          ${question.sourceRoute ? `<a class="source" href="${question.sourceRoute}">Повторить этот вопрос →</a>` : ''}
        </section>` : ''}
        <div class="practice-actions">
          ${index > 0 ? '<button id="previous" class="secondary-button" type="button">Назад</button>' : ''}
          <button class="primary-button" type="submit" ${answered ? '' : 'disabled'}>${index + 1 === total ? 'Показать результат' : 'Далее'}</button>
        </div>
      </form>
    </div>`;
  const form = $('answer-form');
  form.addEventListener('change', event => {
    if (answered || event.target.name !== 'answer') return;
    const choice = Number(event.target.value);
    if (!Number.isInteger(choice) || choice < 0 || choice >= question.options.length) return;
    answers[index] = choice;
    mistakeRecordAnswer(attempt.errorReview ? question.mistakeSubject : subject.id,question,choice);
    renderQuestion();
    $('quiz-feedback')?.focus({preventScroll: true});
    $('quiz-feedback')?.scrollIntoView({block: 'nearest'});
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!Number.isInteger(answers[index])) return;
    attempt.index += 1;
    if (attempt.index === total) renderResult();
    else renderQuestion();
  });
  $('previous')?.addEventListener('click', () => {
    attempt.index -= 1;
    renderQuestion();
  });
  focusPractice(form.querySelector('legend'));
}

function renderResult() {
  const {subject, topic, answers} = attempt;
  const total = topic.questions.length;
  const score = topic.questions.filter((question, index) => question.correct === answers[index]).length;
  if (!attempt.errorReview) dashboardSaveTest(attempt, score, total);
  practice.innerHTML = `
    ${practiceHeader(subject, topic)}
    <div class="practice-card result-card">
      <h2 tabindex="-1">Результат</h2>
      <p class="score">${score} <span>из ${total}</span></p>
      <p>Правильные ответы · ${Math.round(score / total * 100)}%</p>
      <a class="source" href="#dashboard">Мой прогресс →</a>
      <a class="source" href="#mistakes">Работа над ошибками →</a>
      <div class="practice-actions">
        <button id="restart" class="primary-button" type="button">${attempt.errorReview ? 'К оставшимся ошибкам' : 'Пройти ещё раз'}</button>
        <a class="secondary-button" href="${attempt.errorReview ? '#mistakes' : `#${subject.id}/tests`}">${attempt.errorReview?'Тетрадь ошибок':'К другим тестам'}</a>
      </div>
    </div>
    <div class="review">
      <h2>Разбор ответов</h2>
      <ol>${topic.questions.map((question, index) => {
        const correct = answers[index] === question.correct;
        return `
          <li class="review-item">
            <p class="review-status ${correct ? 'correct' : 'incorrect'}">${correct ? 'Верно' : 'Ошибка'}</p>
            <h3>${question.prompt}</h3>
            ${question.figure ?? ''}
            <p>Твой ответ: ${question.options[answers[index]]}</p>
            ${correct ? '' : `<p>Правильный ответ: <strong>${question.options[question.correct]}</strong></p>`}
            <p>${question.explanation}</p>
            ${question.sourceRoute ? `<a class="source" href="${question.sourceRoute}">Повторить этот вопрос →</a>` : ''}
          </li>`;
      }).join('')}</ol>
      ${attempt.errorReview?'':`<a class="source" href="${topic.source}">Учебный источник · ${topic.sourceLabel ?? 'OpenStax'} ↗</a>`}
    </div>`;
  $('restart').addEventListener('click', () => {
    if (attempt.errorReview) {location.hash='#mistakes';return;}
    attempt = {subject, topic, answers: [], index: 0};
    renderQuestion();
  });
  focusPractice(practice.querySelector('.result-card h2'));
}

function focusPractice(heading) {
  window.scrollTo(0, 0);
  heading.focus();
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('theme').setAttribute('aria-pressed', String(theme === 'dark'));
  if (!theory.hidden) drawTheoryGraphs(theory);
  try {
    localStorage.setItem('medlab-theme', theme);
  } catch {
    // The theme still works for the current page when storage is unavailable.
  }
}

let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
try {
  const savedTheme = localStorage.getItem('medlab-theme');
  if (savedTheme === 'dark' || savedTheme === 'light') theme = savedTheme;
} catch {
  // Keep the system preference when storage is unavailable.
}

$('search-form').addEventListener('submit', event => {
  event.preventDefault();
  const query=$('search').value.trim();
  const target='#search'+(query?'/'+encodeURIComponent(query):'');
  if(location.hash===target) globalSearch.querySelector('#global-query')?.focus();
  else location.hash=target;
});
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  $('main').focus();
});
document.querySelectorAll('.brand, [data-nav="theory"]').forEach(link => {
  link.addEventListener('click', () => {
    $('search').value = '';
    renderCatalog();
  });
});
$('theme').addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});
window.addEventListener('hashchange', route);
setTheme(theme);
renderHome();
renderCatalog();
route();
