const flashcardKey = 'medlab.flashcards.v1';
const flashcardRepeatMs = 30_000;
const flashcardRepeatGap = 3;
const flashcardRatings = {
  again: 'Не помню',
  hard: 'Сложно',
  good: 'Хорошо',
  easy: 'Легко'
};

function flashcardDay(time, offset = 0) {
  const date = new Date(time);
  date.setDate(date.getDate() + offset);
  const twoDigits = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

function emptyFlashcardProgress() {
  return {version: 1, reviews: 0, cards: {}};
}

function parseFlashcardProgress(raw) {
  if (raw === null) return emptyFlashcardProgress();
  const data = JSON.parse(raw);
  if (data?.version !== 1 || !Number.isSafeInteger(data.reviews) ||
      !data.cards || typeof data.cards !== 'object' || Array.isArray(data.cards)) {
    throw new Error('Unsupported flashcard progress');
  }
  return data;
}

function nextFlashcardReview(previous, rating, now, reviews) {
  if (rating === 'again') {
    return {days: 0, dueDay: null, repeatAt: now + flashcardRepeatMs, repeatAfter: reviews + flashcardRepeatGap};
  }
  const lastDays = previous?.days ?? 0;
  const days = rating === 'hard' ? 1
    : rating === 'good' ? Math.min(730, Math.max(3, lastDays * 2))
    : Math.min(730, Math.max(7, lastDays * 3));
  return {days, dueDay: flashcardDay(now, days), repeatAt: null, repeatAfter: null};
}

function rateFlashcard(progress, id, expectedReviews, rating, now) {
  const previous = progress.cards[id];
  if (!Object.hasOwn(flashcardRatings, rating) || (previous?.reviews ?? 0) !== expectedReviews) return progress;
  const day = flashcardDay(now);
  const reviews = progress.reviews + 1;
  return {
    version: 1,
    reviews,
    cards: {
      ...progress.cards,
      [id]: {
        ...nextFlashcardReview(previous, rating, now, reviews),
        reviews: expectedReviews + 1,
        lastRating: rating,
        lastReviewedAt: now,
        reviewDay: day,
        reviewsToday: (previous?.reviewDay === day ? previous.reviewsToday : 0) + 1,
        ratings: {...previous?.ratings, [rating]: (previous?.ratings?.[rating] ?? 0) + 1}
      }
    }
  };
}

function flashcardQueue(cards, progress, now) {
  const today = flashcardDay(now);
  const counts = {due: 0, fresh: 0, today: 0};
  let repeat;
  let due;
  let fresh;
  let nextTime = Infinity;
  for (const card of cards) {
    const record = progress.cards[card.id];
    if (!record) {
      counts.fresh++;
      fresh ??= card;
      continue;
    }
    if (record.reviewDay === today) counts.today += record.reviewsToday;
    if (record.dueDay === null) {
      if (record.repeatAt <= now || record.repeatAfter <= progress.reviews) {
        counts.due++;
        repeat ??= card;
      } else {
        nextTime = Math.min(nextTime, record.repeatAt);
      }
    } else if (record.dueDay <= today) {
      counts.due++;
      if (!due || record.dueDay < progress.cards[due.id].dueDay) due = card;
    }
  }
  return {card: repeat ?? due ?? fresh, counts, nextTime};
}
