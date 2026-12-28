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

function saveFlashcardRating(id, expectedReviews, rating) {
  function save() {
    const current = loadFlashcardProgress();
    const updated = rateFlashcard(current, id, expectedReviews, rating, Date.now());
    if (updated === current) return;
    if (!flashcardStorageUnavailable) {
      try {
        localStorage.setItem(flashcardKey, JSON.stringify(updated));
        return;
      } catch {
        flashcardStorageUnavailable = true;
      }
    }
    temporaryFlashcardProgress = updated;
  }
  // Serialize re-read/write across tabs when the browser supports Web Locks.
  if (navigator.locks) return navigator.locks.request(flashcardKey, save);
  save();
}

function mountFlashcards(root, subjectId, topicId) {
  const subject = subjects.find(item => item.id === subjectId);
  const selectedSubject = subject ?? subjects.find(item => item.id === 'biochemistry');
  const topics = flashcardTopics[selectedSubject.id] ?? {};
  const topic = Object.hasOwn(topics, topicId) ? topicId : '';
  const cards = flashcardData.filter(card => card.subject === selectedSubject.id && (!topic || card.topic === topic));
  const options = (entries, selection) => entries.map(([id, name]) =>
    `<option value="${id}" ${id === selection ? 'selected' : ''}>${name}</option>`).join('');
  root.innerHTML = `
    <a class="back" href="#${subject?.id ?? ''}">← ${subject?.name ?? 'Все дисциплины'}</a>
    <h1 tabindex="-1">Карточки</h1>
    <div class="flashcard-filters">
      <label>Дисциплина<select name="card-subject">${options(subjects.map(item => [
        item.id, item.name + (Object.hasOwn(flashcardTopics, item.id) ? '' : ' · пока без карточек')
      ]), selectedSubject.id)}</select></label>
      <label>Тема<select name="card-topic" ${Object.keys(topics).length ? '' : 'disabled'}>
        ${options([['', Object.keys(topics).length ? 'Все темы с карточками' : 'Нет тем'], ...Object.entries(topics)], topic)}
      </select></label>
    </div>
    ${cards.length ? '<p class="flashcard-counts" role="status"></p>' : ''}
    <div class="practice-card flashcard-prompt"></div>
    <p class="flashcard-storage" role="status"></p>`;

  const panel = root.querySelector('.flashcard-prompt');
  const subjectSelect = root.querySelector('[name="card-subject"]');
  const topicSelect = root.querySelector('[name="card-topic"]');
  subjectSelect.addEventListener('change', () => { location.hash = `cards/${subjectSelect.value}`; });
  topicSelect.addEventListener('change', () => {
    location.hash = `cards/${selectedSubject.id}${topicSelect.value ? '/' + topicSelect.value : ''}`;
  });

  let timer;
  let active = true;
  let currentCard;
  let currentReviews;
  let saving = false;

  function update(focus = false) {
    clearTimeout(timer);
    const now = Date.now();
    const progress = loadFlashcardProgress();
    const {card, counts, nextTime} = flashcardQueue(cards, progress, now);
    const countsLine = root.querySelector('.flashcard-counts');
    const summary = `К повторению сегодня: ${counts.due} · Новых: ${counts.fresh} · Оценок сегодня: ${counts.today}`;
    if (countsLine && countsLine.textContent !== summary) countsLine.textContent = summary;
    root.querySelector('.flashcard-storage').textContent = flashcardStorageUnavailable
      ? 'Хранилище недоступно. Прогресс сохранится до закрытия или перезагрузки страницы.' : '';

    const reviews = progress.cards[card?.id]?.reviews ?? 0;
    const keepCard = currentCard && (progress.cards[currentCard.id]?.reviews ?? 0) === currentReviews;
    if (focus || !keepCard) {
      const restoreFocus = focus || panel.contains(document.activeElement);
      currentCard = card;
      currentReviews = reviews;
      if (card) {
        panel.innerHTML = `
          <h2 tabindex="-1"></h2>
          <div class="practice-actions"><button type="button" class="primary-button">Показать ответ</button></div>`;
        panel.querySelector('h2').textContent = card.front;
        panel.querySelector('button').addEventListener('click', () => reveal(card, reviews), {once: true});
      } else {
        const nextDay = cards.map(item => progress.cards[item.id]?.dueDay).filter(Boolean).sort()[0];
        const heading = !cards.length ? 'Карточек пока нет' : Number.isFinite(nextTime) ? 'Скоро повтор' : 'На сегодня всё';
        const message = !cards.length ? 'Выбери другую дисциплину.'
          : Number.isFinite(nextTime) ? 'Карточка появится автоматически после короткой паузы.'
          : nextDay ? `Следующее повторение — ${formatDay(nextDay)}.` : '';
        panel.innerHTML = `<h2 tabindex="-1">${heading}</h2><p>${message}</p>`;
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
    panel.querySelector('.practice-actions').remove();
    const [subject, topic, question] = card.questionId.split('/');
    panel.insertAdjacentHTML('beforeend', `
      <p class="flashcard-answer" tabindex="-1"></p>
      <a class="flashcard-theory" href="#${subject}/theory/${topic}/${question}">К теории ↗</a>
      <div class="flashcard-ratings" role="group" aria-label="Как вспомнился ответ?">
        ${Object.entries(flashcardRatings).map(([rating, label]) => `
          <button type="button" class="secondary-button" data-rating="${rating}">${label}<span></span></button>`).join('')}
      </div>`);
    const answer = panel.querySelector('.flashcard-answer');
    answer.textContent = card.back;
    updateRatingDates(loadFlashcardProgress(), Date.now());
    answer.focus();
    for (const button of panel.querySelectorAll('[data-rating]')) {
      button.addEventListener('click', async () => {
        if (saving || currentCard !== card || currentReviews !== reviews) return;
        saving = true;
        panel.querySelectorAll('[data-rating]').forEach(control => { control.disabled = true; });
        try {
          await saveFlashcardRating(card.id, reviews, button.dataset.rating);
        } finally {
          saving = false;
          if (active) update(true);
        }
      });
    }
  }

  function onStorage(event) {
    if (event.key === flashcardKey || event.key === null) update();
  }

  function onVisibilityChange() {
    if (!document.hidden) update();
  }

  update();
  window.addEventListener('storage', onStorage);
  document.addEventListener('visibilitychange', onVisibilityChange);
  root.querySelector('h1').focus({preventScroll: true});
  return () => {
    active = false;
    clearTimeout(timer);
    window.removeEventListener('storage', onStorage);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
