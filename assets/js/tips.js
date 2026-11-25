/*!
 * Советы: фильтр карточек, интерактивный чек-лист и лунная иллюстрация.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'lunaria.checklist.v1';

  function initFilters() {
    const chips = document.querySelectorAll('[data-filter]');
    const cards = Array.from(document.querySelectorAll('[data-category]'));
    const empty = document.querySelector('[data-tips-empty]');
    const count = document.querySelector('[data-tip-count]');
    if (!chips.length || !cards.length) return;

    function apply(filter) {
      let visible = 0;
      cards.forEach((card) => {
        const categories = (card.dataset.category || '').split(/\s+/);
        const show = filter === 'all' || categories.includes(filter);
        card.classList.toggle('is-hidden', !show);
        if (show) visible++;
      });
      chips.forEach((chip) => {
        const active = chip.dataset.filter === filter;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', String(active));
      });
      if (empty) empty.style.display = visible ? 'none' : 'block';
      if (count) count.textContent = String(visible);
    }

    chips.forEach((chip) => {
      chip.addEventListener('click', () => apply(chip.dataset.filter));
    });
  }

  function initChecklist() {
    const inputs = Array.from(document.querySelectorAll('[data-check]'));
    if (!inputs.length) return;
    const bar = document.querySelector('[data-check-progress]');
    const count = document.querySelector('[data-check-count]');
    const reset = document.querySelector('[data-check-reset]');
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (error) {
      saved = {};
    }

    function update() {
      const checked = inputs.filter((input) => input.checked).length;
      if (bar) bar.style.width = Math.round((checked / inputs.length) * 100) + '%';
      if (count) count.textContent = checked + ' / ' + inputs.length;
      const values = {};
      inputs.forEach((input) => { values[input.dataset.check] = input.checked; });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
      } catch (error) {
        /* localStorage может быть недоступен */
      }
    }

    inputs.forEach((input) => {
      input.checked = saved[input.dataset.check] === true;
      input.addEventListener('change', update);
    });

    if (reset) {
      reset.addEventListener('click', () => {
        inputs.forEach((input) => { input.checked = false; });
        update();
      });
    }
    update();
  }

  function initMoon() {
    const target = document.querySelector('[data-tips-moon]');
    if (!target || !window.MoonCalc) return;
    const angle = window.MoonCalc.phaseAngle(new Date());
    target.innerHTML = window.MoonCalc.moonSVG(angle, 280);
  }

  function init() {
    initFilters();
    initChecklist();
    initMoon();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
