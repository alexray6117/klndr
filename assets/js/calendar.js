/*!
 * Страница лунного календаря: сетка месяца, выбор дня, детали,
 * главные фазы и отметки геомагнитных бурь.
 */
(function () {
  'use strict';

  const M = window.MoonCalc;
  const S = window.StormData;
  const H = window.Holidays;
  const P = window.Planetary;
  const state = {
    viewYear: 0,
    viewMonth: 0,
    selected: new Date(),
    monthCache: new Map(),
    stormModel: null,
    stormMap: new Map(),
    holidaysReady: false
  };

  const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

  const ADVICE = {
    'new': 'Тихий старт. Не требуйте от себя рывка: планируйте, записывайте идеи и оставьте пространство для отдыха. Хорошее время для восстановления сна.',
    'waxing-crescent': 'Мягкий набор энергии. Начинайте небольшие дела, которые давно откладывали, но не берите на себя слишком много обещаний.',
    'first-quarter': 'Точка действия. Легче даются решения и разговоры, но растёт внутреннее напряжение — делите большие задачи на короткие шаги.',
    'waxing-gibbous': 'Фаза набора высоты. Энергии много; направьте её в завершение начатого и не забывайте про паузы, чтобы не перегреться.',
    'full': 'Пик лунного цикла. Эмоции и впечатления ярче, сон может быть чутким. Снизьте информационный шум и избегайте лишних конфликтов.',
    'waning-gibbous': 'Спокойная отдача. Хорошее время разобрать накопленное, завершить проекты и вернуть себе ощущение ясности.',
    'last-quarter': 'Точка завершения. Отпускайте то, что больше не работает, и не начинайте новое с ощущением «надо успеть».',
    'waning-crescent': 'Тишина перед новым циклом. Больше отдыха, меньше стимулов. Позаботьтесь о теле и завершите мелкие хвосты.'
  };

  function localKey(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseDateParam() {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('date');
    if (!raw) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0, 0);
    return isNaN(date.getTime()) ? null : date;
  }

  function getMonth(year, month) {
    const key = year + '-' + month;
    if (!state.monthCache.has(key)) state.monthCache.set(key, M.monthData(year, month, new Date()));
    return state.monthCache.get(key);
  }

  function updateUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('date', localKey(state.selected));
    history.replaceState(null, '', url.pathname + '?' + url.searchParams.toString());
  }

  function buildStormMap(model) {
    const map = new Map();
    if (!model) return map;
    model.all.forEach((point) => {
      const key = localKey(point.time);
      const existing = map.get(key);
      if (!existing || point.kp > existing.kp) map.set(key, point);
    });
    return map;
  }

  function stormForDate(date) {
    return state.stormMap.get(localKey(date)) || null;
  }

  /* Ячейка геомагнитного фона. Вне окна данных NOAA бейдж не рисуем,
     чтобы не выдумывать значения и не засорять таблицу. */
  function kpCell(day) {
    const storm = stormForDate(day.date);
    if (!storm) return '';
    const cls = S.classFor(storm.kp);
    const level = cls.level >= 1 ? 'storm' : (storm.kp >= 3 ? 'active' : 'calm');
    return '<span class="cal-day__kp cal-day__kp--' + level + '" style="--kp-color:' + cls.color + '" ' +
      'title="' + escapeHtml(cls.label) + ', Kp ' + storm.kp.toFixed(1) + '">' +
      '<i class="cal-day__kp-dot"></i>Kp ' + storm.kp.toFixed(1) +
    '</span>';
  }

  /* Полоска напряжённых планетных влияний внизу ячейки.
     Открытые элементы NASA JPL → геоцентрические долготы → аспекты 90°/180°. */
  function aspectStrip(day) {
    if (!P) return '';
    let summary;
    try {
      summary = P.summaryFor(
        new Date(day.date.getFullYear(), day.date.getMonth(), day.date.getDate(), 12, 0, 0, 0),
        moonLongitudeFor(day)
      );
    } catch (error) {
      return '';
    }
    day.planetary = summary;

    const tip = summary.meta.label + '. ' + summary.text +
      ' Влияния рассчитаны по открытым элементам NASA JPL.';

    return '<span class="cal-day__aspects cal-day__aspects--' + summary.meta.key + '" ' +
      'style="--aspect-color:' + summary.meta.color + '" ' +
      'data-tooltip="' + escapeHtml(tip) + '" ' +
      'title="' + escapeHtml(tip) + '" ' +
      'aria-hidden="true">' +
      '<i class="cal-day__aspects-bar"></i>' +
      (summary.list.length ? '<span class="cal-day__aspects-count">' + summary.list.length + '</span>' : '') +
    '</span>';
  }

  function moonLongitudeFor(day) {
    return M.moonPosition(day.date).longitude;
  }

  /* Подпись для новолуния и полнолуния под номером дня.
     Только для дней текущего месяца и только для суток, в которые
     действительно попадает точный момент фазы. */
  function phaseCaption(day) {
    if (!day.inMonth) return '';
    if (day.isNewMoonDay) return '<span class="cal-day__caption cal-day__caption--new">Новолуние</span>';
    if (day.isFullMoonDay) return '<span class="cal-day__caption cal-day__caption--full">Полнолуние</span>';
    return '';
  }

  /* Итог недели: преобладающая фаза и геомагнитный фон за 7 дней. */
  function weekSummary(week) {
    const inMonth = week.days.filter((day) => day.inMonth);
    const pool = inMonth.length ? inMonth : week.days;

    const counts = {};
    pool.forEach((day) => { counts[day.phaseKey] = (counts[day.phaseKey] || 0) + 1; });
    const dominant = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    const meta = M.PHASE_META[dominant];

    // pool содержит объекты дня, а stormForDate ждёт Date.
    const readings = pool.map((day) => stormForDate(day.date)).filter(Boolean);
    let stormText = 'нет данных';
    let stormLevel = 'none';
    if (readings.length) {
      const peak = readings.reduce((best, item) => (item.kp > best.kp ? item : best), readings[0]);
      const cls = S.classFor(peak.kp);
      stormText = cls.label.toLowerCase() + ', Kp до ' + peak.kp.toFixed(1);
      stormLevel = cls.level >= 1 ? 'storm' : (peak.kp >= 3 ? 'active' : 'calm');
    }

    const keyEvent = M.PHASES
      .map((phase) => ({ phase, event: pool.find((day) => day.isKeyPhase && day.phaseKey === phase.key) }))
      .find((item) => item.event);

    return {
      phase: meta ? meta.name : '—',
      energy: meta ? meta.energy : '',
      stormText,
      stormLevel,
      keyEvent: keyEvent ? { name: keyEvent.phase.name, date: keyEvent.event.date } : null
    };
  }

  function renderCalendar() {
    const month = getMonth(state.viewYear, state.viewMonth);
    const title = document.querySelector('[data-month-title]');
    const year = document.querySelector('[data-month-year]');
    if (title) title.textContent = month.monthNameCapitalized;
    if (year) year.textContent = month.year;

    const today = new Date();
    const selectedKey = localKey(state.selected);
    const grid = document.querySelector('[data-calendar-grid]');
    if (!grid) return;

    const dowNames = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
    const dowShort = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

    let html = '<div class="cal-row cal-row--head" role="row">' +
      '<div class="cal-weeknum cal-weeknum--head" role="columnheader">Неделя</div>';
    dowShort.forEach((name, index) => {
      html += '<div class="cal-dow' + (index >= 5 ? ' cal-dow--weekend' : '') + '" role="columnheader">' +
        '<span class="cal-dow__short">' + name + '</span>' +
        '<span class="cal-dow__full">' + dowNames[index] + '</span>' +
      '</div>';
    });
    html += '</div>';

    month.weeks.forEach((week) => {
      html += '<div class="cal-row cal-row--days" role="row">';
      html += '<div class="cal-weeknum" role="rowheader" title="Неделя ' + week.number + ' по ISO 8601">' +
        '<span>' + week.number + '</span></div>';

      week.days.forEach((day) => {
        const key = localKey(day.date);
        const classes = ['cal-day'];
        if (!day.inMonth) classes.push('is-outside');
        if (M.sameDay(day.date, today)) classes.push('is-today');
        if (key === selectedKey) classes.push('is-selected');
        if (day.isKeyPhase) classes.push('is-key-phase');
        if (day.isNewMoon) classes.push('is-new-moon');
        if (day.isFullMoon) classes.push('is-full-moon');

        const off = H ? H.isOff(day.date) : (day.date.getDay() === 0 || day.date.getDay() === 6);
        if (off) classes.push('is-off');
        if (H && H.isHoliday(day.date)) classes.push('is-holiday');

        const storm = stormForDate(day.date);
        const stormLabel = storm ? S.classFor(storm.kp).label + ', Kp ' + storm.kp.toFixed(1) : 'нет данных Kp';
        const holidayNote = off ? (H && H.reason(day.date) ? H.reason(day.date) + ', ' : 'нерабочий день, ') : '';
        const planetNote = day.planetary ? ' Напряжённые планетные влияния: ' + day.planetary.text : '';
        const label = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(day.date) +
          ', ' + holidayNote + day.phaseName + ', Луна в ' + M.zodiacIn(day.zodiac) + ', ' + stormLabel + planetNote;

        html += '<button type="button" role="gridcell" class="' + classes.join(' ') + '" ' +
          'data-date="' + key + '" aria-selected="' + (key === selectedKey) + '" aria-label="' + escapeHtml(label) + '">' +
          '<span class="cal-day__head">' +
            '<span class="cal-day__num">' + day.date.getDate() + '</span>' +
            /* Луна сверху, знак зодиака ниже — вертикально справа от числа. */
            '<span class="cal-day__marks">' +
              '<span class="cal-day__moon">' + M.phaseDiskSVG(day.angle, 39, {
                exactNew: day.isNewMoonDay,
                exactFull: day.isFullMoonDay
              }) + '</span>' +
              '<span class="cal-day__zodiac" title="Луна в знаке ' + escapeHtml(day.zodiac.name) + '">' +
                '<span class="zodiac-glyph">' + day.zodiac.symbol + '</span>' +
              '</span>' +
            '</span>' +
          '</span>' +
          phaseCaption(day) +
          kpCell(day) +
          aspectStrip(day) +
        '</button>';
      });
      html += '</div>';

      // Строка-подпись под неделей: тема фазы и геомагнитный фон (как в макете).
      const summary = weekSummary(week);
      html += '<div class="cal-row cal-row--note">' +
        '<div class="cal-weeknum cal-weeknum--note" aria-hidden="true"></div>' +
        '<div class="cal-note">' +
          '<span class="cal-note__phase"><i class="cal-note__dot"></i>' + escapeHtml(summary.phase) +
            (summary.energy ? ' · ' + escapeHtml(summary.energy) : '') + '</span>' +
          '<span class="cal-note__geo cal-note__geo--' + summary.stormLevel + '">' +
            '<span data-icon="pulse"></span>Геомагнитный фон: ' + escapeHtml(summary.stormText) +
          '</span>' +
        '</div>' +
      '</div>';
    });

    grid.innerHTML = html;
    if (window.Site && window.Site.hydrateIcons) window.Site.hydrateIcons(grid);
  }

  function zodiacNote(sign) {
    const notes = {
      'Овен': 'больше решимости, но и импульсивности',
      'Телец': 'тяга к стабильности, телу и простым удовольствиям',
      'Близнецы': 'лёгкость в общении и рассеянное внимание',
      'Рак': 'чувствительность, забота и потребность в доме',
      'Лев': 'желание быть заметным и делиться теплом',
      'Дева': 'внимание к деталям и порядку',
      'Весы': 'поиск баланса и красивых решений',
      'Скорпион': 'глубина, интуиция и сильные чувства',
      'Стрелец': 'оптимизм, движение и желание расширить горизонт',
      'Козерог': 'собранность и долгие цели',
      'Водолей': 'нестандартность и свобода',
      'Рыбы': 'мягкость, мечтательность и тонкая чувствительность'
    };
    return notes[sign] || 'свой особый оттенок';
  }

  function renderDayPanel() {
    const month = getMonth(state.selected.getFullYear(), state.selected.getMonth() + 1);
    const info = M.dayInfo(new Date(state.selected.getFullYear(), state.selected.getMonth(), state.selected.getDate(), 12, 0, 0, 0), month.events);
    const moon = document.querySelector('[data-day-moon]');
    if (moon) moon.innerHTML = M.moonSVG(info.angle, 180);

    const dateLong = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(info.date);
    const weekday = WEEKDAYS[info.date.getDay()];

    const set = (selector, value) => {
      const node = document.querySelector(selector);
      if (node) node.textContent = value;
    };

    set('[data-day-date]', dateLong);
    set('[data-day-weekday]', weekday);
    set('[data-day-phase]', info.phaseName);
    set('[data-day-phase-sub]', info.energy + ' · ' + Math.round(info.illumination * 100) + '% освещённости');
    set('[data-day-illum]', Math.round(info.illumination * 100) + '%');
    set('[data-day-ld]', info.lunarDay + '-й');
    set('[data-day-tithi]', info.tithi.name);
    set('[data-day-paksha]', info.tithi.paksha + ' пакша');
    set('[data-day-zodiac]', info.zodiac.name);
    const zodiacStrong = document.querySelector('[data-day-zodiac]');
    if (zodiacStrong) zodiacStrong.innerHTML = '<span class="zodiac-glyph">' + info.zodiac.symbol + '</span> ' + info.zodiac.name;
    set('[data-day-element]', 'стихия ' + info.zodiac.element.toLowerCase());
    set('[data-day-age]', info.age.toFixed(1) + ' дн.');
    const distance = Math.round(info.distance).toLocaleString('ru-RU') + ' км';
    set('[data-day-distance]', distance);
    set('[data-day-distance-note]', info.distance < 360000 ? 'близко · суперлуние' : 'до Земли');

    const illumBar = document.querySelector('[data-day-illum-bar]');
    if (illumBar) illumBar.style.width = Math.round(info.illumination * 100) + '%';

    const advice = document.querySelector('[data-day-advice]');
    if (advice) {
      advice.style.setProperty('--advice-color', info.color);
      advice.innerHTML = '<strong>Совет дня.</strong> ' + ADVICE[info.phaseKey] + ' Луна в знаке ' + info.zodiac.name + ' добавляет ' + zodiacNote(info.zodiac.name) + '.';
    }

    const storm = stormForDate(info.date);
    const stormValue = document.querySelector('[data-day-storm]');
    const stormNote = document.querySelector('[data-day-storm-note]');
    if (stormValue && stormNote) {
      if (storm) {
        const cls = S.classFor(storm.kp);
        stormValue.textContent = 'Kp ' + storm.kp.toFixed(1);
        stormValue.style.color = cls.color;
        stormNote.textContent = cls.label;
      } else {
        stormValue.textContent = '—';
        stormValue.style.color = '';
        stormNote.textContent = 'нет данных';
      }
    }

    const ctaMoon = document.querySelector('[data-cta-moon]');
    if (ctaMoon) ctaMoon.innerHTML = M.moonSVG(info.angle, 280);
  }

  function renderPhaseTimeline() {
    const container = document.querySelector('[data-phase-timeline]');
    if (!container) return;
    const month = getMonth(state.viewYear, state.viewMonth);
    const phases = month.eventsInMonth.filter((event) => ['new', 'first-quarter', 'full', 'last-quarter'].includes(event.key));
    if (!phases.length) {
      container.innerHTML = '<div class="empty-state" style="grid-column:1/-1">В этом месяце фазы не найдены.</div>';
      return;
    }
    // Ссылки на CSS-переменные: цвета фаз переключаются вместе с темой.
    const colors = {
      'new': 'var(--muted-2, #9aa5d6)',
      'first-quarter': 'var(--indigo, #9fb8ff)',
      'full': 'var(--gold, #ffd58a)',
      'last-quarter': 'var(--violet, #c8b6ff)'
    };
    container.innerHTML = phases.map((event) => {
      const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(event.date);
      const time = M.formatTime(event.date);
      return '<article class="phase-event" style="--phase-color:' + colors[event.key] + '">' +
        '<div class="phase-event__moon">' + M.moonSVG(event.angle, 44) + '</div>' +
        '<div class="phase-event__date">' + date + ' · ' + time + '</div>' +
        '<h3>' + event.name + '</h3>' +
        '<p>' + (event.key === 'new' ? 'Начало нового лунного цикла' : event.key === 'full' ? 'Пик освещённости и эмоций' : 'Точка поворота лунного месяца') + '</p>' +
      '</article>';
    }).join('');
  }

  function renderAll() {
    renderCalendar();
    renderDayPanel();
    renderPhaseTimeline();
  }

  function selectDate(date, focus) {
    state.selected = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
    if (state.selected.getFullYear() !== state.viewYear || state.selected.getMonth() + 1 !== state.viewMonth) {
      state.viewYear = state.selected.getFullYear();
      state.viewMonth = state.selected.getMonth() + 1;
    }
    renderAll();
    updateUrl();
    if (focus) {
      const button = document.querySelector('.cal-day[data-date="' + localKey(state.selected) + '"]');
      if (button) button.focus();
    }
  }

  function changeMonth(delta) {
    const target = new Date(state.viewYear, state.viewMonth - 1 + delta, 1, 12);
    const now = new Date();
    let day;
    if (target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth()) {
      day = now.getDate();
    } else {
      day = Math.min(state.selected.getDate(), new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate());
    }
    state.viewYear = target.getFullYear();
    state.viewMonth = target.getMonth() + 1;
    state.selected = new Date(target.getFullYear(), target.getMonth(), day, 12);
    renderAll();
    updateUrl();
    // Для нового года может понадобиться отдельная загрузка календаря.
    if (H) loadHolidays([state.viewYear]);
  }

  function initCurrentSummary() {
    const now = new Date();
    const month = getMonth(now.getFullYear(), now.getMonth() + 1);
    const info = M.dayInfo(now, month.events);
    const disk = document.querySelector('[data-current-moon]');
    if (disk) disk.innerHTML = M.moonSVG(info.angle, 58);
    const phase = document.querySelector('[data-current-phase]');
    if (phase) phase.textContent = info.phaseName;
    const illum = document.querySelector('[data-current-illum]');
    if (illum) illum.textContent = Math.round(info.illumination * 100) + '% · ' + (info.angle <= 180 ? 'растущая' : 'убывающая');
  }

  function init() {
    if (!M) return;
    const parsed = parseDateParam() || new Date();
    state.selected = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12);
    state.viewYear = state.selected.getFullYear();
    state.viewMonth = state.selected.getMonth() + 1;

    initCurrentSummary();
    initTooltips();
    renderAll();

    const prev = document.querySelector('[data-cal-prev]');
    const next = document.querySelector('[data-cal-next]');
    const today = document.querySelector('[data-cal-today]');
    const dayToday = document.querySelector('[data-day-today]');
    if (prev) prev.addEventListener('click', () => changeMonth(-1));
    if (next) next.addEventListener('click', () => changeMonth(1));
    if (today) today.addEventListener('click', () => selectDate(new Date(), false));
    if (dayToday) dayToday.addEventListener('click', () => selectDate(new Date(), true));

    const grid = document.querySelector('[data-calendar-grid]');
    if (grid) {
      grid.addEventListener('click', (event) => {
        const cell = event.target.closest('.cal-day');
        if (!cell) return;
        const date = new Date(cell.dataset.date + 'T12:00:00');
        if (!isNaN(date.getTime())) selectDate(date, false);
      });
      grid.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        const current = event.target.closest('.cal-day');
        if (!current) return;
        event.preventDefault();
        const offset = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' ? -7 : 7;
        const date = new Date(state.selected.getTime() + offset * 86400000);
        selectDate(date, true);
      });
    }

    state.stormModel = S.quick();
    state.stormMap = buildStormMap(state.stormModel);
    renderCalendar();
    renderDayPanel();
    const applyStorms = (model) => {
      state.stormModel = model;
      state.stormMap = buildStormMap(model);
      renderCalendar();
      renderDayPanel();
    };
    S.load().then(applyStorms).catch(() => {});
    window.addEventListener('stormdata:refresh', (event) => applyStorms(event.detail));

    // Производственный календарь подгружается отдельно: до ответа работают
    // выходные по дню недели, после — праздники и переносы.
    if (H) {
      const years = [state.viewYear];
      if (state.selected.getFullYear() !== state.viewYear) years.push(state.selected.getFullYear());
      loadHolidays(years);
    }
  }

  /* Загружает производственный календарь и перерисовывает таблицу. */
  function loadHolidays(years) {
    const unique = Array.from(new Set(years));
    Promise.all(unique.map((year) => H.ensure(year)))
      .then(() => {
        state.holidaysReady = true;
        renderCalendar();
        renderDayPanel();
        updateHolidayStatus();
      })
      .catch(() => {});
  }

  function updateHolidayStatus() {
    const node = document.querySelector('[data-holiday-status]');
    if (node && H) node.textContent = H.statusLabel();
  }

  /* Всплывающая подсказка для полоски планетных влияний.
     Используем один общий элемент, чтобы не плодить узлы в таблице. */
  let tooltipNode = null;

  function ensureTooltip() {
    if (tooltipNode) return tooltipNode;
    tooltipNode = document.createElement('div');
    tooltipNode.className = 'cal-tooltip';
    tooltipNode.setAttribute('role', 'tooltip');
    tooltipNode.hidden = true;
    document.body.appendChild(tooltipNode);
    return tooltipNode;
  }

  function showTooltip(target) {
    const text = target.getAttribute('data-tooltip');
    if (!text) return;
    const tip = ensureTooltip();
    tip.textContent = text;
    tip.hidden = false;
    const rect = target.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    // Держим подсказку в пределах окна.
    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - tipRect.width - 8));
    let top = rect.top - tipRect.height - 8;
    if (top < 8) top = rect.bottom + 8;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  function hideTooltip() {
    if (tooltipNode) tooltipNode.hidden = true;
  }

  function initTooltips() {
    document.addEventListener('pointerover', (event) => {
      const target = event.target.closest('[data-tooltip]');
      if (target) showTooltip(target);
    });
    document.addEventListener('pointerout', (event) => {
      if (event.target.closest('[data-tooltip]')) hideTooltip();
    });
    document.addEventListener('focusin', (event) => {
      const target = event.target.closest('[data-tooltip]');
      if (target) showTooltip(target);
    });
    document.addEventListener('focusout', () => hideTooltip());
    window.addEventListener('scroll', hideTooltip, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
