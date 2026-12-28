const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

process.env.TZ = 'America/New_York';
const flags = new Map();
const context = vm.createContext({
  assert,
  localStorage: {
    getItem: key => flags.get(key) ?? null,
    setItem: (key, value) => flags.set(key, value),
    removeItem: key => flags.delete(key)
  },
  bioBase: '#biochemistry/theory/',
  bioHas: key => flags.get('medlab.bio.' + key) === '1',
  bioSet: (key, value) => flags.set('medlab.bio.' + key, value ? '1' : '0')
});
for (const file of ['flashcard-data.js', 'flashcard-schedule.js', 'study-progress.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);
}

test('pilot eligibility, stable IDs, rating intervals, relearning and stored progress', () => {
  vm.runInContext(`
    const now = +new Date('2026-03-07T23:59:50');
    const [first, second, third, fourth] = flashcardData;
    const queue = (progress, time = now, cards = flashcardData) => flashcardQueue(cards, progress, time);
    const rate = (progress, card, rating, time = now) =>
      rateFlashcard(progress, card.id, progress.cards[card.id]?.reviews ?? 0, rating, time);

    assert.equal(flashcardData.length, 32);
    assert.equal(new Set(flashcardData.map(card => card.id)).size, 32);
    assert.equal(Object.keys(flashcardTheory).length, 5);
    for (const card of flashcardData) {
      assert.ok(card.id.startsWith(card.questionId + '/'));
      assert.ok(flashcardTheory[card.questionId].startsWith('#' + card.subject + '/theory/'));
      assert.ok(flashcardTopics[card.subject][card.topic]);
    }

    const q1 = '#biochemistry/theory/q1';
    const q2 = '#biochemistry/theory/q2';
    const q6 = '#biochemistry/theory/q6';
    assert.equal(studiedFlashcards(flashcardData).length, 0);
    localStorage.setItem('medlab.bio.done1', '1');
    assert.equal(studiedFlashcards(flashcardData).length, 6);
    setQuestionStudied(q2, true);
    assert.equal(studiedFlashcards(flashcardData).length, 13);
    setQuestionStudied(q1, false);
    assert.equal(studiedFlashcards(flashcardData).length, 7);
    setQuestionStudied(q6, true);
    assert.equal(studiedFlashcards(flashcardData).length, 7);
    setQuestionStudied(q1, true);
    assert.equal(studiedFlashcards(flashcardData).length, 13);
    const tones = '#physiology/theory/cardiovascular/heart-sounds';
    const output = '#physiology/theory/cardiovascular/cardiac-output';
    setQuestionStudied(tones, true);
    assert.equal(questionStudyKey(tones), 'medlab.study.v1/physiology/cardiovascular/heart-sounds');
    assert.equal(questionStudied(tones), true);
    assert.equal(questionStudied(output), false);

    let progress = parseFlashcardProgress(null);
    assert.deepEqual(queue(progress).counts, {due: 0, fresh: 32, today: 0});
    assert.equal(queue(progress).card.id, first.id);
    assert.equal(queue(progress, now, []).card, undefined);
    progress = rate(progress, first, 'again');
    assert.equal(rateFlashcard(progress, first.id, 0, 'easy', now), progress);
    assert.equal(queue(progress).card.id, second.id);
    assert.equal(queue(progress, now, [first]).nextTime, now + 30_000);
    assert.equal(queue(progress, now + 29_999, [first]).card, undefined);
    assert.equal(queue(progress, now + 30_000, [first]).card.id, first.id);
    progress = rate(progress, second, 'hard');
    progress = rate(progress, third, 'good');
    assert.equal(queue(progress, now, [first]).card, undefined);
    progress = rate(progress, fourth, 'easy');
    assert.equal(queue(progress).card.id, first.id);
    assert.equal(progress.cards[second.id].dueDay, '2026-03-08');
    assert.equal(progress.cards[third.id].dueDay, '2026-03-10');
    assert.equal(progress.cards[fourth.id].dueDay, '2026-03-14');
    assert.equal(nextFlashcardReview(progress.cards[third.id], 'good', now, 0).days, 6);
    assert.equal(nextFlashcardReview(progress.cards[fourth.id], 'easy', now, 0).days, 21);
    assert.equal(nextFlashcardReview({days: 730}, 'good', now, 0).days, 730);

    const reloaded = parseFlashcardProgress(JSON.stringify(progress));
    const ordered = [...flashcardData].reverse().map(card => ({...card, front: 'edited'}));
    assert.deepEqual(queue(reloaded, now, ordered).counts, {due: 1, fresh: 28, today: 4});
    assert.equal(queue(reloaded, now, ordered).card.id, first.id);
    assert.deepEqual(queue(reloaded, now + 10_000).counts, {due: 2, fresh: 28, today: 0});
    assert.deepEqual(queue(reloaded, now, [second]).counts, {due: 0, fresh: 0, today: 1});
    assert.equal(queue(reloaded, now, [second]).card, undefined);
    assert.equal(queue(reloaded, now + 10_000, [second]).card.id, second.id);

    const sameNumber = [
      {id: 'physiology/circulation/pacemaker/function', number: 1},
      {id: 'physiology/circulation/cardiac-cycle/function', number: 1},
      {id: 'physiology/respiration/ventilation/function', number: 1}
    ];
    const distinct = rate(emptyFlashcardProgress(), sameNumber[0], 'hard');
    assert.equal(queue(distinct, now, sameNumber.reverse()).counts.fresh, 2);
    assert.equal(queue(distinct, now, [sameNumber[0]]).counts.fresh, 1);
    assert.equal(queue(distinct, now, [sameNumber[1]]).counts.fresh, 1);
    assert.equal(queue(distinct, now, [sameNumber[2]]).counts.fresh, 0);
    const dayTwo = rate(reloaded, second, 'good', now + 10_000);
    assert.equal(dayTwo.cards[second.id].reviewsToday, 1);
    assert.deepEqual(dayTwo.cards[second.id].ratings, {hard: 1, good: 1});
  `, context);
});
