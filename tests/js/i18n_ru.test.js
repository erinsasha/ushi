// The fragments of the Russian interface that used to stay English, or said what was not true: the speaker
// popover's sub-line, the Beautify job card, the comment toasts and labels, the media player's status line,
// the crop line, the quality check of the voice bank, the AI picker.
//
// One flat list, no describe blocks: when a suite's callback throws, the suite is reported as
// failed, yet none of its tests counts as failed: "# fail" says 0 (see tooltip.test.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { translator } = require('../../web/i18n.js');

// A text is out of English when it has no Latin word left (names and numbers stay as they are)
const russian = s => !/[A-Za-z]{2,}/.test(s);

test('the speaker popover sub-line comes out in Russian, with the numbers kept', () => {
  const t = translator('ru');
  const out = t('Recognized by voice · 1m 20s of speech · voice match 0.87 · same person as Speaker 3');
  assert.equal(russian(out), true, out);
  assert.match(out, /Спикер 3/);
  assert.match(out, /0\.87/);
});

test('both shapes of the speech duration translate: "1m 20s" of fmtSpeech and "45.0 s" of fmtSec', () => {
  const t = translator('ru');
  assert.equal(t('1m 20s of speech'), '1 мин 20 с речи');
  assert.equal(t('45s of speech'), '45 с речи');
  // the shapes the two patterns knew before keep their Russian
  assert.equal(t('45.0 s of speech'), '45.0 с речи');
  assert.equal(t('Transcribing 1:20 of speech'), 'Распознаю 1:20 речи');
});

test('the Beautify job card line comes out in Russian, "(added after)" included', () => {
  const t = translator('ru');
  const out = t('5 lines · 3 screenshots · 46 frames (added after) · 12 KB generated');
  assert.equal(russian(out), true, out);
  assert.match(out, /кадров \(добавляются после\)/);
  assert.equal(t('2 frames (added after)'), '2 кадра (добавляются после)');
});

test('the comment toasts and the labels above the quoted text come out in Russian', () => {
  const t = translator('ru');
  assert.equal(t('Comment added'), 'Комментарий добавлен');
  assert.equal(t('Comment added at 00:11:06'), 'Комментарий добавлен к моменту 00:11:06');
  // the moment a comment is attached to; without one the label is "On" alone
  assert.equal(t('On'), 'Момент');
  assert.equal(t('On · 00:11:06'), 'Момент · 00:11:06');
  assert.equal(t('Quote'), 'Цитата');
  assert.equal(t('Quote · 00:11:06'), 'Цитата · 00:11:06');
});

test('the media player\'s status line comes out in Russian, the position with its tenth kept', () => {
  const t = translator('ru');
  // what the player shows under itself (app.js fmtPos: always a tenth, as "0:12.5")
  assert.equal(t('paused at 0:12.5 · range 0:00–1:30'), 'пауза на 0:12.5 · диапазон 0:00–1:30');
  assert.equal(t('playing 1:02:03.5 · range 0:00–1:30'), 'играет 1:02:03.5 · диапазон 0:00–1:30');
  assert.equal(t('reading 0:00.0 · range 0:00–0:45'), 'читает 0:00.0 · диапазон 0:00–0:45');
  // the recorder's hint, with spaces around the dash and "end" for the open range
  assert.equal(t('New session · range 0:00.0 – end'), 'Новая сессия · диапазон 0:00.0 – конец');
});

test('the crop line reads the method in Russian, for every value the server sends', () => {
  const t = translator('ru');
  assert.equal(t('(55% × 80%, border)'), '(55% × 80%, по рамке)');
  assert.equal(t('(55% × 80%, activity)'), '(55% × 80%, по движению)');
  assert.equal(t('(55% × 80%, manual)'), '(55% × 80%, вручную)');
  assert.equal(t('(55% × 80%, border (paused))'), '(55% × 80%, по рамке (видео на паузе))');
});

test('the reworded quality check says the thresholds are a suggestion, not applied', () => {
  const t = translator('ru');
  const out = t('Suggested thresholds (only shown, not saved): sure ≥ 0.62, maybe ≥ 0.41');
  assert.equal(russian(out), true, out);
  assert.match(out, /0\.62/);
  assert.match(out, /0\.41/);
  // the thresholds the bank actually keeps, under the voices
  assert.equal(russian(t('Thresholds: sure ≥ 0.55 (defaults)')), true);
  assert.equal(russian(t('Thresholds: sure ≥ 0.62 (tuned on 23 tests)')), true);
});

test('the rest of the quality line translates with its numbers: the counts and the note', () => {
  const t = translator('ru');
  assert.equal(t('73% of 12 known voices recognized in meetings left out'), '73% из 12 известных голосов распознано во встречах, не участвовавших в обучении');
  assert.equal(t('1% of 1 known voice recognized in meetings left out'), '1% из 1 известного голоса распознано во встречах, не участвовавших в обучении');
  assert.equal(t('85% named with confidence'), '85% названы уверенно');
  assert.equal(t('no confirmed meetings to test on yet'), 'пока нет подтверждённых встреч для проверки');
  assert.equal(t('Not enough confirmed meetings to calibrate yet (3 of 30 trials); using the default thresholds.'),
    'Мало подтверждённых встреч для подбора порогов (3 из 30 проверок); используются стандартные пороги');
});

test('an ordinary string is not translated differently by accident', () => {
  const t = translator('ru');
  assert.equal(t('Settings'), 'Настройки');
  assert.equal(t('Speaker 3'), 'Спикер 3');
});

test('a knowledge file just saved comes out in Russian, and other texts ending in "saved" are not taken by it', () => {
  const t = translator('ru');
  // the toast of the Projects page: the name of the file, then "saved"
  assert.equal(t('notes.md saved'), 'notes.md сохранён');
  assert.equal(t('brief.txt saved'), 'brief.txt сохранён');
  // the rest is cut at " · " and translated part by part: a rule for "anything saved" took the whole of it
  assert.equal(t('Recording finished · transcript saved'), 'Запись завершена · транскрипт сохранён');
  assert.equal(t('localhost · key saved'), 'localhost · ключ сохранён');
  // the page takes a name ending in capitals too (projects.js), and keeps the ending
  assert.equal(t('NOTES.MD saved'), 'NOTES.MD сохранён');
});

test('the failed runs of the Beautify menu and the vision line of Settings come out in Russian', () => {
  const t = translator('ru');
  // the server's reason stays as the server wrote it
  assert.equal(t('Generate only summary failed: the model did not answer'), 'Не удалось сгенерировать сводку: the model did not answer');
  assert.equal(t('Extract facts failed: timeout'), 'Не удалось извлечь факты: timeout');
  assert.equal(t('Auto: now Claude Sonnet 4.5 · qwen-vl. Describe sends the image to it.'),
    'Авто: сейчас Claude Sonnet 4.5 · qwen-vl. «Описать» отправляет картинку этой модели.');
});
