/*!
 * Главная страница: сегодняшняя Луна, недельная полоса фаз,
 * геомагнитный виджет и общая хронология событий.
 */
(function () {
  'use strict';

  const M = window.MoonCalc;
  const S = window.StormData;

  function text(selector, value) {
    const node = document.querySelector(selector);
    if (node) node.textContent = value;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatEventDate(date) {
    return {
      day: new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date),
      time: new Intl.DateTimeFormat('ru-RU', { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(date)
    };
  }

  function initMoon() {
    if (!M) return;
    const now = new Date();
    const month = M.monthData(now.getFullYear(), now.getMonth() + 1, now);
    const today = M.dayInfo(now, month.events);
    const angle = today.angle;
    const meta = M.PHASE_META[today.phaseKey];

    const heroMoon = document.querySelector('[data-hero-moon]');
    if (heroMoon) heroMoon.innerHTML = M.moonSVG(angle, 320, { className: 'hero-moon-svg' });

    const ctaMoon = document.querySelector('[data-cta-moon]');
    if (ctaMoon) ctaMoon.innerHTML = M.moonSVG(angle, 280);

    const homeMoon = document.querySelector('[data-home-moon]');
    if (homeMoon) homeMoon.innerHTML = M.moonSVG(angle, 180);

    text('[data-hero-phase]', today.phaseName);
    text('[data-hero-illum]', Math.round(today.illumination * 100) + '% освещено');

    text('[data-stat-phase]', today.phaseShort);
    text('[data-stat-phase-sub]', (angle <= 180 ? 'растущая' : 'убывающая') + ' · ' + Math.round(today.illumination * 100) + '% освещено');
    text('[data-stat-day]', today.lunarDay + '-й');
    text('[data-stat-tithi]', today.tithi.full + ' · ' + today.zodiac.name);

    text('[data-home-phase]', today.phaseName);
    text('[data-home-phase-sub]', today.energy + ' · ' + meta.element);
    text('[data-home-illum]', Math.round(today.illumination * 100) + '%');
    text('[data-home-day]', today.lunarDay + '-й');
    const zodiacFact = document.querySelector('[data-home-zodiac]');
    if (zodiacFact) zodiacFact.innerHTML = '<span class="zodiac-glyph">' + today.zodiac.symbol + '</span> ' + today.zodiac.name;
    text('[data-today-tithi]', today.tithi.full + ' · ' + today.phaseShort);

    renderWeek(now, month);
  }

  function renderWeek(now, month) {
    const strip = document.querySelector('[data-week-strip]');
    if (!strip) return;
    const days = [];
    for (let index = 0; index < 7; index++) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index, 12, 0, 0, 0);
      const info = M.dayInfo(date, month.events);
      const weekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(date).replace('.', '');
      days.push(
        '<div class="week-day' + (index === 0 ? ' is-today' : '') + '" title="' + escapeHtml(info.phaseName + ', ' + info.lunarDay + '-й лунный день') + '">' +
          '<span>' + escapeHtml(weekday) + '</span>' +
          M.miniMoonSVG(info.angle, 22) +
          '<span class="week-day__num">' + date.getDate() + '</span>' +
          '<span class="week-day__ld">' + info.lunarDay + ' л.д.</span>' +
        '</div>'
      );
    }
    strip.innerHTML = days.join('');
  }

  function stormState(model) {
    text('[data-hero-kp]', model.current ? model.current.kp.toFixed(1) : '—');
    text('[data-hero-kp-label]', model.current ? model.currentClass.label : 'нет данных');
    text('[data-stat-kp]', model.current ? 'Kp ' + model.current.kp.toFixed(1) : '—');
    text('[data-stat-kp-sub]', model.current ? model.currentClass.label : 'нет данных');
    const statKp = document.querySelector('[data-stat-kp]');
    if (statKp) statKp.style.color = model.current ? model.currentClass.color : '';

    const nearest = model.nearest;
    if (nearest) {
      text('[data-stat-storm]', M ? M.formatDate(nearest.start, { day: 'numeric', month: 'short' }) : '—');
      text('[data-stat-storm-sub]', 'Kp ' + nearest.maxKp.toFixed(1) + ' · ' + nearest.classInfo.label.toLowerCase());
    } else {
      text('[data-stat-storm]', 'Нет в прогнозе');
      text('[data-stat-storm-sub]', 'ближайшие 3 дня спокойны');
    }

    const kp = model.current ? model.current.kp : 0;
    const info = model.currentClass;
    const ring = document.querySelector('[data-home-kp-ring]');
    if (ring) {
      ring.style.setProperty('--storm-glow', info.glow);
      ring.style.borderColor = info.color + '45';
      const number = ring.querySelector('strong');
      if (number) number.style.color = info.color;
    }
    text('[data-home-kp]', kp.toFixed(1));
    text('[data-home-kp-label]', info.label);
    text('[data-home-kp-health]', info.health);

    const source = document.querySelector('[data-home-source]');
    if (source) {
      source.innerHTML = '<i class="source-status__dot" style="--dot-color:' + (model.live ? '#75e0b0' : '#ffcf73') + '"></i>' +
        escapeHtml(model.sourceLabel) + ' · ' + escapeHtml(S.timeAgo(model.fetchedAt));
      source.classList.toggle('source-status--demo', !model.live);
      if (model.live) source.removeAttribute('title');
      else source.title = model.sourceNote || 'Демонстрационные данные';
    }

    const spark = document.querySelector('[data-home-spark]');
    if (spark) window.StormUI.renderSparkline(spark, model, { height: 64 });
    text('[data-home-storm-note]', model.live ? model.sourceLabel + ' · обновлено ' + S.timeAgo(model.fetchedAt) : 'демо-режим');
  }

  function renderEvents(model) {
    const container = document.getElementById('home-events');
    if (!container || !M) return;
    const now = new Date();
    const events = [];

    const phaseEvents = M.phaseEvents(new Date(now.getTime() - 86400000), new Date(now.getTime() + 34 * 86400000));
    phaseEvents
      .filter((event) => event.date.getTime() > now.getTime())
      .slice(0, 5)
      .forEach((event) => {
        const moonInfo = M.dayInfo(event.date, phaseEvents);
        events.push({
          date: event.date,
          type: 'moon',
          title: event.name,
          description: 'Луна в ' + moonInfo.zodiac.name + ' · ' + Math.round(moonInfo.illumination * 100) + '% освещённости',
          badge: 'Луна',
          color: '#ffd58a',
          icon: event.key === 'new' ? 'moon' : event.key === 'full' ? 'sparkles' : 'moon'
        });
      });

    if (model) {
      model.upcoming
        .filter((storm) => storm.end.getTime() > now.getTime())
        .slice(0, 3)
        .forEach((storm) => {
          events.push({
            date: storm.start,
            type: 'storm',
            title: storm.classInfo.label,
            description: 'Kp ' + storm.maxKp.toFixed(1) + ' · ' + S.formatRange(storm),
            badge: storm.classInfo.short,
            color: storm.classInfo.color,
            icon: 'magnet'
          });
        });
    }

    events.sort((a, b) => a.date - b.date);
    const list = events.slice(0, 6);

    if (!list.length) {
      container.innerHTML = '<div class="empty-state">В ближайшие недели значимых событий не ожидается.</div>';
      return;
    }

    container.innerHTML = list.map((event) => {
      const date = formatEventDate(event.date);
      return '<div class="event-row" style="--event-color:' + event.color + '">' +
        '<div class="event-row__date"><strong>' + escapeHtml(date.day) + '</strong>' + escapeHtml(date.time) + '</div>' +
        '<div class="event-row__icon">' + window.Site.icon(event.icon) + '</div>' +
        '<div class="event-row__body"><h3>' + escapeHtml(event.title) + '</h3><p>' + escapeHtml(event.description) + '</p></div>' +
        '<span class="chip event-row__badge" style="border-color:' + event.color + '33;color:' + event.color + '">' + escapeHtml(event.badge) + '</span>' +
      '</div>';
    }).join('');
  }

  function init() {
    if (!M) return;
    initMoon();
    const quick = S.quick();
    stormState(quick);
    renderEvents(quick);
    const apply = (model) => {
      stormState(model);
      renderEvents(model);
    };
    S.load().then(apply).catch(() => {});
    window.addEventListener('stormdata:refresh', (event) => apply(event.detail));
  }

  document.addEventListener('DOMContentLoaded', init);
})();
