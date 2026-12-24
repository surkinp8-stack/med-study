const krebsReactions = [
  {
    product: 'Цитрат', carbons: 6, enzyme: 'Цитратсинтаза', type: 'Конденсация',
    input: 'Оксалоацетат + ацетил-КоА + H₂O', output: 'Цитрат + КоА-SH',
    note: 'Двухуглеродная ацетильная группа соединяется с четырёхуглеродным оксалоацетатом. Образуется цитрат с шестью атомами углерода.'
  },
  {
    product: 'Изоцитрат', carbons: 6, enzyme: 'Аконитаза', type: 'Изомеризация',
    input: 'Цитрат', output: 'Изоцитрат',
    note: 'Аконитаза сначала удаляет воду, образуя цис-аконитат, затем присоединяет воду в другом положении. Число атомов углерода сохраняется.'
  },
  {
    product: 'α-Кетоглутарат', carbons: 5, enzyme: 'Изоцитратдегидрогеназа', type: 'Окислительное декарбоксилирование',
    input: 'Изоцитрат + NAD⁺', output: 'α-Кетоглутарат + CO₂ + NADH + H⁺',
    note: 'Изоцитрат окисляется, затем отщепляется первый CO₂. Электроны переходят на NAD⁺.',
    yield: {nadh: 1, co2: 1}
  },
  {
    product: 'Сукцинил-КоА', carbons: 4, enzyme: 'α-Кетоглутаратдегидрогеназный комплекс', type: 'Окислительное декарбоксилирование',
    input: 'α-Кетоглутарат + КоА-SH + NAD⁺', output: 'Сукцинил-КоА + CO₂ + NADH + H⁺',
    note: 'Отщепляется второй CO₂. Четырёхуглеродный остаток связывается с коферментом A, а NAD⁺ восстанавливается.',
    yield: {nadh: 1, co2: 1}
  },
  {
    product: 'Сукцинат', carbons: 4, enzyme: 'Сукцинил-КоА-синтетаза', type: 'Субстратное фосфорилирование',
    input: 'Сукцинил-КоА + GDP + Pᵢ', output: 'Сукцинат + КоА-SH + GTP',
    note: 'Энергия тиоэфирной связи используется для образования GTP. У ATP-образующей изоформы фермента эту роль выполняет пара ADP и ATP.',
    yield: {gtp: 1}
  },
  {
    product: 'Фумарат', carbons: 4, enzyme: 'Сукцинатдегидрогеназа', type: 'Окисление',
    input: 'Сукцинат + FAD (в составе фермента)', output: 'Фумарат + FADH₂ (в составе фермента)',
    note: 'В фумарате появляется двойная связь. Сукцинатдегидрогеназа входит в комплекс II внутренней мембраны митохондрий, где электроны затем передаются убихинону.',
    yield: {fadh2: 1}
  },
  {
    product: 'Малат', carbons: 4, enzyme: 'Фумараза', type: 'Гидратация',
    input: 'Фумарат + H₂O', output: 'L-малат',
    note: 'Фумараза присоединяет воду к двойной связи фумарата. Образуется L-малат.'
  },
  {
    product: 'Оксалоацетат', carbons: 4, enzyme: 'Малатдегидрогеназа', type: 'Окисление',
    input: 'L-малат + NAD⁺', output: 'Оксалоацетат + NADH + H⁺',
    note: 'Малат окисляется, образуя третий NADH. Образовавшийся оксалоацетат может снова вступить в реакцию с ацетил-КоА.',
    yield: {nadh: 1}
  }
];

const krebsYield = [
  {id: 'nadh', label: 'NADH'},
  {id: 'fadh2', label: 'FADH₂'},
  {id: 'gtp', label: 'GTP / ATP'},
  {id: 'co2', label: 'CO₂'}
];

function mountKrebs(container, subject) {
  const count = krebsReactions.length;
  const last = count - 1;
  let index = 0;
  let timer = null;

  container.innerHTML = `
    <a class="back" href="#${subject.id}">← ${subject.name}</a>
    <div class="cycle-heading">
      <div>
        <span class="material-type">Интерактивная симуляция</span>
        <h1 tabindex="-1">Цикл Кребса</h1>
        <p>Проследи путь ацетил-КоА за один оборот цикла.</p>
      </div>
      <a class="secondary-button" href="#${subject.id}/tests/krebs-cycle">Тест по циклу Кребса ↗</a>
    </div>
    <div class="cycle-lab">
      <div class="cycle-board">
        <h2>Схема цикла</h2>
        <p>Выбери реакцию на кольце или запусти анимацию.</p>
        <div class="cycle-wheel">
          <div class="cycle-ring" aria-hidden="true"></div>
          <div class="cycle-orbit" aria-hidden="true"><span></span></div>
          <div class="cycle-core"></div>
          ${krebsReactions.map((reaction, i) => `
            <button type="button" class="cycle-node" data-step="${i}" style="--step:${i}"
              aria-label="Реакция ${i + 1}. ${reaction.product}" title="${reaction.product}">${i + 1}</button>`).join('')}
        </div>
        <div class="cycle-controls" aria-label="Управление анимацией">
          <button type="button" class="secondary-button cycle-prev" aria-label="Предыдущая реакция">←</button>
          <button type="button" class="primary-button cycle-play">Смотреть цикл</button>
          <button type="button" class="secondary-button cycle-next" aria-label="Следующая реакция">→</button>
        </div>
      </div>
      <section class="cycle-reaction" aria-live="polite" aria-atomic="true"></section>
    </div>
    <section class="cycle-yield">
      <div><h2>Выход цикла</h2><p class="cycle-yield-label"></p></div>
      <dl>${krebsYield.map(({id, label}) => `<div><dt>${label}</dt><dd data-yield="${id}">0</dd></div>`).join('')}</dl>
    </section>
    <p class="cycle-source"><a class="source" href="https://openstax.org/books/organic-chemistry/pages/29-7-the-citric-acid-cycle">Реакции цикла в учебнике OpenStax ↗</a></p>`;

  const board = container.querySelector('.cycle-board');
  const wheel = container.querySelector('.cycle-wheel');
  const reactionPanel = container.querySelector('.cycle-reaction');
  const core = container.querySelector('.cycle-core');
  const nodes = [...container.querySelectorAll('.cycle-node')];
  const previous = container.querySelector('.cycle-prev');
  const next = container.querySelector('.cycle-next');
  const play = container.querySelector('.cycle-play');
  const yieldLabel = container.querySelector('.cycle-yield-label');

  function updatePlayback() {
    const playing = timer !== null;
    board.classList.toggle('is-playing', playing);
    reactionPanel.setAttribute('aria-live', playing ? 'off' : 'polite');
    play.textContent = playing ? 'Пауза' : index === last ? 'Сначала' : index === 0 ? 'Смотреть цикл' : 'Продолжить';
  }

  function showStep(step) {
    index = step;
    const reaction = krebsReactions[index];
    wheel.style.setProperty('--current-step', index);
    nodes.forEach((node, i) => node.setAttribute('aria-pressed', String(i === index)));
    previous.disabled = index === 0;
    next.disabled = index === last;

    core.innerHTML = `
      <div class="cycle-molecule">
        <div class="cycle-carbons" aria-hidden="true">${'<span></span>'.repeat(reaction.carbons)}</div>
        <strong>${reaction.product}</strong>
        <span>${reaction.carbons} атом${reaction.carbons === 4 ? 'а' : 'ов'} углерода</span>
      </div>`;
    reactionPanel.innerHTML = `
      <div class="reaction-content">
        <div class="reaction-top">
          <span class="reaction-number">${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}</span>
          <span>${reaction.type}</span>
        </div>
        <h2>${reaction.product}</h2>
        <p class="reaction-enzyme">${reaction.enzyme}</p>
        <div class="reaction-equation">
          <div><span>Вход</span><strong>${reaction.input}</strong></div>
          <span class="reaction-arrow" aria-hidden="true">↓</span>
          <div><span>Выход</span><strong>${reaction.output}</strong></div>
        </div>
        <p class="reaction-note">${reaction.note}</p>
      </div>`;

    yieldLabel.textContent = index === last ? 'За один оборот' : `После реакции ${index + 1} из ${count}`;
    for (const {id} of krebsYield) {
      const total = krebsReactions.slice(0, index + 1).reduce((sum, item) => sum + (item.yield?.[id] ?? 0), 0);
      container.querySelector(`[data-yield="${id}"]`).textContent = total;
    }
    updatePlayback();
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    updatePlayback();
  }

  function select(step) {
    stop();
    showStep(step);
  }

  for (const node of nodes) {
    node.addEventListener('click', () => select(Number(node.dataset.step)));
  }
  previous.addEventListener('click', () => select(index - 1));
  next.addEventListener('click', () => select(index + 1));
  play.addEventListener('click', () => {
    if (timer !== null) {
      stop();
      return;
    }
    if (index === last) showStep(0);
    timer = setInterval(() => {
      showStep(index + 1);
      if (index === last) stop();
    }, 4200);
    updatePlayback();
  });

  showStep(0);
  return stop;
}

const simulations = {
  biochemistry: {
    id: 'krebs-simulation',
    title: 'Цикл Кребса',
    description: 'Проследи, как меняются молекулы и на каких шагах образуются NADH, CO₂ и другие продукты.',
    caption: '8 реакций',
    mount: mountKrebs
  }
};
