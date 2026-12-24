const krebsReactions = [
  {
    enzyme: 'Цитратсинтаза', type: 'Конденсация и гидролиз', product: 'citrate',
    frames: [
      {title: 'Субстраты', molecule: 'oxalo', active: [1, 4], partner: 'acetyl', partnerActive: [0], events: ['H₂O участвует в гидролизе'],
        text: 'У оксалоацетата выделена карбонильная группа C=O. У ацетил-КоА выделен метильный углерод, который образует с ней связь.'},
      {title: 'Новая связь C–C', molecule: 'citryl', active: [2, 3, 5], events: ['Связь C–C образована'],
        text: 'Метильный углерод ацетильной группы соединяется с карбонильным углеродом оксалоацетата. На месте C=O появляется OH. Возникает цитрил-КоА.'},
      {title: 'Гидролиз тиоэфира', molecule: 'citrate', active: [4], events: ['H₂O израсходована', 'КоА-SH освобождён'],
        text: 'Вода участвует в разрыве тиоэфирной связи цитрил-КоА. Образуются цитрат и свободный кофермент A.'}
    ]
  },
  {
    enzyme: 'Аконитаза', type: 'Изомеризация', product: 'isocitrate',
    frames: [
      {title: 'Субстрат', molecule: 'citrate', leaving: [5], active: [1, 2],
        text: 'Отмечены гидроксильная группа и соседние углероды. Между этими углеродами появится двойная связь.'},
      {title: 'Удаление воды', molecule: 'aconitate', active: [1, 2], events: ['H₂O отщепилась'],
        text: 'Аконитаза удаляет воду из цитрата, образуя цис-аконитат с двойной связью C=C.'},
      {title: 'Присоединение воды', molecule: 'isocitrate', active: [1, 5], events: ['H₂O присоединилась'],
        text: 'Вода присоединяется по двойной связи. Группа OH оказывается у соседнего углерода. Образуется (2R,3S)-изоцитрат.'}
    ]
  },
  {
    enzyme: 'Изоцитратдегидрогеназа', type: 'Окислительное декарбоксилирование', product: 'ketoglutarate',
    frames: [
      {title: 'Субстрат', molecule: 'isocitrate', active: [1, 5], leaving: [6], events: ['NAD⁺ принимает гидрид'],
        text: 'Выделена группа CH–OH, которая окисляется. Оранжевым отмечена боковая карбоксильная группа, которая уйдёт в CO₂.'},
      {title: 'Образование NADH', molecule: 'oxalosuccinate', active: [1, 5], leaving: [6], events: ['NAD⁺ → NADH'],
        text: 'Группа CH–OH превращается в C=O. Гидрид переносится на NAD⁺, образуется NADH, а углеродный скелет пока сохраняет шесть атомов.'},
      {title: 'Отщепление CO₂', molecule: 'ketoglutarate', active: [2], partner: 'co2', partnerLeaving: [1], events: ['CO₂ №1', 'NADH №1'],
        text: 'Из оксалосукцината уходит боковая карбоксильная группа. Её углерод оказывается в CO₂, а в α-кетоглутарате остаются пять атомов углерода.'}
    ]
  },
  {
    enzyme: 'α-Кетоглутаратдегидрогеназный комплекс', type: 'Окислительное декарбоксилирование', product: 'succinyl',
    frames: [
      {title: 'Субстрат', molecule: 'ketoglutarate', active: [1, 5], leaving: [0], events: ['КоА-SH', 'NAD⁺'],
        text: 'Оранжевым отмечена карбоксильная группа рядом с C=O. Именно её углерод уйдёт во второй CO₂.'},
      {title: 'Отщепление CO₂ и образование NADH', molecule: 'succinyl', active: [0, 1, 5], partner: 'co2', partnerLeaving: [1], events: ['CO₂ №2', 'NAD⁺ → NADH №2'],
        text: 'После декарбоксилирования остаток передаётся на КоА и образует тиоэфир. Электроны через кофакторы комплекса попадают на NAD⁺.'}
    ]
  },
  {
    enzyme: 'Сукцинил-КоА-синтетаза', type: 'Субстратное фосфорилирование', product: 'succinate',
    frames: [
      {title: 'Субстрат', molecule: 'succinyl', active: [1, 5], leaving: [0], events: ['GDP + Pᵢ'],
        text: 'Выделена тиоэфирная связь. Неорганический фосфат замещает КоА, а фосфорильная группа через фермент передаётся на GDP.'},
      {title: 'Образование GTP', molecule: 'succinate', active: [0], events: ['GDP → GTP', 'КоА-SH освобождён'],
        text: 'Остаётся сукцинат, а фосфорилирование даёт GTP. ATP-образующая изоформа использует ADP и образует ATP.'}
    ]
  },
  {
    enzyme: 'Сукцинатдегидрогеназа', type: 'Окисление', product: 'fumarate',
    frames: [
      {title: 'Субстрат', molecule: 'succinate', active: [1, 2], events: ['FAD связан с ферментом'],
        text: 'Выделены соседние группы CH₂. От каждой из них удаляется по одному атому водорода.'},
      {title: 'Образование двойной связи', molecule: 'fumarate', active: [1, 2], events: ['FAD → FADH₂'],
        text: 'Между двумя углеродами появляется двойная связь. Связанный с ферментом FAD восстанавливается и затем передаёт электроны по комплексу II на убихинон.'}
    ]
  },
  {
    enzyme: 'Фумараза', type: 'Гидратация', product: 'malate',
    frames: [
      {title: 'Субстраты', molecule: 'fumarate', active: [1, 2], partner: 'water', partnerActive: [1],
        text: 'Вода присоединяется по двойной связи транс-фумарата.'},
      {title: 'Присоединение воды', molecule: 'malate', active: [1, 2, 4], events: ['H₂O израсходована'],
        text: 'Один углерод получает OH, другой — H. Двойная связь становится одинарной, образуется (S)-малат.'}
    ]
  },
  {
    enzyme: 'Малатдегидрогеназа', type: 'Окисление', product: 'oxalo',
    frames: [
      {title: 'Субстрат', molecule: 'malate', active: [1, 4], events: ['NAD⁺ принимает гидрид'],
        text: 'Гидроксильная группа и несущий её углерод выделены на схеме.'},
      {title: 'Образование оксалоацетата и NADH', molecule: 'oxalo', active: [1, 4], events: ['NAD⁺ → NADH №3'],
        text: 'Группа CH–OH снова превращается в C=O. Образуется NADH. Оксалоацетат готов принять следующую ацетильную группу.'}
    ]
  }
];

const krebsCofactors = [
  ['Ацетил-КоА', 'C00024'], ['КоА-SH', 'C00010'], ['Сукцинил-КоА', 'C00091'],
  ['NAD⁺', 'C00003'], ['NADH', 'C00004'], ['FAD', 'C00016'], ['FADH₂', 'C01352'],
  ['GDP', 'C00035'], ['GTP', 'C00044'], ['Pᵢ', 'C00009'], ['ADP', 'C00008'], ['ATP', 'C00002']
];

function mountKrebs(container, subject) {
  const count = krebsReactions.length;
  const last = count - 1;
  let index = 0;
  let frameIndex = 0;
  let timer;
  let playing = false;
  let tour = false;

  container.innerHTML = `
    <a class="back" href="#${subject.id}">← ${subject.name}</a>
    <div class="cycle-heading">
      <div>
        <span class="material-type">Интерактивная симуляция</span>
        <h1 tabindex="-1">Цикл Кребса</h1>
        <p>Проследи, как меняются связи и группы в каждой из восьми реакций.</p>
      </div>
      <a class="secondary-button" href="#${subject.id}/tests/krebs-cycle">Тест по циклу Кребса ↗</a>
    </div>

    <section class="cycle-overview">
      <div class="cycle-section-head">
        <div>
          <h2 tabindex="-1">Общий план цикла</h2>
          <p>Выбери продукт реакции на схеме, чтобы рассмотреть её крупнее.</p>
        </div>
        <div class="cycle-actions">
          <button type="button" class="secondary-button cycle-first">Первая реакция</button>
          <button type="button" class="primary-button cycle-tour">Воспроизвести весь цикл</button>
        </div>
      </div>
      <div class="cycle-map">
        ${krebsReactions.map((reaction, i) => `
          <button type="button" class="cycle-map-card" data-reaction="${i}" aria-label="Реакция ${i + 1}. ${krebsStructures[reaction.product].name}">
            <span class="cycle-map-label"><span>${String(i + 1).padStart(2, '0')}</span><strong>${krebsStructures[reaction.product].name}</strong></span>
            ${krebsStructure(reaction.product)}
          </button>`).join('')}
      </div>
      <p class="cycle-overview-note">После восьмой реакции оксалоацетат возвращается к первой.</p>
    </section>

    <section class="cycle-lab" hidden>
      <div class="cycle-section-head">
        <div>
          <button type="button" class="cycle-overview-link">← К общей схеме</button>
          <p class="cycle-step"></p>
          <h2 class="cycle-enzyme" tabindex="-1"></h2>
        </div>
        <div class="cycle-actions">
          <button type="button" class="secondary-button cycle-prev">← Предыдущая</button>
          <button type="button" class="primary-button cycle-play">Запустить реакцию</button>
          <button type="button" class="secondary-button cycle-next">Следующая →</button>
        </div>
      </div>
      <div class="cycle-zoom">
        <div class="cycle-frame-bar">
          <div class="cycle-reaction-tabs" aria-label="Реакции цикла">
          ${krebsReactions.map((reaction, i) => `<button type="button" data-reaction="${i}"
            aria-label="Реакция ${i + 1}. ${krebsStructures[reaction.product].name}">${i + 1}</button>`).join('')}
          </div>
          <button type="button" class="secondary-button cycle-frame-next">Следующий кадр ↓</button>
        </div>
        <div class="cycle-scene"></div>
        <div class="cycle-explanation" aria-live="polite"></div>
        <div class="cycle-legend">
          <span><i></i> Связь или группа меняется</span>
          <span><i></i> Группа отщепляется</span>
        </div>
      </div>
    </section>

    <section class="cycle-yield">
      <div><h2>За один оборот</h2><p>На одну молекулу ацетил-КоА</p></div>
      <dl><div><dt>NADH</dt><dd>3</dd></div><div><dt>FADH₂</dt><dd>1</dd></div>
        <div><dt>GTP / ATP</dt><dd>1</dd></div><div><dt>CO₂</dt><dd>2</dd></div></dl>
    </section>
    <details class="cycle-reference">
      <summary>Обозначения и полные структуры кофакторов</summary>
      <p>На схеме карбоксильные группы записаны как COO⁻, часть молекулы кофермента A сокращена до «КоА». Стереохимия изоцитрата и малата указана в описаниях реакций.</p>
      <ul>${krebsCofactors.map(([name, id]) => `<li><a href="https://www.kegg.jp/entry/${id}">${name} ↗</a></li>`).join('')}</ul>
    </details>
    <p class="cycle-source"><a class="source" href="https://openstax.org/books/organic-chemistry/pages/29-7-the-citric-acid-cycle">Реакции и механизмы · OpenStax ↗</a></p>`;

  const overview = container.querySelector('.cycle-overview');
  const lab = container.querySelector('.cycle-lab');
  const step = container.querySelector('.cycle-step');
  const enzyme = container.querySelector('.cycle-enzyme');
  const scene = container.querySelector('.cycle-scene');
  const explanation = container.querySelector('.cycle-explanation');
  const previous = container.querySelector('.cycle-prev');
  const next = container.querySelector('.cycle-next');
  const play = container.querySelector('.cycle-play');
  const nextFrame = container.querySelector('.cycle-frame-next');
  const reactionTabs = [...lab.querySelectorAll('[data-reaction]')];

  function cancelPlayback() {
    clearTimeout(timer);
    playing = false;
  }

  function renderFrame() {
    const reaction = krebsReactions[index];
    const frame = reaction.frames[frameIndex];
    const molecule = krebsStructures[frame.molecule];
    const finished = frameIndex === reaction.frames.length - 1;
    const eventTags = frame.events?.map(event => {
      const tone = event.startsWith('CO₂') ? 'leaving' : 'active';
      return `<span class="cycle-event ${tone}">${event}</span>`;
    }).join('') || '';

    step.textContent = `Реакция ${index + 1} из ${count} · ${reaction.type}`;
    enzyme.textContent = reaction.enzyme;
    reactionTabs.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    previous.disabled = index === 0;
    next.disabled = index === last;
    nextFrame.disabled = finished;
    play.textContent = playing ? 'Пауза' : finished ? 'Повторить реакцию' :
      frameIndex === 0 ? 'Запустить реакцию' : 'Продолжить';
    explanation.setAttribute('aria-live', playing ? 'off' : 'polite');

    scene.innerHTML = `
      <div class="cycle-phase"><span>${frameIndex + 1} / ${reaction.frames.length}</span> ${frame.title}</div>
      <div class="cycle-molecules ${finished ? 'is-product' : ''}">
        <div class="cycle-molecule-panel">
          ${krebsStructure(frame.molecule, frame)}
          <strong>${molecule.name}</strong>
        </div>
        ${frame.partner ? `
          <span class="cycle-molecule-plus" aria-hidden="true">+</span>
          <div class="cycle-molecule-panel ${frame.partner === 'co2' ? 'is-detached' : ''}">
            ${krebsStructure(frame.partner, {active: frame.partnerActive, leaving: frame.partnerLeaving})}
            <strong>${krebsStructures[frame.partner].name}</strong>
          </div>` : ''}
      </div>
      <div class="cycle-events">${eventTags}</div>
      ${frame.events?.some(event => event.startsWith('NAD⁺ → NADH')) ? `
        <div class="cycle-redox">
          <div class="cycle-redox-label"><strong>Куда переходит гидрид</strong><span>H⁻ присоединяется к C4 никотинамидного кольца. R — остальная часть кофермента.</span></div>
          <div class="cycle-redox-graphs">
            <div>${krebsStructure('nad', {active: [0, 3]})}<strong>NAD⁺</strong></div>
            <span class="cycle-redox-arrow" aria-hidden="true">→</span>
            <div>${krebsStructure('nadh', {active: [0, 3]})}<strong>NADH</strong></div>
          </div>
        </div>` : ''}`;
    explanation.textContent = frame.text;
  }

  function selectReaction(reactionIndex) {
    index = reactionIndex;
    frameIndex = 0;
    overview.hidden = true;
    lab.hidden = false;
    renderFrame();
    enzyme.focus({preventScroll: true});
    lab.scrollIntoView({block: 'nearest'});
  }

  function showOverview() {
    cancelPlayback();
    tour = false;
    overview.hidden = false;
    lab.hidden = true;
    const heading = overview.querySelector('h2');
    heading.focus({preventScroll: true});
    overview.scrollIntoView({block: 'nearest'});
  }

  function advance() {
    const frames = krebsReactions[index].frames;
    if (frameIndex < frames.length - 1) {
      frameIndex += 1;
    } else {
      index += 1;
      frameIndex = 0;
    }

    const atProduct = frameIndex === krebsReactions[index].frames.length - 1;
    if (atProduct && (!tour || index === last)) {
      cancelPlayback();
      tour = false;
      renderFrame();
      return;
    }
    renderFrame();
    timer = setTimeout(advance, atProduct ? 3000 : 2400);
  }

  function startPlayback() {
    playing = true;
    renderFrame();
    timer = setTimeout(advance, 1700);
  }

  function selectManually(reactionIndex) {
    cancelPlayback();
    tour = false;
    selectReaction(reactionIndex);
  }

  container.querySelectorAll('[data-reaction]').forEach(button => {
    button.addEventListener('click', () => selectManually(Number(button.dataset.reaction)));
  });
  container.querySelector('.cycle-first').addEventListener('click', () => selectManually(0));
  container.querySelector('.cycle-tour').addEventListener('click', () => {
    tour = true;
    selectReaction(0);
    startPlayback();
  });
  container.querySelector('.cycle-overview-link').addEventListener('click', showOverview);
  previous.addEventListener('click', () => selectManually(index - 1));
  next.addEventListener('click', () => selectManually(index + 1));
  nextFrame.addEventListener('click', () => {
    cancelPlayback();
    tour = false;
    frameIndex += 1;
    renderFrame();
    if (nextFrame.disabled) play.focus({preventScroll: true});
  });
  play.addEventListener('click', () => {
    if (playing) {
      cancelPlayback();
      renderFrame();
      return;
    }
    const atProduct = frameIndex === krebsReactions[index].frames.length - 1;
    if (atProduct && !tour) frameIndex = 0;
    startPlayback();
  });

  return cancelPlayback;
}

const simulations = {
  biochemistry: {
    id: 'krebs-simulation',
    title: 'Цикл Кребса',
    description: 'Структурные формулы и анимация каждой реакции, от оксалоацетата до его регенерации.',
    caption: '8 реакций',
    mount: mountKrebs
  }
};
