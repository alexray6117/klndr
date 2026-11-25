/*!
 * Страница магнитных бурь: сборка всех виджетов из нормализованной модели.
 */
(function () {
  'use strict';

  const S = window.StormData;
  const UI = window.StormUI;
  const M = window.MoonCalc;
  let model = null;
  let chartMode = '72h';

  function set(selector, value) {
    const node = document.querySelector(selector);
    if (node) node.textContent = value;
  }

  function setHtml(selector, value) {
    const node = document.querySelector(selector);
    if (node) node.innerHTML = value;
  }

  function shortDate(date) {
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date);
  }

  function shortDateTime(date) {
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
  }

  function renderChart() {
    const container = document.querySelector('[data-kp-chart]');
    if (container && model) UI.renderKpChart(container, model, { mode: chartMode, height: 310 });
    document.querySelectorAll('[data-chart-mode]').forEach((button) => {
      const active = button.dataset.chartMode === chartMode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
  }

  function renderMain() {
    if (!model) return;
    const current = model.current;
    const currentClass = model.currentClass;

    UI.renderGauge(document.querySelector('[data-gauge]'), model, { compact: false });
    set('[data-metric-current]', current ? current.kp.toFixed(1) : '—');
    set('[data-metric-current-sub]', currentClass.label);
    set('[data-gauge-updated]', 'обновлено ' + S.timeAgo(model.fetchedAt));

    const liveDot = document.querySelector('[data-gauge-live]');
    if (liveDot) {
      liveDot.innerHTML = '<i class="source-status__dot" style="--dot-color:' + (model.live ? '#75e0b0' : '#ffcf73') + '"></i>' + (model.live ? 'live' : 'demo');
    }

    const classChip = document.querySelector('[data-current-class]');
    if (classChip) {
      classChip.style.borderColor = currentClass.color + '55';
      classChip.style.color = currentClass.color;
      classChip.innerHTML = '<i class="chip__dot" style="background:' + currentClass.color + ';box-shadow:0 0 9px ' + currentClass.color + '"></i>' + currentClass.label;
    }

    if (model.next24Peak) {
      set('[data-metric-24]', model.next24Peak.kp.toFixed(1));
      set('[data-metric-24-sub]', shortDateTime(model.next24Peak.time) + ' · ' + S.classFor(model.next24Peak.kp).label);
    } else {
      set('[data-metric-24]', '—');
      set('[data-metric-24-sub]', 'прогноз временно недоступен');
    }

    const nearest = model.nearest;
    if (nearest) {
      set('[data-metric-nearest]', nearest.isNow ? 'Идёт сейчас' : shortDate(nearest.start));
      set('[data-metric-nearest-sub]', 'Kp ' + nearest.maxKp.toFixed(1) + ' · ' + nearest.classInfo.label.toLowerCase());
    } else {
      set('[data-metric-nearest]', 'Нет');
      set('[data-metric-nearest-sub]', 'в ближайшие 3 дня спокойно');
    }

    if (model.forecastPeak) {
      set('[data-metric-peak]', model.forecastPeak.kp.toFixed(1));
      set('[data-metric-peak-sub]', shortDate(model.forecastPeak.time) + ' · ' + S.classFor(model.forecastPeak.kp).label);
    } else {
      set('[data-metric-peak]', '—');
      set('[data-metric-peak-sub]', 'нет прогноза');
    }

    UI.renderStatus(document.querySelector('[data-hero-source]'), model);
    UI.renderHeatmap(document.querySelector('[data-heatmap]'), model);
    UI.renderUpcoming(document.querySelector('[data-upcoming]'), model, { limit: 4 });
    renderChart();

    const status = document.querySelector('[data-source-status]');
    if (status) {
      status.innerHTML = '<i class="source-status__dot" style="--dot-color:' + (model.live ? '#75e0b0' : '#ffcf73') + '"></i>' +
        UI.escapeHtml(model.sourceLabel) + ' · ' + UI.escapeHtml('обновлено ' + S.timeAgo(model.fetchedAt));
    }

    const ctaMoon = document.querySelector('[data-storm-moon]');
    if (ctaMoon && M) {
      const info = M.dayInfo(new Date(), []);
      ctaMoon.innerHTML = M.moonSVG(info.angle, 280);
    }
  }

  function renderInitial() {
    const quick = S.quick();
    model = quick;
    UI.renderScale(document.querySelector('[data-scale]'));
    renderMain();

    S.load().then((live) => {
      model = live;
      renderMain();
    }).catch(() => {});

    window.addEventListener('stormdata:refresh', (event) => {
      model = event.detail;
      renderMain();
    });
  }

  function initTabs() {
    document.querySelectorAll('[data-chart-mode]').forEach((button) => {
      button.addEventListener('click', () => {
        chartMode = button.dataset.chartMode;
        renderChart();
      });
    });
  }

  function initRefresh() {
    const button = document.querySelector('[data-refresh]');
    if (!button) return;
    button.addEventListener('click', () => {
      if (button.disabled) return;
      button.disabled = true;
      button.classList.add('is-loading');
      const original = button.innerHTML;
      button.innerHTML = '<span data-icon="refresh"></span> Обновляем…';
      if (window.Site) window.Site.hydrateIcons(button);
      S.load({ force: true }).then((next) => {
        model = next;
        renderMain();
        window.dispatchEvent(new CustomEvent('stormdata:refresh', { detail: next }));
      }).catch(() => {}).finally(() => {
        button.disabled = false;
        button.classList.remove('is-loading');
        button.innerHTML = original;
        if (window.Site) window.Site.hydrateIcons(button);
      });
    });
  }

  function init() {
    if (!S || !UI) return;
    renderInitial();
    initTabs();
    initRefresh();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
