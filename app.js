const $ = id => document.getElementById(id);
const catalog = $('catalog');
const detail = $('detail');
const practice = $('practice');
const intro = document.querySelector('.intro');
const title = 'MedLab — учебная лаборатория';
const plural = new Intl.PluralRules('ru');
let attempt;

function countLabel(count, forms) {
  return `${count} ${forms[plural.select(count)]}`;
}

function symbol(subject) {
  return `<span class="symbol ${subject.color}"><svg viewBox="0 0 24 24" aria-hidden="true">${subject.icon}</svg></span>`;
}

function renderCatalog() {
  const query = $('search').value.trim().toLocaleLowerCase('ru');
  const found = subjects.filter(subject =>
    [subject.name, subject.description].some(text => text.toLocaleLowerCase('ru').includes(query))
  );
  $('grid').innerHTML = found.map(subject => {
    const count = quizzes[subject.id]?.length ?? 0;
    const label = countLabel(count, {one: 'тема', few: 'темы', many: 'тем'});
    return `
      <a class="subject-card" href="#${subject.id}">
        ${symbol(subject)}
        <h3>${subject.name}</h3>
        <p>${subject.description}</p>
        <div class="card-bottom"><span>${label}</span><span class="arrow" aria-hidden="true">↗</span></div>
      </a>`;
  }).join('');
  $('empty').hidden = found.length !== 0;
}

function renderSubject(subject) {
  $('subject').innerHTML = `${symbol(subject)}<h1 tabindex="-1">${subject.name}</h1><p>${subject.description}</p>`;
  const topics = quizzes[subject.id];
  $('topics').innerHTML = topics?.length ? `
    <div class="topics">
      <h2>Темы для подготовки</h2>
      <div class="grid">${topics.map(topic => `
        <a class="subject-card topic-card" href="#${subject.id}/${topic.id}">
          <h3>${topic.title}</h3>
          <p>${topic.description}</p>
          <div class="card-bottom">
            <span>${countLabel(topic.questions.length, {one: 'задание', few: 'задания', many: 'заданий'})}</span>
            <span class="arrow" aria-hidden="true">↗</span>
          </div>
        </a>`).join('')}</div>
    </div>` : `
    <div class="placeholder">
      <h2>Темы для подготовки</h2>
      <p>Для этой дисциплины пока нет заданий.</p>
    </div>`;
}

function route(event) {
  const [subjectId, topicId, ...rest] = location.hash.slice(1).split('/');
  const subject = subjects.find(item => item.id === subjectId);
  const topic = rest.length ? undefined : quizzes[subject?.id]?.find(item => item.id === topicId);
  const showCatalog = !subject;
  attempt = undefined;
  intro.hidden = catalog.hidden = !showCatalog;
  detail.hidden = showCatalog || Boolean(topic);
  practice.hidden = !topic;
  document.title = topic ? `${topic.title} — MedLab` : subject ? `${subject.name} — MedLab` : title;

  if (topic) {
    attempt = {subject, topic, answers: [], index: 0};
    renderQuestion();
  } else if (subject) {
    renderSubject(subject);
    if (event) $('subject').querySelector('h1').focus({preventScroll: true});
  } else if (event) {
    catalog.querySelector('h2').focus({preventScroll: true});
  }
  window.scrollTo(0, 0);
}

function practiceHeader(subject, topic) {
  return `
    <a class="back" href="#${subject.id}">← ${subject.name}</a>
    <h1>${topic.title}</h1>`;
}

function renderQuestion() {
  const {subject, topic, answers, index} = attempt;
  const question = topic.questions[index];
  const total = topic.questions.length;
  const selected = answers[index];
  practice.innerHTML = `
    ${practiceHeader(subject, topic)}
    <div class="practice-card">
      <div class="progress-label">Задание ${index + 1} из ${total}</div>
      <progress value="${index + 1}" max="${total}" aria-label="Номер задания"></progress>
      <form id="answer-form">
        <fieldset>
          <legend tabindex="-1">${question.prompt}</legend>
          ${question.options.map((option, choice) => `
            <label class="answer-option">
              <input type="radio" name="answer" value="${choice}" ${selected === choice ? 'checked' : ''} required>
              <span>${option}</span>
            </label>`).join('')}
        </fieldset>
        <div class="practice-actions">
          ${index > 0 ? '<button id="previous" class="secondary-button" type="button">Назад</button>' : ''}
          <button class="primary-button" type="submit">${index + 1 === total ? 'Показать результат' : 'Далее'}</button>
        </div>
      </form>
    </div>`;
  const form = $('answer-form');
  form.addEventListener('change', event => {
    answers[index] = Number(event.target.value);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const answer = new FormData(form).get('answer');
    if (answer === null) return;
    answers[index] = Number(answer);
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
  practice.innerHTML = `
    ${practiceHeader(subject, topic)}
    <div class="practice-card result-card">
      <h2 tabindex="-1">Результат</h2>
      <p class="score">${score} <span>из ${total}</span></p>
      <p>Правильные ответы · ${Math.round(score / total * 100)}%</p>
      <div class="practice-actions">
        <button id="restart" class="primary-button" type="button">Пройти ещё раз</button>
        <a class="secondary-button" href="#${subject.id}">К другим темам</a>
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
            <p>Твой ответ: ${question.options[answers[index]]}</p>
            ${correct ? '' : `<p>Правильный ответ: <strong>${question.options[question.correct]}</strong></p>`}
            <p>${question.explanation}</p>
          </li>`;
      }).join('')}</ol>
      <a class="source" href="${topic.source}">Учебный источник · OpenStax ↗</a>
    </div>`;
  $('restart').addEventListener('click', () => {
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
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#14181e' : '#f6f7fa';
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

$('search').addEventListener('input', renderCatalog);
$('theme').addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});
window.addEventListener('hashchange', route);
setTheme(theme);
renderCatalog();
route();