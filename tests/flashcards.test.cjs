const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const {catalog, loadSite, planImport, readManifest} = require('../scripts/import-flashcards.cjs');

process.env.TZ = 'America/New_York';
const flags = new Map();
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const context = loadSite(root, {
  localStorage: {
    getItem: key => flags.get(key) ?? null,
    setItem: (key, value) => flags.set(key, value),
    removeItem: key => flags.delete(key)
  }
});
context.assert = assert;
context.readyQuestions = catalog(context);

test('flashcard coverage, stable IDs, eligibility, and persisted reviews', () => {
  const {cards, covered} = vm.runInContext('({cards: flashcardData.length, covered: Object.keys(flashcardTheory).length})', context);
  const manifest = readManifest(read('flashcard-data.js'));
  const [firstBatch] = manifest;
  const previous = vm.runInContext(`(() => {
    const cards = flashcardData.slice(0, 256);
    const ids = [...new Set(cards.map(card => card.questionId))];
    const topics = [...new Set(cards.map(card => card.topic))];
    return JSON.stringify({
      flashcardData: cards,
      flashcardTheory: Object.fromEntries(ids.map(id => [id, flashcardTheory[id]])),
      flashcardTopics: {biochemistry: Object.fromEntries(topics.map(topic => [topic, flashcardTopics.biochemistry[topic]]))}
    });
  })()`, context);
  // All original cards, topic names and theory links as published in 53939d5.
  assert.equal(createHash('sha256').update(previous).digest('hex'),
    '9b77c4f86ec34b3a8a5321ee150a344cde7032d81482f74a94f381b7e0c1b6bc');

  const imported = manifest.flatMap(batch => batch.questions);
  assert.equal(covered, 28 + imported.length);
  assert.equal(cards, 256 + imported.reduce((total, question) => total + question.cards.length, 0));
  const replay = planImport(root, firstBatch);
  assert.deepEqual(replay, {changes: [], repeated: true, cards, covered, ready: context.readyQuestions.size});

  const duplicate = structuredClone(firstBatch);
  duplicate.questions[0].cards.push(duplicate.questions[0].cards[0]);
  assert.throws(() => planImport(root, duplicate), /Дубликат карточки/);
  const conflict = structuredClone(firstBatch);
  conflict.questions[0].cards[0].back += ' Изменение.';
  assert.throws(() => planImport(root, conflict), /Вопрос уже импортирован/);
  const invalidRoute = structuredClone(firstBatch);
  invalidRoute.questions[0].route = '#biochemistry/theory/q999';
  assert.throws(() => planImport(root, invalidRoute), /Маршрут готового вопроса не найден/);

  const physiologyRoutes = ['heart-sounds', 'cardiac-output'].map(id =>
    context.readyQuestions.get('#physiology/theory/cardiovascular/' + id));
  const physiology = {
    subject: physiologyRoutes[0].subject,
    topic: physiologyRoutes[0].topic,
    title: physiologyRoutes[0].title,
    questions: physiologyRoutes.map(({id, route, studyKey}) => ({
      id, route, studyKey, cards: [{slug: 'example', front: 'Тестовый вопрос', back: 'Тестовый ответ'}]
    }))
  };
  if (physiologyRoutes.every(({route}) => !imported.some(question => question.route === route))) {
    assert.equal(planImport(root, physiology).covered, covered + 2);
  }
  [physiology.questions[0].studyKey, physiology.questions[1].studyKey] =
    [physiology.questions[1].studyKey, physiology.questions[0].studyKey];
  assert.throws(() => planImport(root, physiology), /Ключ изученности/);

  vm.runInContext(`
    const now = +new Date('2026-03-07T23:59:50');
    const topic1 = flashcardData.filter(card => card.topic === 'amino-acids-proteins');
    const [first, second, third, fourth] = topic1;
    const queue = (progress, time = now, cards = topic1) => flashcardQueue(cards, progress, time);
    const rate = (progress, card, rating, time = now) =>
      rateFlashcard(progress, card.id, progress.cards[card.id]?.reviews ?? 0, rating, time);

    assert.equal(new Set(flashcardData.map(card => card.id)).size, flashcardData.length);
    const coveredIds = [...new Set(flashcardData.map(card => card.questionId))];
    assert.deepEqual(coveredIds, Object.keys(flashcardTheory));
    assert.equal(new Set(Object.values(flashcardTheory)).size, coveredIds.length);
    for (const id of coveredIds) {
      const cards = flashcardData.filter(card => card.questionId === id);
      const url = flashcardTheory[id];
      const expected = readyQuestions.get(url);
      assert.ok(expected, url);
      assert.equal(questionStudyKey(url), expected.studyKey);
      const lessonId = expected.topic === 'amino-acids-proteins' ? 't1' : expected.topic;
      assert.equal(flashcardTopicChoices(expected.subject).get(expected.topic).url,
        '#' + expected.subject + '/theory/' + lessonId);
      for (const card of cards) {
        assert.ok(card.id.startsWith(id + '/'));
        assert.equal(card.subject, expected.subject);
        assert.equal(card.topic, expected.topic);
        assert.equal(flashcardTopics[card.subject][card.topic], expected.title);
      }
      localStorage.setItem(expected.studyKey, '1');
      assert.deepEqual(studiedFlashcards(flashcardData), cards);
      setQuestionStudied(url, false);
      assert.equal(studiedFlashcards(flashcardData).length, 0);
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
