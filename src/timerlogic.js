// SPDX-License-Identifier: MIT
// Logica pura do cronometro e do timer: sem imports do GNOME (testavel com node).
// Todos os tempos sao em milissegundos; `now` vem de quem chama (relogio de parede),
// assim os testes controlam o tempo e o timer continua certo apos suspender o PC.

export const TIMER_PRESET_MINUTES = [5, 10, 15, 25, 30, 60];
export const MAX_TIMER_MS = 99 * 3600 * 1000 + 59 * 60 * 1000 + 59 * 1000;

/** 65000 -> "01:05"; 3725000 -> "1:02:05". Negativos viram 00:00. */
export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// ── Cronometro ──────────────────────────────────────────────────────
export function stopwatchNew() {
  return { running: false, startedAt: 0, accumulated: 0 };
}

export function stopwatchElapsed(sw, now) {
  return sw.accumulated + (sw.running ? Math.max(0, now - sw.startedAt) : 0);
}

export function stopwatchStart(sw, now) {
  if (sw.running) return sw;
  return { running: true, startedAt: now, accumulated: sw.accumulated };
}

export function stopwatchPause(sw, now) {
  if (!sw.running) return sw;
  return { running: false, startedAt: 0, accumulated: stopwatchElapsed(sw, now) };
}

export function stopwatchReset() {
  return stopwatchNew();
}

// ── Timer (contagem regressiva) ─────────────────────────────────────
// idle: nada configurado | running: endsAt valido | paused: remaining guardado.
export function timerNew() {
  return { state: 'idle', durationMs: 0, endsAt: 0, remainingMs: 0 };
}

function clampDuration(ms) {
  const n = Math.floor(Number(ms));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(n, MAX_TIMER_MS);
}

export function timerStart(durationMs, now) {
  const d = clampDuration(durationMs);
  if (d === 0) return timerNew();
  return { state: 'running', durationMs: d, endsAt: now + d, remainingMs: d };
}

export function timerRemaining(t, now) {
  if (t.state === 'running') return Math.max(0, t.endsAt - now);
  if (t.state === 'paused') return t.remainingMs;
  return 0;
}

export function timerPause(t, now) {
  if (t.state !== 'running') return t;
  return { ...t, state: 'paused', endsAt: 0, remainingMs: timerRemaining(t, now) };
}

export function timerResume(t, now) {
  if (t.state !== 'paused' || t.remainingMs <= 0) return t;
  return { ...t, state: 'running', endsAt: now + t.remainingMs };
}

export function timerCancel() {
  return timerNew();
}

/** Estado guardado em arquivo -> {sw, tm} validos. Timer vencido ha mais de 12 h e esquecido. */
export function restoreState(raw, now) {
  const num = v => (Number.isFinite(v) && v >= 0 ? v : 0);
  const { sw, tm } = raw && typeof raw === 'object' ? raw : {};
  const out = { sw: stopwatchNew(), tm: timerNew() };
  if (sw && (sw.running === true || num(sw.accumulated) > 0)) {
    const startedAt = num(sw.startedAt);
    const running = sw.running === true && startedAt > 0 && startedAt <= now;
    out.sw = { running, startedAt: running ? startedAt : 0, accumulated: num(sw.accumulated) };
  }
  const d = clampDuration(tm?.durationMs);
  if (d && tm.state === 'running' && num(tm.endsAt) > now - 12 * 3600 * 1000 && tm.endsAt <= now + d)
    out.tm = { state: 'running', durationMs: d, endsAt: tm.endsAt, remainingMs: Math.min(d, num(tm.remainingMs) || d) };
  else if (d && tm.state === 'paused' && num(tm.remainingMs) > 0)
    out.tm = { state: 'paused', durationMs: d, endsAt: 0, remainingMs: Math.min(d, tm.remainingMs) };
  return out;
}

/** Milissegundos ate a proxima virada de `sec` segundos (60 = virada do minuto), com 5 ms de folga. */
export function untilNext(sec, now) {
  const step = sec * 1000;
  return step - (now % step) + 5;
}

/** true quando o timer em andamento chegou ao fim. */
export function timerIsDone(t, now) {
  return t.state === 'running' && now >= t.endsAt;
}

/** Texto curto para a barra, ou '' quando nao ha nada ativo. */
export function barSuffix(sw, t, now) {
  const parts = [];
  if (t.state === 'running' || t.state === 'paused')
    parts.push(`⏳ ${formatDuration(timerRemaining(t, now))}${t.state === 'paused' ? ' ⏸' : ''}`);
  if (sw.running || sw.accumulated > 0)
    parts.push(`⏱ ${formatDuration(stopwatchElapsed(sw, now))}${sw.running ? '' : ' ⏸'}`);
  return parts.join('  ');
}

/** Nivel de alerta pela fracao restante: ok, warn (<=25%) ou crit (<=10%). */
export function timerLevel(fraction) {
  if (fraction <= 0.1) return 'crit';
  if (fraction <= 0.25) return 'warn';
  return 'ok';
}
