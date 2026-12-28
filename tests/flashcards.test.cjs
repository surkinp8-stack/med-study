const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

process.env.TZ = 'America/New_York';
const flags = new Map();
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const context = vm.createContext({
  assert,
  matchMedia: () => ({addEventListener() {}}),
  document: {addEventListener() {}},
  window: {addEventListener() {}},
  localStorage: {
    getItem: key => flags.get(key) ?? null,
    setItem: (key, value) => flags.set(key, value),
    removeItem: key => flags.delete(key)
  }
});
for (const [, file] of read('index.html').matchAll(/<script defer src="([^?"]+)/g)) {
  if (file === 'app.js') break;
  vm.runInContext(read(file), context, {filename: file});
}

test('flashcard coverage, stable IDs, eligibility, and persisted reviews', () => {
  const previousCards = vm.runInContext("JSON.stringify(flashcardData.filter(card => card.topic !== 't3'))", context);
  // All IDs and both sides of all 181 cards as published in f290cc6.
  assert.equal(JSON.parse(previousCards).length, 181);
  assert.equal(createHash('sha256').update(previousCards).digest('hex'),
    'eaf7d659f11c715be3c2de1bc58a9837f6ac2b32d81dd7781f7bc3331f9ba121');
  vm.runInContext(`
    const now = +new Date('2026-03-07T23:59:50');
    const topic1 = flashcardData.filter(card => card.topic === 'amino-acids-proteins');
    const [first, second, third, fourth] = topic1;
    const queue = (progress, time = now, cards = topic1) => flashcardQueue(cards, progress, time);
    const rate = (progress, card, rating, time = now) =>
      rateFlashcard(progress, card.id, progress.cards[card.id]?.reviews ?? 0, rating, time);

    const expectedNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 82, 83, 84, 85, 87, 15, 16, 17, 18, 19, 20, 21, 22, 25];
    const expectedCounts = [6, 7, 8, 7, 7, 11, 10, 10, 10, 17, 14, 6, 13, 12, 5, 13, 5, 7, 13, 8, 9, 6, 6, 9, 9, 10, 7, 11];
    assert.equal(flashcardData.length, 256);
    assert.equal(new Set(flashcardData.map(card => card.id)).size, flashcardData.length);
    const covered = [...new Set(flashcardData.map(card => card.questionId))];
    assert.deepEqual(covered, Object.keys(flashcardTheory));
    assert.equal(bioNumbers.length, 120);
    const examQuestions = subjects.filter(subject => subject.id !== 'biochemistry')
      .flatMap(subject => (theoryLessons[subject.id] ?? []).filter(lesson => isExamLesson(subject, lesson)))
      .flatMap(lesson => lesson.sections);
    assert.equal(bioNumbers.filter(number => bioAnswers[number]).length
      + examQuestions.filter(question => question.status === 'Ответ готов').length, 598);
    assert.deepEqual(covered.map(id => flashcardTheory[id]), expectedNumbers.map(number => bioBase + 'q' + number));
    assert.deepEqual(bioTopics[1].numbers, expectedNumbers.slice(11, 19));
    assert.deepEqual(bioTopics[2].numbers, expectedNumbers.slice(19));
    assert.equal(flashcardData.filter(card => card.topic === 't2').length, 74);
    assert.equal(flashcardData.filter(card => card.topic === 't3').length, 75);
    const topicChoices = flashcardTopicChoices('biochemistry');
    assert.equal(topicChoices.get('t2').url, '#biochemistry/theory/t2');
    assert.equal(topicChoices.get('t3').url, '#biochemistry/theory/t3');
    for (const card of flashcardData) {
      assert.ok(card.id.startsWith(card.questionId + '/'));
      assert.ok(flashcardTheory[card.questionId].startsWith('#' + card.subject + '/theory/'));
      assert.ok(flashcardTopics[card.subject][card.topic]);
    }
    for (const [index, id] of covered.entries()) {
      const url = flashcardTheory[id];
      const number = expectedNumbers[index];
      const studyKey = 'medlab.bio.done' + number;
      assert.equal(bioPage(url.slice(bioBase.length)).id, 'q' + number);
      assert.equal(questionStudyKey(url), studyKey);
      assert.equal(flashcardData.filter(card => card.questionId === id).length, expectedCounts[index]);
      if (index >= 11) {
        localStorage.setItem(studyKey, '1');
        const eligible = studiedFlashcards(flashcardData);
        assert.equal(eligible.length, expectedCounts[index]);
        assert.ok(eligible.every(card => card.questionId === id));
        setQuestionStudied(url, false);
        assert.equal(studiedFlashcards(flashcardData).length, 0);
      }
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
    localStorage.setItem('medlab.bio.done6', '1');
    let eligible = studiedFlashcards(flashcardData);
    assert.equal(eligible.length, 18);
    const newCard = eligible.find(card => flashcardTheory[card.questionId] === q6);
    const stored = JSON.stringify(rate(emptyFlashcardProgress(), newCard, 'good'));
    localStorage.setItem(flashcardKey, stored);
    setQuestionStudied(q6, false);
    assert.equal(studiedFlashcards(flashcardData).length, 7);
    assert.equal(localStorage.getItem('medlab.flashcards.v1'), stored);
    setQuestionStudied(q6, true);
    eligible = studiedFlashcards(flashcardData);
    assert.equal(eligible.length, 18);
    assert.ok(eligible.includes(newCard));
    const restored = parseFlashcardProgress(localStorage.getItem(flashcardKey));
    assert.equal(restored.version, 1);
    assert.equal(restored.cards[newCard.id].reviews, 1);
    setQuestionStudied(q1, true);
    assert.equal(studiedFlashcards(flashcardData).length, 24);
    const tones = '#physiology/theory/cardiovascular/heart-sounds';
    const output = '#physiology/theory/cardiovascular/cardiac-output';
    setQuestionStudied(tones, true);
    assert.equal(questionStudyKey(tones), 'medlab.study.v1/physiology/cardiovascular/heart-sounds');
    assert.equal(questionStudied(tones), true);
    assert.equal(questionStudied(output), false);

    let progress = parseFlashcardProgress(null);
    assert.deepEqual(queue(progress).counts, {due: 0, fresh: 107, today: 0});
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
    const ordered = [...topic1].reverse().map(card => ({...card, front: 'edited'}));
    assert.deepEqual(queue(reloaded, now, ordered).counts, {due: 1, fresh: 103, today: 4});
    assert.equal(queue(reloaded, now, ordered).card.id, first.id);
    assert.deepEqual(queue(reloaded, now + 10_000).counts, {due: 2, fresh: 103, today: 0});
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
