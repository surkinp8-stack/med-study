const theoryLessons = {
  biochemistry: [bioLesson],
  microbiology: microbiologyExamLessons,
  physiology: physiologyExamLessons,
  dentistry: dentistryExamLessons,
  prevention: preventionExamLessons
};

function isExamLesson(subject, lesson) {
  return subject.id === 'physiology' || Boolean(lesson.exam || lesson.examSource);
}

const readerDesktop = matchMedia('(min-width: 1030px)');

function syncReaderDisclosures() {
  theory.querySelectorAll('.reader-disclosure').forEach(panel => {
    panel.open = readerDesktop.matches;
  });
  const aside = theory.querySelector('.reader-aside');
  if (!aside) return;
  const study = theory.querySelector('.reader-study');
  if (study) {
    if (readerDesktop.matches) aside.append(study);
    else theory.querySelector('.reader-content > article').after(study);
  }
  aside.hidden = aside.querySelector('.reader-plan').hidden && !aside.contains(study);
}

readerDesktop.addEventListener('change', syncReaderDisclosures);

function readerNeighbors(entries, currentUrl) {
  const index = entries.findIndex(entry => entry.url === currentUrl);
  return `<nav class="reader-neighbors" aria-label="Соседние вопросы">
    ${[entries[index - 1], entries[index + 1]].map((entry, direction) => entry
      ? `<a class="secondary-button" href="${entry.url}" aria-label="${direction ? 'Следующий' : 'Предыдущий'} вопрос">${
      direction ? `№ ${entry.number} →` : `← № ${entry.number}`}</a>`
      : '').join('')}
  </nav>`;
}

function mountReader(entries, currentUrl, options = {}) {
  const {plan = false, previousNext = entries} = options;
  const content = document.createElement('div');
  content.className = 'reader-content';
  content.append(...theory.childNodes);
  theory.innerHTML = `
    <div class="reader-layout">
      <details class="reader-disclosure reader-outline">
        <summary>${currentUrl ? 'Вопросы темы' : 'Оглавление'}</summary>
        <nav class="reader-list" aria-label="Оглавление">
          ${entries.map(entry => entry.url
            ? `<a href="${entry.url}" ${entry.url === currentUrl ? 'aria-current="page"' : ''}>
                ${entry.number === undefined ? '' : `<span>${entry.number}</span>`} <span>${entry.title}</span></a>`
            : `<button type="button" data-theory-section="${entry.id}">${entry.title}</button>`).join('')}
        </nav>
      </details>
      <aside class="reader-aside" aria-label="План и изученность">
        <details class="reader-disclosure reader-plan" hidden>
          <summary>План ответа</summary>
          <nav class="reader-list" aria-label="План ответа"></nav>
        </details>
      </aside>
    </div>`;
  theory.firstElementChild.append(content);

  const planPanel = theory.querySelector('.reader-plan');
  if (plan) {
    const headings = [...content.querySelectorAll('.theory-section :is(h2, h3, h4)')]
      .filter(heading => !heading.matches('[tabindex]') && !heading.closest('figure'));
    planPanel.hidden = headings.length === 0;
    for (const heading of headings) {
      const jump = document.createElement('button');
      jump.type = 'button';
      jump.textContent = heading.textContent;
      jump.addEventListener('click', () => {
        if (heading.closest('#bio-body[hidden]')) $('bio-short').click();
        if (!readerDesktop.matches) planPanel.open = false;
        focusReaderHeading(heading);
      });
      planPanel.querySelector('nav').append(jump);
    }
  }

  const aside = theory.querySelector('.reader-aside');
  if (currentUrl) {
    const controls = content.querySelector('[data-study-question]');
    if (controls) {
      const card = flashcardData.find(item => flashcardTheory[item.questionId] === currentUrl);
      const review = document.createElement('section');
      review.className = 'reader-study';
      review.innerHTML = '<h2>Изученность</h2>';
      review.append(controls);
      if (card) {
        const link = document.createElement('a');
        link.className = 'reader-card-link';
        link.href = '#cards/' + card.questionId.split('/').slice(0, 2).join('/');
        link.textContent = 'К карточкам темы →';
        review.append(link);
      }
      aside.append(review);
    }
    content.insertAdjacentHTML('beforeend', readerNeighbors(previousNext, currentUrl));
  }
  syncReaderDisclosures();

  const active = theory.querySelector('.reader-outline [aria-current]');
  if (active && readerDesktop.matches) {
    const list = active.closest('nav');
    list.scrollTop += active.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 3;
  }
  for (const button of theory.querySelectorAll('[data-theory-section]')) {
    button.addEventListener('click', () => {
      if (!readerDesktop.matches) button.closest('details').open = false;
      focusReaderHeading($(`theory-section-${button.dataset.theorySection}`));
    });
  }
}

function focusReaderHeading(heading) {
  heading.tabIndex = -1;
  heading.focus({preventScroll: true});
  heading.scrollIntoView();
}

function theoryQuestionUrl(subject, lesson, section) {
  return `#${subject.id}/theory/${lesson.id}/${section.id}`;
}

function renderTheory(subject, lesson, question) {
  if (subject.id === 'biochemistry') return renderBio(lesson);
  const exam = isExamLesson(subject, lesson);
  const testId = examQuizFor(subject.id, lesson.id)?.id ?? (exam ? lesson.testId : lesson.id);
  const testUrl = `#${subject.id}/tests/${testId}`;
  const hasTest = quizzes[subject.id]?.some(topic => topic.id === testId);
  const entries = (group) => group.sections.map((section, index) => ({
    title: section.title,
    number: section.number,
    id: section.id ?? index,
    url: section.id ? theoryQuestionUrl(subject, group, section) : undefined
  }));
  theory.innerHTML = `
    <div class="reader-crumbs">
      <a class="back" href="#${subject.id}">← ${subject.name}</a>
      ${question ? `<a class="back" href="#${subject.id}/theory/${lesson.id}">${lesson.title}</a>` : ''}
    </div>
    ${question ? '' : `<h1 tabindex="-1">${lesson.title}</h1>
      <p class="theory-description">${lesson.description}</p>`}
    <article>
      ${(question ? [question] : lesson.sections).map((section, index) => {
        const tag = question ? 'h1' : 'h2';
        return `<section class="theory-section">
          <${tag} id="theory-section-${section.id ?? index}" tabindex="-1">${exam ? `${section.number}. ` : ''}${section.title}</${tag}>
          ${!question && section.id ? `<a class="question-permalink" href="${theoryQuestionUrl(subject, lesson, section)}">Открыть отдельно →</a>` : ''}
          ${section.body}
          ${exam && section.id && section.status === 'Ответ готов' ? studyControls(theoryQuestionUrl(subject, lesson, section)) : ''}
        </section>`;
      }).join('')}
    </article>
    ${hasTest ? `<p><a class="secondary-button" href="${testUrl}">Перейти к тесту</a></p>` : ''}
    ${lesson.examSource || lesson.sources.length ? `<section class="theory-sources">
      <h2>Источники</h2>
      <ul>${lesson.examSource ? `<li><a href="${lesson.examSource.url}">${lesson.examSource.label}</a></li>` : ''}
        ${lesson.sources.map(source => `<li><a href="${source.url}">${source.label}</a></li>`).join('')}</ul>
    </section>` : ''}`;
  mountReader(entries(lesson), question ? theoryQuestionUrl(subject, lesson, question) : '', {
    plan: Boolean(question),
    previousNext: question && theoryLessons[subject.id].includes(lesson)
      ? theoryLessons[subject.id].flatMap(entries) : undefined
  });
  drawTheoryGraphs(theory);
}

const muscleGraphAxes = {
  xMax: 10,
  yRange: [0, 2.5],
  xLabel: 'Время',
  yLabel: 'Напряжение',
  guides: []
};

const theoryGraphs = {
  pressureDrop: {
    xMax: 6, yRange: [0, 115],
    yLabel: 'Среднее давление, мм рт. ст.', xLabel: 'По ходу крови →',
    guides: [100, 60, 30, 10].map(value => ({value, label: String(value)})),
    curve: [[0, 100], [1, 96], [2, 85], [2.4, 65], [3, 32], [4, 14], [5, 7], [6, 2]],
    markers: [[0, 100, 'Аорта'], [2, 85, 'Артериолы'], [3, 32, 'Капилляры'], [5, 7, 'Вены']]
  },
  flowVelocity: {
    xMax: 6, yRange: [0, 40],
    yLabel: 'Линейная скорость, см/с', xLabel: 'По ходу крови →',
    guides: [30, 20, 10].map(value => ({value, label: String(value)})),
    curve: [[0, 30], [1, 18], [2, 1], [3, 0.03], [4, 0.3], [5, 6], [6, 18]],
    markers: [[0, 30, 'Аорта'], [3, 0.03, 'Капилляры'], [5, 6, 'Вены']]
  },
  arterialPulse: {
    xMax: 8, yRange: [70, 135],
    yLabel: 'Давление в аорте, мм рт. ст.', xLabel: 'Один цикл →',
    guides: [120, 100, 80].map(value => ({value, label: String(value)})),
    curve: [[0, 80], [0.4, 88], [0.85, 111], [1.2, 119], [1.5, 120],
      [2, 118], [2.7, 111], [3.1, 107], [3.35, 101], [3.55, 104],
      [3.85, 105], [4.3, 102], [5.5, 92], [6.8, 85], [8, 80]],
    markers: [[0.55, 96, '1'], [1.5, 120, '2'], [3.35, 101, '3', 28], [3.85, 105, '4'], [5.5, 92, '5']]
  },
  jugularPulse: {
    xMax: 8, yRange: [0, 10],
    yLabel: 'Яремная пульсация, усл. ед.', xLabel: 'Один цикл →',
    guides: [],
    curve: [[0, 4], [0.4, 5], [0.9, 8], [1.15, 7], [1.6, 5], [2, 6],
      [2.3, 5.2], [3.1, 1.6], [3.55, 1.9], [4.6, 4.7], [5.2, 7],
      [5.45, 6.5], [6.2, 2], [6.6, 2.4], [7.4, 3.5], [8, 4]],
    markers: [[0.9, 8, 'a'], [2, 6, 'c'], [3.1, 1.6, 'x'], [5.2, 7, 'v'], [6.2, 2, 'y']]
  },
  ventricularVolume: {
    xMax: 0.8,
    yRange: [30, 140],
    xLabel: 'Время, с',
    yLabel: 'Объём левого желудочка, мл',
    guides: [{value: 120, label: '120'}, {value: 50, label: '50'}],
    curve: [
      [0, 120], [0.08, 120], [0.12, 104], [0.16, 81], [0.20, 66],
      [0.26, 55], [0.33, 50], [0.45, 50], [0.49, 77], [0.53, 94],
      [0.57, 100], [0.70, 105], [0.75, 115], [0.8, 120]
    ],
    markers: [[0.08, 120, '1'], [0.33, 50, '2'], [0.45, 50, '3'], [0.70, 105, '4']]
  },
  ventricularPotential: {
    xMax: 340,
    yRange: [-100, 50],
    xLabel: 'Время, мс',
    yLabel: 'Потенциал мембраны, мВ',
    guides: [{value: 30, label: '+30'}, {value: 0, label: '0'}, {value: -90, label: '−90'}],
    curve: [
      [0, -90], [20, -90], [23, 30], [35, 10], [60, 6], [130, 1],
      [180, -6], [205, -18], [230, -46], [250, -77], [270, -90], [340, -90]
    ],
    markers: [[22, -35, '0'], [35, 10, '1'], [110, 3, '2 · плато'], [230, -46, '3'], [285, -90, '4']]
  },
  shuntingInhibition: {
    xMax: 8,
    yRange: [-1, 3.2],
    xLabel: 'Время',
    yLabel: 'Сдвиг потенциала от покоя',
    guides: [{value: 0, label: 'Покой'}, {value: 2.8, label: 'Порог'}],
    stimulusRows: [[1.3]],
    curve: [
      [0, 0], [1.3, 0], [1.7, 0.9], [2.05, 2.16], [2.38, 2.45], [2.75, 2.28],
      [3.25, 1.65], [3.9, 0.98], [4.65, 0.48], [5.45, 0.18], [6.4, 0.03], [8, 0]
    ],
    comparison: [
      [0, 0], [1.3, 0], [1.7, 0.55], [2.05, 0.96], [2.38, 1.08], [2.75, 0.87],
      [3.25, 0.55], [3.9, 0.2], [4.65, 0.04], [5.45, 0], [8, 0]
    ],
    markers: []
  },
  reflexSummation: {
    xMax: 10,
    yRange: [0, 3.2],
    xLabel: 'Время',
    yLabel: 'Деполяризация',
    guides: [{value: 2.8, label: 'Порог'}],
    stimulusRows: [[1, 2.65], [1, 6]],
    curve: [
      [0, 0], [1, 0], [1.32, 0.6], [1.7, 1.65], [1.95, 1.72], [2.28, 1.53],
      [2.65, 1.22], [2.98, 1.72], [3.36, 2.55], [3.6, 2.62], [3.95, 2.47],
      [4.5, 1.69], [5.15, 0.94], [6, 0.35], [7, 0.06], [7.6, 0], [10, 0]
    ],
    comparison: [
      [0, 0], [1, 0], [1.32, 0.6], [1.7, 1.65], [1.95, 1.72], [2.28, 1.53],
      [2.65, 1.22], [3.2, 0.8], [3.9, 0.36], [4.6, 0.12], [5.4, 0], [6, 0],
      [6.32, 0.6], [6.7, 1.65], [6.95, 1.72], [7.28, 1.53], [7.65, 1.22],
      [8.2, 0.8], [8.9, 0.36], [9.6, 0.12], [10, 0.03]
    ],
    markers: []
  },
  action: {
    xMax: 8,
    yRange: [-100, 50],
    xLabel: 'Время',
    yLabel: 'Потенциал, мВ',
    guides: [
      {value: 0, label: '0'},
      {value: -55, label: '−55'},
      {value: -70, label: '−70'}
    ],
    curve: [
      [0, -70], [0.8, -70], [1.12, -67], [1.46, -62], [1.8, -55],
      [2, -38], [2.19, -6], [2.37, 22], [2.52, 33], [2.66, 30], [2.81, 19],
      [3, 0], [3.25, -24], [3.5, -46], [3.75, -65], [4.1, -79],
      [4.45, -82], [4.9, -81], [5.4, -78], [6.05, -74], [6.8, -71], [8, -70]
    ],
    comparison: [
      [0, -70], [0.8, -70], [1.12, -67], [1.46, -64], [1.8, -63],
      [2.15, -64], [2.55, -66], [3.1, -68], [4, -70], [8, -70]
    ],
    markers: [
      [1.8, -55, '1'], [2.52, 33, '2'], [3.25, -24, '3'], [4.45, -82, '4']
    ]
  },
  duration: {
    xMax: 6,
    yRange: [0, 5],
    xLabel: 'Длительность импульса',
    yLabel: 'Пороговая сила тока',
    guides: [
      {value: 1, label: 'R'},
      {value: 2, label: '2R', to: 1}
    ],
    curve: Array.from({length: 116}, (_, index) => {
      const duration = 0.25 + 0.05 * index;
      return [duration, 1 + 1 / duration];
    }),
    xGuide: {value: 1, to: 2, label: 'Хронаксия'},
    markers: [[1, 2]]
  },
  muscleTwitch: {
    ...muscleGraphAxes,
    yRange: [0, 1.4],
    stimulusRows: [[1]],
    curve: [
      [0, 0], [1.65, 0], [1.9, 0.06], [2.26, 0.28], [2.65, 0.67],
      [3.15, 0.95], [3.55, 1], [3.95, 0.94], [4.5, 0.73], [5.1, 0.46],
      [5.8, 0.23], [6.55, 0.09], [7.4, 0.02], [8, 0], [10, 0]
    ],
    markers: [[1.32, 0, '1'], [2.65, 0.67, '2'], [5.1, 0.46, '3']]
  },
  muscleSummation: {
    ...muscleGraphAxes,
    yRange: [0, 1.9],
    stimulusRows: [[0.35, 2.25], [0.35, 5.1]],
    curve: [
      [0, 0], [0.65, 0], [0.95, 0.2], [1.35, 0.79], [1.75, 1],
      [2.18, 0.87], [2.55, 0.67], [2.9, 1.03], [3.3, 1.5], [3.72, 1.63],
      [4.18, 1.51], [4.8, 1.08], [5.5, 0.58], [6.15, 0.26], [7.1, 0.05], [8, 0], [10, 0]
    ],
    comparison: [
      [0, 0], [0.65, 0], [0.95, 0.2], [1.35, 0.79], [1.75, 1], [2.18, 0.87],
      [2.9, 0.44], [3.55, 0.16], [4.3, 0.03], [4.85, 0], [5.4, 0],
      [5.7, 0.2], [6.1, 0.79], [6.5, 1], [6.93, 0.87], [7.65, 0.44],
      [8.3, 0.16], [9.05, 0.03], [9.6, 0], [10, 0]
    ],
    markers: []
  },
  muscleTetanus: {
    ...muscleGraphAxes,
    stimulusRows: [[0.35, 0.9, 1.45, 2, 2.55, 3.1, 3.65, 4.2, 4.75, 5.3, 5.85, 6.4, 6.95], [0.35, 1.65, 2.95, 4.25, 5.55, 6.85]],
    curve: [
      [0, 0], [0.65, 0], [0.95, 0.2], [1.3, 0.7], [1.65, 1.2], [2.1, 1.66],
      [2.6, 1.99], [3.2, 2.14], [4, 2.2], [7.24, 2.2], [7.65, 1.93],
      [8.15, 1.37], [8.72, 0.73], [9.3, 0.23], [10, 0]
    ],
    comparison: [
      [0, 0], [0.65, 0], [0.95, 0.2], [1.35, 0.79], [1.75, 1], [1.95, 0.95],
      [2.35, 1.35], [2.67, 1.48], [3.25, 1.13], [3.65, 1.55], [3.98, 1.68],
      [4.55, 1.29], [4.95, 1.65], [5.28, 1.78], [5.85, 1.36], [6.25, 1.7],
      [6.58, 1.82], [7.15, 1.39], [7.55, 1.7], [7.88, 1.82], [8.4, 1.51],
      [9, 0.83], [9.55, 0.3], [10, 0.04]
    ],
    markers: []
  },
  endPlate: {
    xMax: 8,
    yRange: [-100, 55],
    xLabel: 'Время',
    yLabel: 'Потенциал мышечной мембраны',
    guides: [
      {value: -55, label: 'Порог'},
      {value: -85, label: 'Покой'}
    ],
    curve: [
      [0, -85], [1, -85], [1.32, -82], [1.62, -72], [1.94, -55], [2.12, -29],
      [2.32, 13], [2.49, 33], [2.66, 26], [2.86, 2], [3.15, -42],
      [3.46, -68], [3.85, -81], [4.25, -85], [8, -85]
    ],
    comparison: [
      [0, -85], [1, -85], [1.32, -83], [1.68, -76], [2.12, -67], [2.54, -65],
      [3.12, -69], [3.86, -76], [4.72, -81], [5.6, -84], [6.5, -85], [8, -85]
    ],
    markers: [[1.94, -55, '1'], [2.49, 33, '2'], [2.54, -65, '3']]
  },
  muscleFrequency: {
    ...muscleGraphAxes,
    xLabel: 'Частота стимуляции',
    curve: [
      [0, 0], [1, 0.3], [2, 0.63], [3, 1.13], [4, 1.67], [5, 2.05],
      [5.7, 2.15], [6.3, 2.09], [7, 1.81], [7.65, 1.29], [8.25, 0.79],
      [9, 0.37], [10, 0.19]
    ],
    markers: [[5.7, 2.15, '1'], [9, 0.37, '2']]
  }
};

function drawTheoryGraphs(container) {
  for (const canvas of container.querySelectorAll('[data-theory-graph]')) {
    const graph = theoryGraphs[canvas.dataset.theoryGraph];
    const pen = canvas.getContext('2d');
    if (!pen) continue;

    const colors = getComputedStyle(canvas);
    const ink = colors.color;
    const accent = colors.getPropertyValue('--accent').trim();
    const [minY, maxY] = graph.yRange;
    const bounds = {left: 100, right: 674, top: 60, bottom: 292};
    const x = value => bounds.left + value / graph.xMax * (bounds.right - bounds.left);
    const y = value => bounds.bottom - (value - minY) / (maxY - minY) * (bounds.bottom - bounds.top);
    const stroke = (points, color, width, dash = []) => {
      pen.beginPath();
      pen.setLineDash(dash);
      pen.strokeStyle = color;
      pen.lineWidth = width;
      for (const [px, py] of points) pen.lineTo(px, py);
      pen.stroke();
    };

    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.font = '25px system-ui, sans-serif';
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    pen.fillStyle = ink;
    pen.textAlign = 'left';
    pen.fillText(graph.yLabel, bounds.left, 36);
    pen.textAlign = 'right';
    pen.fillText(graph.xLabel, bounds.right, graph.stimulusRows ? 352 : 341);

    const guideColor = colors.getPropertyValue('--theory-guide').trim();
    for (const guide of graph.guides) {
      const level = y(guide.value);
      stroke([[bounds.left, level], [x(guide.to ?? graph.xMax), level]], guideColor, 2, [7, 7]);
      pen.fillText(guide.label, bounds.left - 10, level + 8);
    }

    if (graph.xGuide) {
      const {value, to, label} = graph.xGuide;
      const position = x(value);
      stroke([[position, bounds.bottom], [position, y(to)]], guideColor, 2, [7, 7]);
      pen.textAlign = 'center';
      pen.fillText(label, position, 321);
    }

    stroke([[bounds.left, bounds.top], [bounds.left, bounds.bottom], [bounds.right, bounds.bottom]], ink, 2);
    for (const [index, stimuli] of (graph.stimulusRows ?? []).entries()) {
      const top = bounds.bottom + 8 + index * 14;
      for (const time of stimuli) {
        stroke([[x(time), top], [x(time), top + 8]], index === 0 ? accent : ink, 3);
      }
    }
    if (graph.comparison) {
      stroke(graph.comparison.map(([time, value]) => [x(time), y(value)]), ink, 3, [8, 7]);
    }
    stroke(graph.curve.map(([time, value]) => [x(time), y(value)]), accent, 5);
    for (const [time, value, label, labelOffsetY = -9] of graph.markers) {
      const px = x(time);
      const py = y(value);
      pen.beginPath();
      pen.fillStyle = accent;
      pen.arc(px, py, 5, 0, Math.PI * 2);
      pen.fill();
      if (label) {
        pen.textAlign = 'left';
        pen.fillText(label, px + 11, py + labelOffsetY);
      }
    }
  }
}
