const studyKeyPrefix = 'medlab.study.v1/';
const temporaryStudyMarks = new Set();

function questionStudyKey(theoryUrl) {
  // Published single-question biochemistry routes already have their own flags.
  if (theoryUrl.startsWith(bioBase + 'q')) return 'medlab.bio.done' + theoryUrl.slice((bioBase + 'q').length);
  return studyKeyPrefix + theoryUrl.slice(1).replace('/theory/', '/');
}

function questionStudied(theoryUrl) {
  const key = questionStudyKey(theoryUrl);
  if (key.startsWith('medlab.bio.')) return bioHas(key.slice('medlab.bio.'.length));
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return temporaryStudyMarks.has(key);
  }
}

function setQuestionStudied(theoryUrl, studied) {
  const key = questionStudyKey(theoryUrl);
  if (key.startsWith('medlab.bio.')) {
    bioSet(key.slice('medlab.bio.'.length), studied);
    return;
  }
  try {
    if (studied) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {
    if (studied) temporaryStudyMarks.add(key);
    else temporaryStudyMarks.delete(key);
  }
}

function isStudyStorageKey(key) {
  return key === null || key.startsWith(studyKeyPrefix) || key.startsWith('medlab.bio.done');
}

function studiedFlashcards(cards) {
  return cards.filter(({questionId}) => {
    const url = flashcardTheory[questionId];
    return url && questionStudied(url);
  });
}

function studyControls(theoryUrl) {
  return `<div class="study-controls" data-study-question="${theoryUrl}">
    <button class="secondary-button" type="button" aria-pressed="false">Отметить изученным</button>
    <span role="status"></span>
  </div>`;
}

function updateStudyControls(controls) {
  const url = controls.dataset.studyQuestion;
  const studied = questionStudied(url);
  const button = controls.querySelector('button');
  button.setAttribute('aria-pressed', studied);
  button.textContent = studied ? 'Изучено' : 'Отметить изученным';
  const prepared = flashcardData.some(card => flashcardTheory[card.questionId] === url);
  controls.querySelector('[role="status"]').textContent = studied
    ? (prepared ? 'Карточки доступны' : 'Карточки пока готовятся') : '';
}
