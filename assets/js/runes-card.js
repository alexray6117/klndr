/*!
 * runes-card.js — «Вытащить руну» на странице «Ветхие заповеди».
 *
 * Поведение повторяет show_runes.html:
 *   - клик по [data-rune-btn] выбирает случайную руну и положение
 *     (прямое / перевёрнутое) — к случайному числу прибавляется номер
 *     текущей секунды, как в оригинале;
 *   - тёплый блок плавно проявляется за 3s (CSS-transition по opacity);
 *   - крестик в углу так же плавно прячет блок;
 *   - ссылка «полное описание руны →» ведёт на RUNES/runN.html.
 *
 * Данные: runes_data.js (window.RUNES), извлечены из show_runes.html.
 * Оформление: styles.css (.rune-card), тот же «ветхий» жёлтый стиль,
 * что и карточка «умных мыслей» (.liter-card).
 */
(function () {
  'use strict';

  // Длительность растворения должна совпадать с transition в styles.css.
  const FADE_MS = 3000;

  let card = null;            // блок создаётся один раз и живёт в DOM

  // ---------- выбор руны и положения (как в show_runes.html) ----------
  function pickVariant() {
    const RUNES = window.RUNES;
    if (!Array.isArray(RUNES) || !RUNES.length) return null;

    // все возможные исходы: каждая руна прямая + каждая, у которой есть переворот
    const variants = [];
    RUNES.forEach(function (r, i) {
      variants.push({ rune: i, reversed: false });
      if (r.p !== null) variants.push({ rune: i, reversed: true });
    });
    const secs = new Date().getSeconds();                    // номер секунды обращения
    const idx  = (secs + Math.floor(Math.random() * 1000000)) % variants.length;
    return variants[idx];
  }

  // ---------- разметка блока (один раз) ----------
  function buildCard() {
    const el = document.createElement('div');
    el.className = 'rune-card';
    el.setAttribute('aria-live', 'polite');

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'rune-card__close';
    close.title = 'Закрыть';
    close.setAttribute('aria-label', 'Закрыть');
    close.innerHTML = '&#10005;';
    close.addEventListener('click', closeCard);

    const title = document.createElement('h2');
    title.className = 'rune-card__title';

    const pos = document.createElement('div');
    pos.className = 'rune-card__pos';

    const img = document.createElement('img');
    img.className = 'rune-card__img';
    img.alt = '';

    const text = document.createElement('div');
    text.className = 'rune-card__text';

    const link = document.createElement('a');
    link.className = 'rune-card__link';
    link.href = '#';
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'полное описание руны →';

    el.append(close, title, pos, img, text, link);
    document.body.appendChild(el);
    return el;
  }

  // ---------- вывод содержимого выпавшей руны ----------
  function showRune(v) {
    const RUNES = window.RUNES;
    const r = RUNES[v.rune];
    card.querySelector('.rune-card__title').textContent = 'Руна ' + r.n + ' — ' + r.name;
    card.querySelector('.rune-card__pos').textContent =
      v.reversed ? 'перевёрнутое положение' : 'прямое положение';
    // для перевёрнутой руны — файл с «1» в имени; если его вдруг нет — показываем прямой
    const img = card.querySelector('.rune-card__img');
    img.src = 'RUNES/IMAGES/' + ((v.reversed && r.revImg) ? r.revImg : r.img);
    img.alt = r.name + (v.reversed ? ' (перевёрнутая)' : '');
    card.querySelector('.rune-card__text').textContent = v.reversed ? r.p : r.m;
    card.querySelector('.rune-card__link').href = 'RUNES/run' + r.n + '.html';
  }

  // ---------- открытие: медленное проявление (CSS transition) ----------
  function openCard() {
    if (card.classList.contains('visible')) return;   // уже открыт — просто сменим контент
    card.classList.add('visible');
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ---------- закрытие по крестику: медленное исчезновение ----------
  function closeCard() {
    if (!card.classList.contains('visible')) return;
    card.classList.remove('visible');                 // opacity 1 -> 0 за 3s
  }

  // ---------- обработчик кнопки «Вытащить руну» ----------
  function bindButton() {
    const button = document.querySelector('[data-rune-btn]');
    if (!button) return;

    button.addEventListener('click', function () {
      const variant = pickVariant();
      if (!variant) {
        console.warn('runes-card: no records in window.RUNES -> include runes_data.js before this script');
        return;
      }
      if (!card) card = buildCard();
      void getComputedStyle(card).opacity;            // фиксируем стартовое состояние перехода
      showRune(variant);
      openCard();
    });
  }

  bindButton();
}());
