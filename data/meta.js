// Уровни (ориентир, не официальное соответствие) и вводный тест
window.EP_META = {
  levels: {
    1: { name: 'Старт', guide: 'примерно Eiken 5 · CEFR pre-A1', desc: 'Буквы и звуки, первые слова и простые фразы: семья, числа, цвета, еда, мой день.' },
    2: { name: 'Шаг 2', guide: 'примерно Eiken 4 · CEFR A1', desc: 'Короткие рассказы о себе, школе, доме, погоде и поездках.' },
    3: { name: 'Шаг 3', guide: 'примерно Eiken 3 · CEFR A1–A2', desc: 'Прошедшее и будущее время, письма и короткие тексты.' },
    4: { name: 'Шаг 4', guide: 'примерно Eiken Pre-2 · CEFR A2–B1', desc: 'Тексты подлиннее, своё мнение, письмо другу.' },
    5: { name: 'Шаг 5', guide: 'примерно Eiken 2 · CEFR B1', desc: 'Статьи, эссе-мнение, краткое изложение текста.' }
  },
  // Вводный тест: по 5 вопросов на уровень; заканчивается, когда уровень не пройден. a = индекс правильного ответа
  placement: [
    { lv: 1, q: 'cat', ru: 'Что значит слово?', opts: ['кошка', 'собака', 'птица', 'рыба'], a: 0 },
    { lv: 1, q: 'seven', ru: 'Что значит слово?', opts: ['шесть', 'семь', 'восемь', 'девять'], a: 1 },
    { lv: 1, q: 'I ___ ten.', ru: 'Мне десять лет. Выбери пропущенное слово.', opts: ['is', 'have', 'am', 'are'], a: 2 },
    { lv: 1, q: 'The ball is ___ the box.', ru: 'Мяч в коробке. Выбери пропущенное слово.', opts: ['on', 'under', 'next to', 'in'], a: 3 },
    { lv: 1, q: 'She ___ milk every morning.', ru: 'Выбери пропущенное слово.', opts: ['drinks', 'drink', 'drinking', 'is drink'], a: 0 },
    { lv: 2, q: 'umbrella', ru: 'Что значит слово?', opts: ['зонт', 'перчатка', 'шарф', 'лестница'], a: 0 },
    { lv: 2, q: '___ your brother like football?', ru: 'Выбери пропущенное слово.', opts: ['Do', 'Does', 'Is', 'Are'], a: 1 },
    { lv: 2, q: 'Look! The birds ___ over the lake.', ru: 'Выбери пропущенное слово.', opts: ['fly', 'flies', 'are flying', 'is flying'], a: 2 },
    { lv: 2, q: 'We ___ to the museum last Sunday.', ru: 'Выбери пропущенное слово.', opts: ['go', 'goes', 'going', 'went'], a: 3 },
    { lv: 2, q: 'There isn’t ___ milk in the cup.', ru: 'Выбери пропущенное слово.', opts: ['any', 'some', 'a', 'many'], a: 0 },
    { lv: 3, q: 'suddenly', ru: 'Что значит слово?', opts: ['медленно', 'вдруг', 'обычно', 'почти'], a: 1 },
    { lv: 3, q: 'This bag is ___ than that one.', ru: 'Выбери пропущенное слово.', opts: ['heavy', 'heaviest', 'heavier', 'more heavy'], a: 2 },
    { lv: 3, q: 'When Mom came home, I ___ my homework.', ru: 'Выбери пропущенное слово.', opts: ['do', 'am doing', 'have done', 'was doing'], a: 3 },
    { lv: 3, q: 'If it rains tomorrow, we ___ at home.', ru: 'Выбери пропущенное слово.', opts: ['will stay', 'stayed', 'would stay', 'staying'], a: 0 },
    { lv: 3, q: 'I went to the shop ___ some bread.', ru: '…чтобы купить хлеба. Выбери пропущенное слово.', opts: ['for buy', 'to buy', 'buying', 'for to buy'], a: 1 },
    { lv: 4, q: 'We ___ each other since 2020.', ru: 'Выбери пропущенное слово.', opts: ['know', 'knew', 'have known', 'are knowing'], a: 2 },
    { lv: 4, q: 'This bridge ___ a hundred years ago.', ru: 'Выбери пропущенное слово.', opts: ['built', 'has built', 'was building', 'was built'], a: 3 },
    { lv: 4, q: 'She is good at ___ animals.', ru: 'Выбери пропущенное слово.', opts: ['drawing', 'draw', 'to draw', 'draws'], a: 0 },
    { lv: 4, q: 'My parents want me ___ harder.', ru: 'Выбери пропущенное слово.', opts: ['that I study', 'to study', 'study', 'studying'], a: 1 },
    { lv: 4, q: 'permission', ru: 'Что значит слово?', opts: ['профессия', 'обещание', 'разрешение', 'приглашение'], a: 2 },
    { lv: 5, q: 'If I ___ more time, I would learn to play the guitar.', ru: 'Выбери пропущенное слово.', opts: ['have', 'will have', 'would have', 'had'], a: 3 },
    { lv: 5, q: 'Do you know where ___?', ru: 'Выбери пропущенное слово.', opts: ['she lives', 'does she live', 'lives she', 'is she live'], a: 0 },
    { lv: 5, q: 'By the time we got to the station, the train ___.', ru: 'Выбери пропущенное слово.', opts: ['leaves', 'had left', 'has left', 'was leave'], a: 1 },
    { lv: 5, q: '___ it was raining, they went for a walk.', ru: 'Выбери пропущенное слово.', opts: ['Despite', 'However', 'Although', 'Because of'], a: 2 },
    { lv: 5, q: 'reliable', ru: 'Что значит слово?', opts: ['редкий', 'возможный', 'любопытный', 'надёжный'], a: 3 }
  ],
  syncUrl: 'https://jaysaiagent.tailbf189e.ts.net/ep/v1',
  eikenLink: 'https://www.eiken.or.jp/eiken/exam/'
};
