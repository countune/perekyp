'use strict';

window.Shift = (() => {
  const attempts = 3;
  const basePay = 1000;
  const bonus = 200;
  let active = false;
  const markup = `
    <style>
      .shift-game { width: min(440px, 100%); color: #f3efff; }
      .shift-game h2 { margin: 0; font-size: clamp(24px, 5vw, 36px); letter-spacing: -.06em; }
      .shift-game p { margin: 0; line-height: 1.5; }
      .shift-header, .shift-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .shift-header { margin-bottom: 12px; }
      .shift-game .shift-close { min-width: 44px; min-height: 44px; margin-left: auto;
        border-color: #675596; border-radius: 3px; background: #282343; color: #e8ddff; }
      .shift-game .shift-close:hover { background: #372b5c; }
      .shift-game button:focus-visible { outline: 2px solid #a7f8d7; }
      .shift-intro { color: #d3caeb; }
      .shift-console { margin: 18px 0; padding: 14px; border: 1px solid #625389; background: #14152a;
        box-shadow: inset 0 0 0 3px #201c3a, 4px 4px 0 #111320; }
      .shift-panel { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: .85rem; }
      .shift-panel strong { color: #a7f8d7; white-space: nowrap; }
      .shift-attempt { color: #cdc0ed; }
      .shift-track { position: relative; height: 34px; margin: 15px 3px 12px; overflow: hidden;
        border: 1px solid #7465a7; background: repeating-linear-gradient(90deg, #24213e 0 9%, #3b315a 9% 10%); }
      .shift-zone { position: absolute; top: 0; bottom: 0; left: var(--shift-left); width: var(--shift-width);
        border-inline: 2px solid #abffdd; background: repeating-linear-gradient(135deg, #2c775f 0 6px, #245b4d 6px 12px); }
      .shift-marker { position: absolute; top: 3px; bottom: 3px; left: var(--shift-position, 0%);
        width: 7px; transform: translateX(-50%); background: #ffba73; box-shadow: 0 0 0 2px #33221f, 0 0 8px #f8ab65; }
      .shift-game .shift-stop { min-width: 100px; min-height: 44px; touch-action: manipulation;
        border-color: #abffdd; border-radius: 3px; background: #a7f8d7; color: #152b25; }
      .shift-game button.shift-stop:hover { background: #cdfce9; color: #152b25; }
      .shift-game .shift-stop[aria-disabled="true"] { opacity: .6; cursor: default; }
      .shift-status { min-height: 3em; color: #f3efff; }
      .shift-game .shift-hint { color: #ccc2e4; font-size: .84rem; }
    </style>
    <section class="shift-game" aria-labelledby="shift-title">
      <header class="shift-header">
        <h2 id="shift-title">Поймай сигнал</h2>
        <button type="button" class="shift-close" aria-label="Уйти без оплаты">✕</button>
      </header>
      <p class="shift-intro">Сосед проверяет старый приёмник. Останови оранжевый сигнал в мятной зоне.</p>
      <div class="shift-console">
        <div class="shift-panel">
          <span class="shift-attempt"></span><strong class="shift-pay"></strong>
        </div>
        <div class="shift-track" aria-hidden="true">
          <span class="shift-zone"></span><span class="shift-marker"></span>
        </div>
        <p class="shift-status" role="status" aria-live="polite"></p>
        <div class="shift-footer">
          <span class="shift-hint">Пробел или нажатие</span>
          <button type="button" class="primary shift-stop">Стоп</button>
        </div>
      </div>
    </section>
  `;

  function start(dialog, onComplete) {
    if (active || dialog?.open || !dialog?.isConnected || typeof dialog.showModal !== 'function' ||
        typeof onComplete !== 'function') return false;

    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const previousLabel = dialog.getAttribute('aria-labelledby');
    const previousContents = Array.from(dialog.childNodes);
    dialog.innerHTML = markup;
    dialog.setAttribute('aria-labelledby', 'shift-title');

    const find = name => dialog.querySelector('.shift-' + name);
    const stop = find('stop');
    const track = find('track');
    const status = find('status');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const formatPay = new Intl.NumberFormat('ru-RU');
    const pay = number => formatPay.format(number) + ' ₽';
    let round = 0;
    let hits = 0;
    let position = 0;
    let left = 0;
    let width = 0;
    let startedAt = 0;
    let frame = 0;
    let pause = 0;
    let waiting = false;
    let finished = false;

    function restore() {
      dialog.replaceChildren(...previousContents);
      if (previousLabel === null) dialog.removeAttribute('aria-labelledby');
      else dialog.setAttribute('aria-labelledby', previousLabel);
    }

    function finish(reward) {
      if (finished) return;
      finished = true;
      waiting = true;
      listeners.abort();
      cancelAnimationFrame(frame);
      clearTimeout(pause);
      const shouldPay = reward !== undefined && dialog.open;
      if (dialog.open) dialog.close();
      restore();
      active = false;
      if (shouldPay) onComplete(reward);
    }

    function animate(now) {
      if (finished || waiting || !dialog.open) return;
      const elapsed = Math.max(0, now - startedAt);
      const duration = (reduced ? 3300 : 2450) - round * 180;
      const displayTime = reduced ? Math.floor(elapsed / 140) * 140 : elapsed;
      const cycle = (displayTime / duration) % 2;
      const point = cycle <= 1 ? cycle : 2 - cycle;
      position = (round % 2 ? 1 - point : point) * 100;
      track.style.setProperty('--shift-position', position + '%');
      frame = requestAnimationFrame(animate);
    }

    function nextRound() {
      if (finished || !dialog.open) return;
      waiting = false;
      stop.removeAttribute('aria-disabled');
      width = (reduced ? 28 : 23) - round * 2;
      left = 18 + Math.random() * (64 - width);
      track.style.setProperty('--shift-left', left + '%');
      track.style.setProperty('--shift-width', width + '%');
      position = round % 2 ? 100 : 0;
      track.style.setProperty('--shift-position', position + '%');
      find('attempt').textContent = 'Попытка ' + (round + 1) + ' из ' + attempts;
      find('pay').textContent = 'Оплата ' + pay(basePay + hits * bonus);
      if (!round) status.textContent = 'За каждое попадание +200 ₽.';
      startedAt = performance.now();
      frame = requestAnimationFrame(animate);
    }

    function registerStop() {
      if (finished || waiting || !dialog.open) return;
      waiting = true;
      stop.setAttribute('aria-disabled', 'true');
      cancelAnimationFrame(frame);
      const hit = position >= left && position <= left + width;
      if (hit) hits += 1;
      round += 1;
      const reward = basePay + hits * bonus;
      find('pay').textContent = 'Оплата ' + pay(reward);
      status.textContent = hit ? 'Сигнал пойман! +200 ₽.' : 'Сигнал вне зоны.';
      if (round === attempts) {
        status.textContent += ' Смена закончилась.';
        pause = setTimeout(() => finish(reward), 750);
      } else {
        pause = setTimeout(nextRound, 650);
      }
    }

    stop.addEventListener('click', registerStop, options);
    dialog.addEventListener('keydown', event => {
      if (event.target !== stop) return;
      if (event.key === 'Enter' && event.repeat) event.preventDefault();
      if (event.code !== 'Space') return;
      event.preventDefault();
      if (!event.repeat) registerStop();
    }, options);
    find('close').addEventListener('click', () => finish(), options);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      finish();
    }, options);
    dialog.addEventListener('close', () => {
      if (!dialog.open) finish();
    }, options);

    active = true;
    try {
      dialog.showModal();
    } catch {
      finish();
      return false;
    }
    stop.focus();
    nextRound();
    return true;
  }

  return { start };
})();
