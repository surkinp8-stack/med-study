const flashcardDate = new Intl.DateTimeFormat('ru', {day: 'numeric', month: 'long', year: 'numeric'});
let temporaryFlashcardProgress = emptyFlashcardProgress();
let flashcardStorageUnavailable = false;

function loadFlashcardProgress() {
  try {
    if (!flashcardStorageUnavailable) return parseFlashcardProgress(localStorage.getItem(flashcardKey));
  } catch {
    flashcardStorageUnavailable = true;
  }
  return temporaryFlashcardProgress;
}

function saveFlashcardRating(card, expectedReviews, rating) {
  function save() {
    const current = loadFlashcardProgress();
    if (!questionStudied(flashcardTheory[card.questionId])) return;
    const updated = rateFlashcard(current, card.id, expectedReviews, rating, Date.now());
    if (updated === current) return;
    if (!flashcardStorageUnavailable) {
      try {
        localStorage.setItem(flashcardKey, JSON.stringify(updated));
        if (typeof dashboardRecordActivity === 'function') dashboardRecordActivity('card');
        return true;
      } catch {
        flashcardStorageUnavailable = true;
      }
    }
    temporaryFlashcardProgress = updated;
    if (typeof dashboardRecordActivity === 'function') dashboardRecordActivity('card');
    return true;
  }
  // Serialize re-read/write across tabs when the browser supports Web Locks.
  if (navigator.locks) return navigator.locks.request(flashcardKey, save);
  return save();
}

function flashcardTopicChoices(subjectId) {
  const lessons = subjectId === 'biochemistry'
    ? bioTopics.map(topic => ({
      ...topic, id: topic.id === 't1' ? 'amino-acids-proteins' : topic.id, lessonId: topic.id
    }))
    : (theoryLessons[subjectId] ?? []).map(lesson => ({...lesson, lessonId: lesson.id}));
  const topics = new Map(lessons.map(({id, title, lessonId}) => [
    id, {title, url: `#${subjectId}/theory/${lessonId}`}
  ]));
  for (const [id, title] of Object.entries(flashcardTopics[subjectId] ?? {})) {
    const card = flashcardData.find(card => card.subject === subjectId && card.topic === id);
    topics.set(id, {title, url: topics.get(id)?.url ?? flashcardTheory[card?.questionId] ?? `#${subjectId}`});
  }
  return topics;
}

function mountFlashcards(root, subjectId, topicId) {
  const daily = subjectId === 'daily';
  const dailyPlan = daily ? smartPlan(smartMinutes(topicId)) : null;
  const subject = subjects.find(item => item.id === subjectId) ?? subjects[0];
  const topics = flashcardTopicChoices(subject.id);
  const topic = topics.get(topicId);
  const prepared = dailyPlan ? dailyPlan.cards : flashcardData.filter(card => card.subject === subject.id && (!topic || card.topic === topicId));
  const questionsUrl = daily ? (dailyPlan.nextTheory || '#study') : topic?.url ?? (subject.id === 'biochemistry' ? bioBase + 'exam' : `#${subject.id}`);
  const options = (entries, selection) => entries.map(([id, name]) =>
    `<option value="${id}" ${id === selection ? 'selected' : ''}>${name}</option>`).join('');

  root.innerHTML = `
    <nav class="flashcard-crumbs" aria-label="Навигация по карточкам">
      ${daily ? `<a href="#study/${dailyPlan.minutes}">План на сегодня</a>` : `<a href="#">Дисциплины</a><span aria-hidden="true">/</span><a href="#${subject.id}">${subject.name}</a>`}
      <span aria-hidden="true">/</span><span aria-current="page">Карточки</span>
    </nav>
    <div class="flashcard-heading">
      <div><h1 tabindex="-1">${daily ? 'Умная сессия' : topic?.title ?? 'Карточки'}</h1>
        ${daily ? `<p>Все дисциплины · до ${dailyPlan.minutes} мин, приблизительно</p>` : topic ? '' : `<p>${subject.name}</p>`}</div>
      <p class="flashcard-counts" role="status"></p>
    </div>
    <div class="flashcard-layout">
      <div class="flashcard-stage">
        <div class="flashcard-session">
          <span>Сессия</span><progress aria-label="Прогресс сессии" max="1" value="0"></progress>
        </div>
        <div class="flashcard-panel"></div>
        <p class="flashcard-storage" role="status"></p>
      </div>
      <aside class="flashcard-sidebar" aria-label="Статистика и выбор темы">
        <div class="flashcard-today">
          <h2>${daily ? 'В этой сессии' : 'Сегодня'}</h2>
          <dl><div><dt>К повторению</dt><dd data-count="due">0</dd></div>
            <div><dt>Новых</dt><dd data-count="fresh">0</dd></div>
            <div><dt>Оценок</dt><dd data-count="today">0</dd></div></dl>
        </div>
        ${daily ? `<a class="secondary-button" href="#study/${dailyPlan.minutes}">К плану</a>` : `<div class="flashcard-filters">
          <label>Дисциплина<select name="card-subject">${options(subjects.map(item => [item.id, item.name]), subject.id)}</select></label>
          <label>Тема<select name="card-topic" ${topics.size ? '' : 'disabled'}>
            ${options([['', topics.size ? 'Все темы' : 'Нет тем'], ...Array.from(topics, ([id, entry]) => [id, entry.title])], topicId)}
          </select></label>
        </div>`}
      </aside>
    </div>`;

  const panel = root.querySelector('.flashcard-panel');
  const progressBar = root.querySelector('progress');
  const countsLine = root.querySelector('.flashcard-counts');
  const storageLine = root.querySelector('.flashcard-storage');
  const subjectSelect = root.querySelector('[name="card-subject"]');
  const topicSelect = root.querySelector('[name="card-topic"]');
  subjectSelect?.addEventListener('change', () => { location.hash = `cards/${subjectSelect.value}`; });
  topicSelect?.addEventListener('change', () => {
    location.hash = `cards/${subject.id}${topicSelect.value ? '/' + topicSelect.value : ''}`;
  });

  let timer;
  let active = true;
  let currentCard;
  let currentReviews;
  let sessionReviews = 0;
  let saving = false;

  function update(focus = false) {
    clearTimeout(timer);
    const now = Date.now();
    const progress = loadFlashcardProgress();
    const cards = studiedFlashcards(prepared);
    const {card, counts, nextTime} = flashcardQueue(cards, progress, now);
    const summary = daily ? `План: ${prepared.length} карточек · Оценок: ${sessionReviews}` : `Подготовлено ${prepared.length} · Доступно ${cards.length}`;
    if (countsLine.textContent !== summary) countsLine.textContent = summary;
    for (const count of root.querySelectorAll('[data-count]')) {
      count.textContent = counts[count.dataset.count];
    }
    const waiting = cards.filter(item => {
      const record = progress.cards[item.id];
      return record?.dueDay === null && record.repeatAt > now && record.repeatAfter > progress.reviews;
    }).length;
    progressBar.max = sessionReviews + counts.due + counts.fresh + waiting || 1;
    progressBar.value = sessionReviews;
    progressBar.parentElement.hidden = cards.length === 0;
    storageLine.textContent = flashcardStorageUnavailable
      ? 'Хранилище недоступно. Прогресс сохранится до закрытия или перезагрузки страницы.' : '';

    const reviews = progress.cards[card?.id]?.reviews ?? 0;
    const keepCard = currentCard && cards.includes(currentCard)
      && (progress.cards[currentCard.id]?.reviews ?? 0) === currentReviews;
    if (focus || !keepCard) {
      const restoreFocus = focus || panel.contains(document.activeElement);
      currentCard = card;
      currentReviews = reviews;
      if (card) {
        const [cardSubject, cardTopic, question] = card.questionId.split('/');
        panel.innerHTML = `
          <article class="flashcard-prompt">
            <div class="flashcard-meta"><span>${daily ? subjects.find(s=>s.id===card.subject).name : subject.name}</span><span class="flashcard-chip">Вспомни</span></div>
            <h2 tabindex="-1"></h2>
            <p class="flashcard-hint">Попробуй ответить своими словами.</p>
            <a class="flashcard-theory" href="#${cardSubject}/theory/${cardTopic}/${question}">К теории</a>
          </article>
          <button type="button" class="flashcard-reveal" aria-keyshortcuts="Enter">Показать ответ</button>`;
        panel.querySelector('h2').textContent = card.front;
        panel.querySelector('.flashcard-reveal').addEventListener('click', () => reveal(card, reviews), {once: true});
      } else {
        const nextDay = cards.map(item => progress.cards[item.id]?.dueDay).filter(Boolean).sort()[0];
        let heading = daily ? 'Сессия завершена' : 'На сегодня всё';
        let message = nextDay ? `Следующее повторение — ${formatDay(nextDay)}.` : '';
        if (!cards.length) {
          heading = daily ? 'В этой сессии нет доступных карточек' : prepared.length ? 'Сначала отметь вопрос изученным' : 'Карточки пока готовятся';
          message = daily ? 'Вернись к плану или отметь новую теорию изученной.' : prepared.length ? 'Открой ответ в теории и нажми «Отметить изученным».'
            : 'Отмечай изученные вопросы в теории. Когда для них появятся карточки, они откроются здесь.';
        } else if (Number.isFinite(nextTime)) {
          heading = 'Скоро повтор';
          message = 'Карточка появится автоматически после короткой паузы.';
        }
        panel.innerHTML = `<article class="flashcard-prompt flashcard-empty">
          <h2 tabindex="-1">${heading}</h2><p>${message}</p>
          ${daily ? `<a class="flashcard-theory" href="#study/${dailyPlan.minutes}">К плану на сегодня</a>` : cards.length ? '' : `<a class="flashcard-theory" href="${questionsUrl}">Перейти к вопросам</a>`}
        </article>`;
      }
      if (restoreFocus) panel.querySelector('h2').focus();
    }
    updateRatingDates(progress, now);
    const tomorrow = new Date(now);
    tomorrow.setHours(24, 0, 0, 0);
    if (cards.length) timer = setTimeout(() => update(), Math.min(nextTime, +tomorrow) - now);
  }

  function formatDay(day) {
    return flashcardDate.format(new Date(day + 'T12:00:00'));
  }

  function updateRatingDates(progress, now) {
    for (const button of panel.querySelectorAll('[data-rating]')) {
      const rating = button.dataset.rating;
      const schedule = nextFlashcardReview(progress.cards[currentCard.id], rating, now, progress.reviews + 1);
      const label = schedule.days
        ? `${countLabel(schedule.days, {one: 'день', few: 'дня', many: 'дней'})} · ${formatDay(schedule.dueDay)}`
        : 'Через 3 карточки или 30 сек.';
      button.querySelector('span').textContent = label;
    }
  }

  function reveal(card, reviews) {
    panel.querySelector('.flashcard-reveal').remove();
    const prompt = panel.querySelector('.flashcard-prompt');
    prompt.classList.add('flashcard-open');
    prompt.querySelector('.flashcard-chip').textContent = 'Ответ открыт';
    prompt.querySelector('.flashcard-hint').remove();
    prompt.querySelector('.flashcard-theory').insertAdjacentHTML('beforebegin', `
      <div class="flashcard-answer">
        <h3 tabindex="-1">Ответ</h3><p></p>
      </div>`);
    panel.insertAdjacentHTML('beforeend', `
      <div class="flashcard-ratings" role="group" aria-label="Как вспомнился ответ?">
        ${Object.entries(flashcardRatings).map(([rating, label], index) => `
          <button type="button" data-rating="${rating}" aria-keyshortcuts="${index + 1}">${label}<span></span></button>`).join('')}
      </div>`);
    prompt.querySelector('.flashcard-answer p').textContent = card.back;
    updateRatingDates(loadFlashcardProgress(), Date.now());
    prompt.querySelector('.flashcard-answer h3').focus();

    for (const button of panel.querySelectorAll('[data-rating]')) {
      button.addEventListener('click', async () => {
        if (saving || currentCard !== card || currentReviews !== reviews) return;
        saving = true;
        panel.querySelectorAll('[data-rating]').forEach(control => { control.disabled = true; });
        try {
          if (await saveFlashcardRating(card, reviews, button.dataset.rating)) sessionReviews++;
        } finally {
          saving = false;
          if (active) update(true);
        }
      });
    }
  }

  function onStorage(event) {
    if (event.key === flashcardKey || isStudyStorageKey(event.key)) update();
  }

  function onVisibilityChange() {
    if (!document.hidden) update();
  }

  function onShortcut(event) {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey || event.target.closest('input, select, textarea, [contenteditable]') ||
        location.hash.slice(1).split('/')[0] !== 'cards') return;

    const revealButton = panel.querySelector('.flashcard-reveal');
    const ratings = panel.querySelectorAll('[data-rating]');
    const button = event.key === 'Enter' && !event.target.closest('a, button') ? revealButton
      : /^[1-4]$/.test(event.key) ? ratings[Number(event.key) - 1] : undefined;
    if (button && !button.disabled) {
      event.preventDefault();
      button.click();
    }
  }

  update();
  window.addEventListener('storage', onStorage);
  document.addEventListener('visibilitychange', onVisibilityChange);
  document.addEventListener('keydown', onShortcut);
  root.querySelector('h1').focus({preventScroll: true});
  return () => {
    active = false;
    clearTimeout(timer);
    window.removeEventListener('storage', onStorage);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.removeEventListener('keydown', onShortcut);
  };
}
