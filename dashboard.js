/* Personal study dashboard. Existing theory and flashcard storage remain authoritative. */
const dashboardPrefix = 'medlab.dashboard.v1/';
const dashboardMemory = new Map();
let dashboardStorageFailed = false;

function dashboardRead(key, fallback) {
  try {
    const raw = localStorage.getItem(dashboardPrefix + key);
    if (raw !== null) {
      const value = JSON.parse(raw);
      return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback;
    }
  } catch { dashboardStorageFailed = true; }
  return dashboardMemory.get(key) ?? fallback;
}

function dashboardWrite(key, value) {
  dashboardMemory.set(key, value);
  try { localStorage.setItem(dashboardPrefix + key, JSON.stringify(value)); }
  catch { dashboardStorageFailed = true; }
}

function dashboardRecordActivity(kind, route, now = Date.now()) {
  const key = 'day/' + flashcardDay(now);
  const old = dashboardRead(key, {});
  const studied = Array.isArray(old.studied) ? old.studied.filter(x => typeof x === 'string') : [];
  const reviews = Number.isSafeInteger(old.reviews) && old.reviews >= 0 ? old.reviews : 0;
  if (kind === 'study' && !studied.includes(route)) studied.push(route);
  dashboardWrite(key, {studied, reviews: reviews + (kind === 'card' ? 1 : 0)});
}

function dashboardSaveTest(attempt, score, total, now = Date.now()) {
  if (attempt.dashboardSaved || !Number.isSafeInteger(score) || !Number.isSafeInteger(total) || total < 1 || score < 0 || score > total) return;
  attempt.dashboardSaved = true;
  const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : now + '-' + Math.random().toString(36).slice(2);
  dashboardWrite('test/' + id, {subject: attempt.subject.id, topic: attempt.topic.id, score, total, time: now});
}

function dashboardAttempts() {
  const keys = new Set([...dashboardMemory.keys()].filter(k => k.startsWith('test/')));
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(dashboardPrefix + 'test/')) keys.add(key.slice(dashboardPrefix.length));
    }
  } catch { dashboardStorageFailed = true; }
  return [...keys].map(key => dashboardRead(key, null)).filter(row =>
    row && typeof row.subject === 'string' && typeof row.topic === 'string' &&
    Number.isSafeInteger(row.score) && Number.isSafeInteger(row.total) && row.total > 0 &&
    row.score >= 0 && row.score <= row.total && Number.isFinite(row.time) && row.time >= 0 && row.time <= 8.64e15 &&
    Object.hasOwn(quizzes, row.subject) && Array.isArray(quizzes[row.subject]) && quizzes[row.subject].some(q => q.id === row.topic)
  ).sort((a, b) => b.time - a.time);
}

function dashboardStats(now = Date.now()) {
  const attempts = dashboardAttempts();
  const flash = loadFlashcardProgress();
  const rows = subjects.map(subject => {
    const entries = Object.entries(flashcardTheory).filter(([id]) => id.startsWith(subject.id + '/'));
    const cards = flashcardData.filter(c => c.subject === subject.id);
    const studied = entries.filter(([, route]) => questionStudied(route));
    const unlocked = studiedFlashcards(cards);
    const completed = cards.filter(c => Number.isSafeInteger(flash.cards[c.id]?.reviews) && flash.cards[c.id].reviews > 0);
    const queue = flashcardQueue(unlocked, flash, now).counts;
    const topicQuizzes = (quizzes[subject.id] ?? []).filter(q => q.examTopic);
    const scores = attempts.filter(a => a.subject === subject.id);
    const tested = new Set(scores.filter(a => topicQuizzes.some(q => q.id === a.topic)).map(a => a.topic)).size;
    return {subject, theoryTotal: entries.length, studied: studied.length, next: entries.find(([, route]) => !questionStudied(route))?.[1],
      cardsTotal: cards.length, unlocked: unlocked.length, reviewed: completed.length,
      due: queue.due, fresh: queue.fresh, today: queue.today,
      cardReviews: completed.reduce((n, c) => n + flash.cards[c.id].reviews, 0),
      testsTotal: topicQuizzes.length, tested, scores};
  }).filter(row => row.theoryTotal || row.cardsTotal || row.testsTotal);
  const count = key => rows.reduce((sum, row) => sum + row[key], 0);
  const totalAnswers = attempts.reduce((sum, row) => sum + row.total, 0);
  const correctAnswers = attempts.reduce((sum, row) => sum + row.score, 0);
  const recentByTopic = new Map();
  for (const row of attempts) {
    const key = row.subject + '/' + row.topic;
    if (!recentByTopic.has(key)) recentByTopic.set(key, row);
  }
  const weak = [...recentByTopic.values()].filter(row => row.score / row.total < 0.7)
    .sort((a, b) => a.score / a.total - b.score / b.total || b.time - a.time).slice(0, 3);
  const days = Array.from({length: 7}, (_, i) => {
    const offset = i - 6, day = flashcardDay(now, offset);
    const data = dashboardRead('day/' + day, {});
    const study = Array.isArray(data.studied) ? new Set(data.studied.filter(x => typeof x === 'string')).size : 0;
    const review = Number.isSafeInteger(data.reviews) && data.reviews >= 0 ? data.reviews : 0;
    return {day, study, review, tests: attempts.filter(row => flashcardDay(row.time) === day).length};
  });
  const marked = new Set([...Object.values(flashcardTheory)].filter(questionStudied));
  // The card scheduler knows the exact number of reviews today, even before this dashboard was installed.
  const cardsToday = flashcardData.reduce((sum, card) => {
    const rec = flash.cards[card.id];
    return sum + (rec?.reviewDay === flashcardDay(now) && Number.isSafeInteger(rec.reviewsToday) ? rec.reviewsToday : 0);
  }, 0);
  days[6].review = Math.max(days[6].review, cardsToday);
  return {rows, attempts, weak, days, theoryTotal: count('theoryTotal'), studied: marked.size,
    cardsTotal: count('cardsTotal'), reviewed: count('reviewed'), unlocked: count('unlocked'),
    due: count('due'), fresh: count('fresh'), reviews: count('cardReviews'), today: cardsToday,
    testsTotal: count('testsTotal'), tested: count('tested'), correctAnswers, totalAnswers,
    accuracy: totalAnswers ? Math.round(correctAnswers / totalAnswers * 100) : null};
}

function dashboardPercent(value, total) {
  return total ? Math.max(0, Math.min(100, Math.round(value / total * 100))) : 0;
}

function dashboardEscape(text) {
  return String(text).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}

function dashboardMeter(value, total, label) {
  const percent = dashboardPercent(value, total);
  return `<div class="dash-meter" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="--pct:${percent}%"></span></div>`;
}

function dashboardTestRow(row, weak = false) {
  const item = quizzes[row.subject].find(q => q.id === row.topic);
  const subject = subjects.find(s => s.id === row.subject);
  const percent = dashboardPercent(row.score, row.total);
  const date = new Intl.DateTimeFormat('ru', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}).format(row.time);
  return `<a class="dash-result" href="#${dashboardEscape(row.subject)}/tests/${dashboardEscape(row.topic)}">
    <span class="dash-result-title"><strong>${dashboardEscape(item.title)}</strong><small>${dashboardEscape(subject.name)} · ${dashboardEscape(date)}</small></span>
    <span class="dash-result-score${percent < 70 ? ' dash-low' : ''}"><strong>${percent}%</strong><small>${row.score}/${row.total}</small></span>
    <span class="arrow" aria-hidden="true">→</span>
  </a>`;
}

function renderDashboard() {
  const stats = dashboardStats();
  const percent = dashboardPercent(stats.studied, stats.theoryTotal);
  const next = stats.rows.find(r => r.next);
  const due = [...stats.rows].sort((a,b) => b.due - a.due || b.fresh - a.fresh)[0];
  const cardsLink = '#cards' + (due?.due || due?.fresh ? '/' + due.subject.id : '');
  const dayMax = Math.max(1, ...stats.days.map(d => d.study + d.review + d.tests));
  const dayLabel = day => new Intl.DateTimeFormat('ru', {weekday:'short', day:'numeric'}).format(new Date(day+'T12:00:00'));
  const storageNote = dashboardStorageFailed || flashcardStorageUnavailable
    ? 'Хранилище недоступно. Новая статистика может сохраниться только до закрытия страницы.'
    : 'Прогресс сохранён в этом браузере. Синхронизация между устройствами пока не подключена.';
  $('dashboard').innerHTML = `
    <div class="dash-heading"><div><p class="eyebrow">MEDLAB · ЛИЧНЫЙ КАБИНЕТ</p><h1 tabindex="-1">Мой прогресс</h1><p>Здесь видно, сколько ты уже освоил и что стоит повторить.</p></div><div class="dash-private">● Локальный прогресс</div></div>
    <section class="dash-hero" aria-label="Общий прогресс">
      <div class="dash-hero-copy"><span class="dash-kicker">ТЕОРИЯ · ${stats.rows.length} ДИСЦИПЛИН</span><h2>${stats.studied} <span>из ${stats.theoryTotal}</span></h2><p>вопросов отмечено изученными</p>
        <div class="dash-hero-actions"><a class="dash-cta" href="#study">Начать подготовку <span aria-hidden="true">→</span></a><a class="dash-hero-link" href="${next?.next || cardsLink}">${next ? 'Продолжить теорию' : 'Повторить карточки'}</a></div>
      </div>
      <div class="dash-ring" style="--pct:${percent}%" role="img" aria-label="Изучено ${percent}% теории"><div><strong>${percent}%</strong><span>изучено</span></div></div>
    </section>
    <div class="dash-metrics">
      <a class="dash-tile" href="${cardsLink}"><span class="dash-tile-label">Карточки к повторению <span aria-hidden="true">↗</span></span><strong>${stats.due}</strong><small>${stats.fresh} новых доступны · ${stats.today} оценок сегодня</small></a>
      <a class="dash-tile" href="#cards"><span class="dash-tile-label">Карточки с оценкой <span aria-hidden="true">↗</span></span><strong>${stats.reviewed}<sub> / ${stats.cardsTotal}</sub></strong>${dashboardMeter(stats.reviewed,stats.cardsTotal,'Карточки с оценкой')}<small>${stats.reviews} оценок за всё время</small></a>
      <a class="dash-tile" href="#tests"><span class="dash-tile-label">Темы с пройденным тестом <span aria-hidden="true">↗</span></span><strong>${stats.tested}<sub> / ${stats.testsTotal}</sub></strong>${dashboardMeter(stats.tested,stats.testsTotal,'Темы с пройденным тестом')}<small>${stats.attempts.length} завершённых попыток</small></a>
      <div class="dash-tile"><span class="dash-tile-label">Точность тестов</span><strong>${stats.accuracy === null ? '—' : stats.accuracy+'%'}</strong><small>${stats.totalAnswers ? stats.correctAnswers+' из '+stats.totalAnswers+' ответов верно' : 'Появится после первого теста'}</small></div>
    </div>
    <div class="dash-columns">
      <section class="dash-panel"><div class="dash-section-title"><div><p class="eyebrow">ОБЗОР</p><h2>По дисциплинам</h2></div><a class="dash-text-link" href="#knowledge">Карта знаний →</a></div>
        <div class="dash-subjects">${stats.rows.map(r => `<a href="#${r.subject.id}" class="dash-subject">${symbol(r.subject)}<div class="dash-subject-main"><strong>${dashboardEscape(r.subject.name)}</strong><span>Теория · ${r.studied}/${r.theoryTotal}</span>${dashboardMeter(r.studied,r.theoryTotal,'Теория '+r.subject.name)}<small>Карточки ${r.reviewed}/${r.cardsTotal} · Тесты ${r.tested}/${r.testsTotal}</small></div><span class="dash-subject-percent">${dashboardPercent(r.studied,r.theoryTotal)}%</span></a>`).join('')}</div>
      </section>
      <section class="dash-panel"><div class="dash-section-title"><div><p class="eyebrow">ПОСЛЕДНИЕ 7 ДНЕЙ</p><h2>Учебная активность</h2></div></div>
        <div class="dash-chart" role="group" aria-label="Активность за последние 7 дней">
          ${stats.days.map((d,i)=>`<div class="dash-day${i===6?' dash-today':''}" title="${dashboardEscape(dayLabel(d.day))}: теория ${d.study}, карточки ${d.review}, тесты ${d.tests}"><span class="dash-day-value">${d.study+d.review+d.tests||'·'}</span><div class="dash-bar-track"><div class="dash-bar-stack" style="--height:${Math.max((d.study+d.review+d.tests)/dayMax*100, (d.study+d.review+d.tests)?4:0)}%" aria-label="${d.study} отметок, ${d.review} оценок, ${d.tests} тестов"><i style="flex:${d.study}" class="dash-bar-study"></i><i style="flex:${d.review}" class="dash-bar-review"></i><i style="flex:${d.tests}" class="dash-bar-test"></i></div></div><small>${dashboardEscape(dayLabel(d.day))}</small></div>`).join('')}
        </div>
        <div class="dash-legend"><span><i class="dash-bar-study"></i> Теория</span><span><i class="dash-bar-review"></i> Карточки</span><span><i class="dash-bar-test"></i> Тесты</span></div>
        <p class="dash-note">История активности накапливается с появления кабинета. Ранее отмеченная теория и карточки учтены в общих показателях.</p>
      </section>
    </div>
    <div class="dash-columns dash-results-columns">
      <section class="dash-panel"><div class="dash-section-title"><div><p class="eyebrow">САМОПРОВЕРКА</p><h2>Последние тесты</h2></div><a href="#tests" class="dash-text-link">Все темы →</a></div>
        ${stats.attempts.length ? stats.attempts.slice(0,6).map(row=>dashboardTestRow(row)).join('') : '<div class="dash-empty"><span aria-hidden="true">◎</span><strong>Твоя история начнётся здесь</strong><p>Пройди любой тест до конца, и результат появится в кабинете.</p><a class="dash-text-link" href="#tests">Открыть тесты →</a></div>'}
      </section>
      <section class="dash-panel"><div class="dash-section-title"><div><p class="eyebrow">ФОКУС</p><h2>Стоит повторить</h2></div><a class="dash-text-link" href="#mistakes">Ошибки (${mistakeCounts().open}) →</a></div>
        ${stats.weak.length ? '<p class="dash-note">Последняя попытка: меньше 70% правильных ответов.</p>'+stats.weak.map(row=>dashboardTestRow(row,true)).join('') : '<div class="dash-empty"><span aria-hidden="true">✦</span><strong>Пока нет слабых тем</strong><p>После тестирования здесь появятся темы, где результаты ниже 70%.</p></div>'}
      </section>
    </div>
    <p class="dash-footnote" role="status">${storageNote} Результаты тестов сохраняются после завершения.</p>
  `;
}
