// Testes da logica do timer/cronometro. Uso: node tools/tests/timerlogic.test.mjs
import assert from 'node:assert/strict';
import * as L from '../../src/timerlogic.js';

let n = 0;
function t(name, fn) { fn(); n++; console.log(`PASS ${name}`); }

t('formatDuration', () => {
  assert.equal(L.formatDuration(0), '00:00');
  assert.equal(L.formatDuration(65000), '01:05');
  assert.equal(L.formatDuration(3725000), '1:02:05');
  assert.equal(L.formatDuration(-5), '00:00');
  assert.equal(L.formatDuration(999), '00:00');
});

t('stopwatch start/pause/resume/reset', () => {
  let sw = L.stopwatchNew();
  sw = L.stopwatchStart(sw, 1000);
  assert.equal(L.stopwatchElapsed(sw, 4000), 3000);
  sw = L.stopwatchPause(sw, 4000);
  assert.equal(L.stopwatchElapsed(sw, 99999), 3000);
  sw = L.stopwatchStart(sw, 10000);
  assert.equal(L.stopwatchElapsed(sw, 12000), 5000);
  assert.deepEqual(L.stopwatchReset(), L.stopwatchNew());
});

t('stopwatch ignora relogio andando para tras', () => {
  const sw = L.stopwatchStart(L.stopwatchNew(), 5000);
  assert.equal(L.stopwatchElapsed(sw, 4000), 0);
});

t('timer conta e termina', () => {
  let tm = L.timerStart(10000, 1000);
  assert.equal(L.timerRemaining(tm, 4000), 7000);
  assert.equal(L.timerIsDone(tm, 10999), false);
  assert.equal(L.timerIsDone(tm, 11000), true);
  assert.equal(L.timerRemaining(tm, 50000), 0);
});

t('timer pausa e retoma', () => {
  let tm = L.timerStart(10000, 0);
  tm = L.timerPause(tm, 3000);
  assert.equal(tm.state, 'paused');
  assert.equal(L.timerRemaining(tm, 99999), 7000);
  assert.equal(L.timerIsDone(tm, 99999), false);
  tm = L.timerResume(tm, 20000);
  assert.equal(L.timerRemaining(tm, 22000), 5000);
});

t('timer rejeita duracao invalida e limita o maximo', () => {
  assert.equal(L.timerStart(0, 0).state, 'idle');
  assert.equal(L.timerStart(-1, 0).state, 'idle');
  assert.equal(L.timerStart(NaN, 0).state, 'idle');
  assert.equal(L.timerStart(1e12, 0).durationMs, L.MAX_TIMER_MS);
});

t('timer cancel volta a idle', () => {
  assert.deepEqual(L.timerCancel(), L.timerNew());
});

t('restoreState: volta do bloqueio de tela', () => {
  const now = 1e12, tm = L.timerStart(25 * 60000, now);
  assert.deepEqual(L.restoreState({ tm }, now + 60000).tm, tm);
  assert.ok(L.timerIsDone(L.restoreState({ tm }, now + 26 * 60000).tm, now + 26 * 60000), 'venceu bloqueado: avisa');
  assert.equal(L.restoreState({ tm }, now + 13 * 3600000).tm.state, 'idle', 'vencido ha muito tempo');
  const p = L.timerPause(tm, now + 60000);
  assert.equal(L.timerRemaining(L.restoreState({ tm: p }, now).tm, now), 24 * 60000);
  const sw = L.stopwatchStart(L.stopwatchNew(), now);
  assert.equal(L.stopwatchElapsed(L.restoreState({ sw }, now + 5000).sw, now + 5000), 5000);
  for (const ruim of [null, 7, 'x', {}, { tm: { state: 'running', durationMs: 'a', endsAt: NaN } }, { tm: { state: 'running', durationMs: 1000, endsAt: now * 9 } }])
    assert.equal(L.restoreState(ruim, now).tm.state, 'idle');
});

console.log(`TIMERLOGIC TEST PASSED (${n})`);
