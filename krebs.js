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
  const formulaIds = ['acetyl', ...krebsReactions.map(({product}) => product),
    'citryl', 'aconitate', 'oxalosuccinate', 'water', 'co2', 'nad', 'nadh'];
  const view = {index: 0, frame: 0, zoom: 0, mix: 1, previous: null, transport: null};
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 'overview';
  let guided = false;
  let animation = null;
  let request = 0;
  let paused = false;

  container.innerHTML = `
    <a class="back" href="#${subject.id}">← ${subject.name}</a>
    <div class="cycle-heading">
      <div>
        <span class="material-type">Интерактивная симуляция</span>
        <h1 tabindex="-1">Цикл Кребса</h1>
        <p>Проследи путь двух углеродов ацетил-КоА за первый оборот.</p>
      </div>
      <a class="secondary-button" href="#${subject.id}/tests/krebs-cycle">Тест по циклу Кребса ↗</a>
    </div>

    <section class="motion-shell">
      <div class="motion-toolbar">
        <div class="motion-overview-tools">
          <div>
            <h2 tabindex="-1">Кольцо реакций</h2>
            <p>Выбери реакцию или пройди весь цикл в своём темпе.</p>
          </div>
          <div class="cycle-actions">
            <button type="button" class="secondary-button motion-first">Первая реакция</button>
            <button type="button" class="primary-button motion-tour">Весь цикл</button>
          </div>
        </div>
        <div class="motion-reaction-tools" hidden>
          <div>
            <button type="button" class="motion-back">← К кольцу</button>
            <h2 class="motion-step"></h2>
          </div>
          <div class="cycle-actions">
            <button type="button" class="secondary-button motion-prev" aria-label="Предыдущая реакция">←</button>
            <button type="button" class="primary-button motion-play"></button>
            <button type="button" class="secondary-button motion-next" aria-label="Следующая реакция">→</button>
          </div>
        </div>
      </div>

      <div class="motion-caption" hidden></div>

      <div class="motion-stage">
        <canvas aria-hidden="true"></canvas>
        <div class="motion-center" aria-hidden="true">
          <span>ПЕРВЫЙ ОБОРОТ</span>
          <strong>Цикл Кребса</strong>
          <small>8 реакций</small>
        </div>
        <div class="motion-ring" aria-label="Выбор реакции">
          ${krebsReactions.map((reaction, i) => `
            <button type="button" class="motion-node" data-reaction="${i}" aria-label="Реакция ${i + 1}. ${krebsStructures[reaction.product].name}">
              <span>${String(i + 1).padStart(2, '0')}</span><strong>${krebsStructures[reaction.product].name}</strong>
            </button>`).join('')}
        </div>
        <div class="motion-enzyme" hidden><span>Фермент</span><strong></strong></div>
        <div class="motion-key">
          <span><b>C₁</b> карбонильный</span>
          <span><b>C₂</b> метильный</span>
        </div>
      </div>

      <div class="motion-description" aria-live="polite">
        <div class="motion-phase"></div>
        <p class="motion-note">Обе метки принадлежат ацетил-КоА. В первом обороте эти углероды остаются в цикле, а CO₂ выделяется из исходного оксалоацетата.</p>
        <div class="motion-events"></div>
        <div class="motion-bond-key" hidden><span>Образуется связь</span><span>Рвётся связь</span></div>
      </div>
    </section>

    <section class="cycle-yield">
      <div><h2>За один оборот</h2><p>На одну молекулу ацетил-КоА</p></div>
      <dl><div><dt>NADH</dt><dd>3</dd></div><div><dt>FADH₂</dt><dd>1</dd></div>
        <div><dt>GTP / ATP</dt><dd>1</dd></div><div><dt>CO₂</dt><dd>2</dd></div></dl>
    </section>
    <details class="cycle-reference">
      <summary>Структурные формулы, метки и кофакторы</summary>
      <p>После симметричного сукцината возможны две ориентации меток. В анимации показана одна из них. Гидрогены в группах CH₂, CH₃ и OH записаны сокращённо.</p>
      <div class="motion-formulas">${formulaIds.map(id => `
        <div><strong>${krebsStructures[id].name}</strong>${krebsStructure(id)}</div>`).join('')}</div>
      <ul>${krebsCofactors.map(([name, id]) => `<li><a href="https://www.kegg.jp/entry/${id}">${name} ↗</a></li>`).join('')}</ul>
    </details>
    <p class="cycle-source">
      <a class="source" href="https://openstax.org/books/organic-chemistry/pages/29-7-the-citric-acid-cycle">Реакции и механизмы · OpenStax ↗</a>
      <a class="source" href="https://ocw.mit.edu/courses/5-07sc-biological-chemistry-i-fall-2013/fe54093ead38e6fa34d6e5088ce05d30_4BwB43Smu7o.pdf#page=4">Путь углерода · MIT OpenCourseWare ↗</a>
    </p>`;

  const find = selector => container.querySelector(selector);
  const ringButtons = [...container.querySelectorAll('.motion-node')];
  const overview = find('.motion-overview-tools');
  const controls = find('.motion-reaction-tools');
  const center = find('.motion-center');
  const ring = find('.motion-ring');
  const enzyme = find('.motion-enzyme');
  const caption = find('.motion-caption');
  const phase = find('.motion-phase');
  const note = find('.motion-note');
  const events = find('.motion-events');
  const play = find('.motion-play');
  const previous = find('.motion-prev');
  const next = find('.motion-next');
  const bondKey = find('.motion-bond-key');
  const defaultNote = note.textContent;
  const canvas = createKrebsCanvas(find('canvas'), ringButtons, () => view, zoom => {
    ring.style.opacity = String(Math.max(0, 1 - zoom * 1.8));
    center.style.opacity = view.transport ? '0' : ring.style.opacity;
    enzyme.style.opacity = String(Math.max(0, (zoom - .40) / .60));
  });

  function frameFinished() {
    return view.frame === krebsReactions[view.index].frames.length - 1;
  }

  function productName(index) {
    return krebsStructures[krebsReactions[index].product].name;
  }

  function formatMolecules(index, frameIndex) {
    const frame = krebsReactions[index].frames[frameIndex];
    const partner = krebsMotionDetails[index][frameIndex].partner ?? frame.partner;
    const names = [krebsStructures[frame.molecule].name];
    if (partner) names.push(krebsStructures[partner].name);
    return names.join(' + ');
  }

  function updateControls() {
    const finished = frameFinished();
    const onRing = mode === 'overview';
    const movingProduct = Boolean(view.transport);
    overview.hidden = !onRing;
    controls.hidden = onRing;
    caption.hidden = onRing;
    ring.inert = !onRing;
    ring.dataset.transport = String(movingProduct);
    for (const [i, button] of ringButtons.entries()) {
      button.classList.toggle('is-current', i === (view.transport?.to ?? view.index));
      button.classList.toggle('is-passed', guided && i < (view.transport?.to ?? view.index));
    }
    enzyme.hidden = onRing || mode === 'arrived' || mode === 'complete';
    bondKey.hidden = mode !== 'reaction';
    previous.hidden = next.hidden = guided || mode !== 'reaction';
    previous.disabled = view.index === 0 || Boolean(animation);
    next.disabled = view.index === last || Boolean(animation);
    if (animation) play.textContent = paused ? 'Продолжить движение' : 'Пауза';
    else if (mode === 'arrived') play.textContent = `Приблизить реакцию ${view.transport.to + 1}`;
    else if (mode === 'complete') play.textContent = 'К общему плану';
    else if (!finished) play.textContent = 'Выполнить превращение';
    else if (guided) play.textContent = view.index === last ? 'Завершить оборот' : 'Показать переход по кольцу';
    else play.textContent = 'Посмотреть реакцию сначала';
  }

  function describeFrame() {
    const reaction = krebsReactions[view.index];
    const frame = reaction.frames[view.frame];
    const nextFrame = reaction.frames[view.frame + 1];
    find('.motion-step').textContent = `Реакция ${view.index + 1} из ${count} · ${reaction.type}`;
    enzyme.querySelector('strong').textContent = reaction.enzyme;
    const molecule = formatMolecules(view.index, view.frame);
    const old = view.previous ? formatMolecules(view.previous.index, view.previous.frame) : '';
    caption.innerHTML = old ? `<strong>${old}</strong><span>→</span><strong>${molecule}</strong>` :
      `<strong>${molecule}</strong>`;
    phase.textContent = frame.title;
    note.textContent = frame.text + (view.index === 4 && frameFinished()
      ? ' Сукцинат симметричен. Дальше показана одна из двух ориентаций меток.' : '');
    events.innerHTML = (frame.events ?? []).map(event => `<span>${event}</span>`).join('');
    if (nextFrame && !view.previous) {
      events.insertAdjacentHTML('beforeend', `<span class="motion-up-next">Дальше · ${nextFrame.title}</span>`);
    }
    updateControls();
  }

  function describeTransport() {
    const {from, to} = view.transport;
    const name = productName(from);
    const finished = from === to;
    enzyme.querySelector('strong').textContent = mode === 'arriving' ? krebsReactions[to].enzyme : krebsReactions[from].enzyme;
    find('.motion-step').textContent = finished ? 'Первый оборот завершён' :
      `Переход по кольцу · ${from + 1} → ${to + 1}`;
    caption.innerHTML = `<strong>${name}</strong><span>→</span><strong>${finished ? 'Итог оборота' : `Реакция ${to + 1}`}</strong>`;
    phase.textContent = mode === 'arrived' ? 'Готово к следующей реакции' :
      finished ? 'Обе метки остались в цикле' : 'Продукт движется по кольцу';
    note.textContent = finished ? 'Обе метки ацетил-КоА теперь в оксалоацетате.' :
      `${name} становится субстратом следующей реакции. Сравни положение двух цветных атомов до и после перехода.`;
    events.innerHTML = '';
    updateControls();
  }

  function stopMotion() {
    cancelAnimationFrame(request);
    request = 0;
    animation = null;
    paused = false;
  }

  function tick(time) {
    if (!animation) return;
    animation.elapsed += animation.last === null ? 0 : time - animation.last;
    animation.last = time;
    const progress = Math.min(1, animation.elapsed / animation.duration);
    const {target, field, start, end, finish} = animation;
    target[field] = krebsMix(start, end, progress);
    canvas.draw();
    if (progress === 1) {
      animation = null;
      request = 0;
      finish();
      updateControls();
    } else {
      request = requestAnimationFrame(tick);
    }
  }

  function animate(target, field, end, duration, finish) {
    animation = {target, field, end, duration: motionPreference.matches ? 1 : duration,
      finish, start: target[field], elapsed: 0, last: null};
    request = requestAnimationFrame(tick);
    updateControls();
  }

  function changeFrame() {
    view.previous = {index: view.index, frame: view.frame};
    view.frame += 1;
    view.mix = 0;
    describeFrame();
    animate(view, 'mix', 1, 3300, () => {
      view.previous = null;
      describeFrame();
      canvas.draw();
    });
  }

  function revealStage() {
    find('.motion-shell').scrollIntoView({block: 'start', behavior: motionPreference.matches ? 'auto' : 'smooth'});
  }

  function openReaction(index, wholeCycle = guided) {
    stopMotion();
    guided = wholeCycle;
    mode = 'reaction';
    if (view.zoom === 0) {
      revealStage();
    }
    view.index = index;
    view.frame = 0;
    view.previous = null;
    view.transport = null;
    view.mix = 1;
    describeFrame();
    canvas.draw();
    if (view.zoom < 1) animate(view, 'zoom', 1, 1750, () => {});
    play.focus({preventScroll: true});
  }

  function beginTransport() {
    revealStage();
    mode = 'transport';
    view.transport = {from: view.index, to: Math.min(last, view.index + 1), progress: 0};
    describeTransport();
    animate(view, 'zoom', 0, 1750, () => {
      if (view.index === last) {
        mode = 'complete';
        describeTransport();
      } else {
        animate(view.transport, 'progress', 1, 3400, () => {
          mode = 'arrived';
          describeTransport();
        });
      }
    });
  }

  function zoomToArrival() {
    revealStage();
    view.index = view.transport.to;
    view.frame = 0;
    view.previous = null;
    view.mix = 1;
    mode = 'arriving';
    describeTransport();
    animate(view, 'zoom', 1, 1750, () => {
      view.transport = null;
      mode = 'reaction';
      describeFrame();
      canvas.draw();
    });
  }

  function showRing() {
    stopMotion();
    guided = false;
    view.transport = null;
    view.previous = null;
    view.mix = 1;
    const restore = () => {
      mode = 'overview';
      phase.textContent = '';
      note.textContent = defaultNote;
      events.innerHTML = '';
      updateControls();
      canvas.draw();
      overview.querySelector('h2').focus({preventScroll: true});
    };
    if (view.zoom > 0) animate(view, 'zoom', 0, 1200, restore);
    else restore();
  }

  for (const button of ringButtons) {
    button.addEventListener('click', () => openReaction(Number(button.dataset.reaction), false));
  }
  find('.motion-first').addEventListener('click', () => openReaction(0, false));
  find('.motion-tour').addEventListener('click', () => openReaction(0, true));
  find('.motion-back').addEventListener('click', showRing);
  previous.addEventListener('click', () => openReaction(view.index - 1));
  next.addEventListener('click', () => openReaction(view.index + 1));
  play.addEventListener('click', () => {
    if (animation) {
      if (paused) {
        paused = false;
        animation.last = null;
        request = requestAnimationFrame(tick);
      } else {
        paused = true;
        cancelAnimationFrame(request);
      }
      updateControls();
    } else if (mode === 'arrived') {
      zoomToArrival();
    } else if (mode === 'complete') {
      showRing();
    } else if (!frameFinished()) {
      changeFrame();
    } else if (guided) {
      beginTransport();
    } else {
      openReaction(view.index);
    }
  });

  updateControls();
  return () => {
    stopMotion();
    canvas.destroy();
  };
}

const simulations = {
  biochemistry: {
    id: 'krebs-simulation',
    title: 'Цикл Кребса',
    description: 'Проследи движение атомов, разрыв связей и передачу продукта между реакциями.',
    caption: '8 реакций',
    mount: mountKrebs
  }
};
