const quizzes = {
  microbiology: microbiologyQuizzes,
  biochemistry: [
    {
      id: 'krebs-cycle',
      title: 'Цикл Кребса',
      description: 'Промежуточные продукты, ферменты и энергетический выход.',
      source: 'https://openstax.org/books/biology/pages/7-3-oxidation-of-pyruvate-and-the-citric-acid-cycle',
      questions: [
        {
          prompt: 'С каким соединением ацетил-КоА образует цитрат в первой реакции цикла?',
          options: ['С малатом', 'С оксалоацетатом', 'С сукцинатом', 'С фумаратом'],
          correct: 1,
          explanation: 'Цитратсинтаза переносит ацетильную группу на оксалоацетат. Продукт реакции — цитрат.'
        },
        {
          prompt: 'Сколько молекул NADH образуется за один оборот цикла на одну молекулу ацетил-КоА?',
          options: ['Одна', 'Две', 'Три', 'Четыре'],
          correct: 2,
          explanation: 'NADH образуется в реакциях изоцитратдегидрогеназы, α-кетоглутаратдегидрогеназного комплекса и малатдегидрогеназы.'
        },
        {
          prompt: 'Какой фермент цикла находится во внутренней мембране митохондрий?',
          options: ['Сукцинатдегидрогеназа', 'Цитратсинтаза', 'Аконитаза', 'Фумараза'],
          correct: 0,
          explanation: 'Сукцинатдегидрогеназа окисляет сукцинат до фумарата и одновременно входит в комплекс II дыхательной цепи.'
        },
        {
          prompt: 'На каком этапе происходит субстратное фосфорилирование?',
          options: ['Малат → оксалоацетат', 'Цитрат → изоцитрат', 'Сукцинат → фумарат', 'Сукцинил-КоА → сукцинат'],
          correct: 3,
          explanation: 'Сукцинил-КоА-синтетаза использует энергию тиоэфирной связи для образования GTP или ATP, в зависимости от изоформы фермента.'
        }
      ]
    },
    {
      id: 'enzymes',
      title: 'Ферменты и ингибирование',
      description: 'Энергия активации, активный центр и конкуренция за субстрат.',
      source: 'https://openstax.org/books/biology-2e/pages/6-5-enzymes',
      questions: [
        {
          prompt: 'Как фермент ускоряет химическую реакцию?',
          options: ['Повышает температуру среды', 'Смещает равновесие к продуктам', 'Снижает энергию активации', 'Увеличивает свободную энергию продуктов'],
          correct: 2,
          explanation: 'Фермент снижает энергетический барьер реакции. Положение равновесия при этом сохраняется.'
        },
        {
          prompt: 'Что происходит при обратимом конкурентном ингибировании?',
          options: ['Ингибитор и субстрат конкурируют за связывание с активным центром', 'Ингибитор расщепляет субстрат', 'Субстрат связывается только с ингибитором', 'Ингибитор разрывает пептидные связи фермента'],
          correct: 0,
          explanation: 'Конкурентный ингибитор занимает активный центр и мешает связыванию субстрата.'
        },
        {
          prompt: 'Какое изменение ослабляет действие обратимого конкурентного ингибитора при его постоянной концентрации?',
          options: ['Снижение концентрации субстрата', 'Увеличение концентрации субстрата', 'Удаление субстрата', 'Увеличение концентрации ингибитора'],
          correct: 1,
          explanation: 'При повышении концентрации субстрата он чаще занимает активный центр, и ингибирование ослабевает.'
        },
        {
          prompt: 'Как называется участок фермента, где связывается субстрат и происходит каталитическая реакция?',
          options: ['Аллостерический центр', 'Пептидная связь', 'Кофактор', 'Активный центр'],
          correct: 3,
          explanation: 'Активный центр содержит участки связывания субстрата и группы, участвующие в катализе.'
        }
      ]
    }
  ],
  physiology: [
    excitableTissuesQuiz,
    musclePhysiologyQuiz,
    neuromuscularQuiz,
    centralNervousSystemQuiz,
    reflexCoordinationQuiz,
    nervousSystemIntegrationQuiz,
    autonomicQuiz,
    metabolismQuiz,
    heartQuiz,
    ecgQuiz,
    cardiacRegulationQuiz,
    hemodynamicsQuiz,
    vascularToneQuiz,
    {
      id: 'cardiac-cycle',
      title: 'Сердечный цикл',
      description: 'Фазы сокращения и расслабления желудочков, работа клапанов.',
      source: 'https://openstax.org/books/anatomy-and-physiology/pages/19-3-cardiac-cycle',
      questions: [
        {
          prompt: 'Что происходит с давлением в левом желудочке во время изоволюметрического сокращения?',
          options: ['Оно снижается', 'Оно постоянно', 'Оно становится равным давлению в предсердии', 'Оно растёт'],
          correct: 3,
          explanation: 'Желудочек сокращается при закрытых клапанах. Давление растёт при постоянном объёме крови.'
        },
        {
          prompt: 'Когда открывается аортальный клапан?',
          options: ['Когда давление в левом желудочке превышает давление в аорте', 'Когда давление в левом предсердии превышает давление в желудочке', 'Когда начинается сокращение предсердий', 'Когда давление в аорте становится выше давления в левом желудочке'],
          correct: 0,
          explanation: 'Как только давление в левом желудочке превышает давление в аорте, открывается аортальный клапан и начинается изгнание крови.'
        },
        {
          prompt: 'Закрытие каких клапанов связано с первым тоном сердца?',
          options: ['Аортального и лёгочного', 'Митрального и трёхстворчатого', 'Митрального и аортального', 'Трёхстворчатого и лёгочного'],
          correct: 1,
          explanation: 'Первый тон возникает при закрытии предсердно-желудочковых клапанов в начале систолы желудочков.'
        },
        {
          prompt: 'При каком условии митральный клапан открывается после расслабления левого желудочка?',
          options: ['Давление в аорте становится ниже давления в желудочке', 'Давление в желудочке становится выше давления в предсердии', 'Давление в предсердии становится выше давления в желудочке', 'Давления в аорте и желудочке сравниваются'],
          correct: 2,
          explanation: 'Когда давление в левом предсердии превышает давление в левом желудочке, митральный клапан открывается и начинается наполнение желудочка.'
        }
      ]
    }
  ]
};

// Экзаменационные темы используют готовые задания, не копируя их в исходные банки.
const examQuizLegacy = {
  biochemistry: {t3: [['enzymes']], t5: [['krebs-cycle']]},
  physiology: {
    neuromuscular: [['excitable-tissues'], ['muscle-physiology'], ['neuromuscular-transmission']],
    cardiovascular: [['heart'], ['ecg'], ['cardiac-regulation'], ['hemodynamics'], ['vascular-tone'], ['cardiac-cycle']],
    metabolism: [['metabolism']],
    cns: [['central-nervous-system'], ['reflex-coordination'], ['nervous-system-integration'], ['autonomic']]
  },
  microbiology: {
    'exam-lab-basics': [['microscopy']],
    'exam-cell-methods': [['bacterial-cell']],
    'exam-organism-groups': [['microbial-groups']],
    'exam-nutrition-conditions': [['nutrition', 0, 5]],
    'exam-cultures': [['nutrition', 5, 9]],
    'exam-bacterial-physiology': [['metabolism-growth']]
  }
};
const examQuizTopics = Object.fromEntries(subjects.flatMap(subject => {
  const topics = subject.id === 'biochemistry' ? bioTopics : (theoryLessons[subject.id] ?? []).filter(lesson => isExamLesson(subject, lesson));
  return topics.length ? [[subject.id, topics]] : [];
}));
const examQuizzesByTopic = new Map();
function examQuizFor(subjectId, theoryId) { return examQuizzesByTopic.get(subjectId + '/' + theoryId); }
function quizTitleForTopic(subjectId, topic) { return topic.title; }

// Distribute selected existing tasks across their original subtopics. Originals remain accessible in full.
function pickLegacyTasks(pools, max) {
  const allocations = pools.map(() => 0);
  for (let total = 0; total < max && pools.some((pool, i) => allocations[i] < pool.length);) {
    pools.forEach((pool, i) => { if (total < max && allocations[i] < pool.length) { allocations[i]++; total++; } });
  }
  const sampled = pools.map((pool, i) => Array.from({length: allocations[i]}, (_, j) => pool[Math.floor((j + .5) * pool.length / allocations[i])]));
  return sampled.flat();
}
for (const [subjectId, topics] of Object.entries(examQuizTopics)) {
  const original = quizzes[subjectId] ??= [];
  const legacy = examQuizLegacy[subjectId] ?? {};
  for (const topic of topics) {
    const authored = examQuizData.find(entry => entry.subject === subjectId && entry.theoryId === topic.id);
    const pools = (legacy[topic.id] ?? []).map(([id, start, end]) => {
      const test = original.find(entry => entry.id === id);
      if (!test) throw new Error('Не найден исходный тест: ' + subjectId + '/' + id);
      return test.questions.slice(start ?? 0, end ?? test.questions.length);
    });
    if (!authored?.questions.length && !pools.length) continue;
    const questions = [...(authored?.questions ?? []), ...pickLegacyTasks(pools, Math.max(0, 20 - (authored?.questions.length ?? 0)))];
    const seen = new Set();
    const unique = questions.filter(question => {
      const key = question.prompt.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru');
      if (seen.has(key)) return false;
      seen.add(key); return true;
    });
    const test = {
      id: 'topic-' + topic.id, theoryId: topic.id, examTopic: true,
      title: quizTitleForTopic(subjectId, topic),
      description: 'Проверка знаний по экзаменационной теме' + (pools.length ? ' · с использованием готовых заданий' : '') + '.',
      source: '#' + subjectId + '/theory/' + topic.id,
      sourceLabel: 'MedLab · теория темы',
      questions: unique
    };
    original.push(test);
    examQuizzesByTopic.set(subjectId + '/' + topic.id, test);
  }
}
