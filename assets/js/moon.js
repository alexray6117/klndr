/*!
 * Лунный календарь — астрономический движок.
 * Геоцентрические эклиптические долготы Солнца и Луны по усечённым рядам Meeus.
 * Точность: фазы ±1–2 часа, освещённость ±0,5 %, положение Луны ±0,3°.
 * Все расчёты ведутся в UTC, отображение — в местном часовом поясе браузера.
 */
(function (global) {
  'use strict';

  const PI = Math.PI;
  const RAD = PI / 180;
  const SYNODIC_MONTH = 29.530588861;
  const MS_DAY = 86400000;

  const norm360 = (x) => ((x % 360) + 360) % 360;
  const sin = (deg) => Math.sin(deg * RAD);
  const cos = (deg) => Math.cos(deg * RAD);

  function toJulian(date) {
    return date.getTime() / MS_DAY + 2440587.5;
  }

  function fromJulian(jd) {
    return new Date((jd - 2440587.5) * MS_DAY);
  }

  /* ---------- Солнце ---------- */
  function sunLongitude(date) {
    const T = (toJulian(date) - 2451545.0) / 36525;
    const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    const C =
      (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) +
      (0.019993 - 0.000101 * T) * sin(2 * M) +
      0.000289 * sin(3 * M);
    return norm360(L0 + C);
  }

  /* ---------- Луна ---------- */
  function moonPosition(date) {
    const T = (toJulian(date) - 2451545.0) / 36525;
    const T2 = T * T;
    const T3 = T2 * T;
    const T4 = T3 * T;

    const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000);
    const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
    const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
    const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
    const F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);
    const A1 = norm360(119.75 + 131.849 * T);
    const A2 = norm360(53.09 + 479264.29 * T);
    const A3 = norm360(313.45 + 481266.484 * T);

    const sumL =
      6288774 * sin(Mp) +
      1274027 * sin(2 * D - Mp) +
      658314 * sin(2 * D) +
      213618 * sin(2 * Mp) -
      185116 * sin(M) -
      114332 * sin(2 * F) +
      58793 * sin(2 * D - 2 * Mp) +
      57066 * sin(2 * D - M - Mp) +
      53322 * sin(2 * D + Mp) +
      45758 * sin(2 * D - M) -
      40923 * sin(M - Mp) -
      34720 * sin(D) -
      30383 * sin(M + Mp) +
      15327 * sin(2 * D - 2 * F) -
      12528 * sin(Mp + 2 * F) +
      10980 * sin(Mp - 2 * F) +
      10675 * sin(4 * D - Mp) +
      10034 * sin(3 * Mp) +
      8548 * sin(4 * D - 2 * Mp) -
      7888 * sin(2 * D + M - Mp) -
      6766 * sin(2 * D + M) -
      5163 * sin(D - Mp) +
      4987 * sin(D + M) +
      4036 * sin(2 * D - M + Mp) +
      3994 * sin(2 * D + 2 * Mp) +
      3861 * sin(4 * D) +
      3665 * sin(2 * D - 3 * Mp) -
      2689 * sin(M - 2 * Mp) -
      2602 * sin(2 * D - Mp + 2 * F) +
      2390 * sin(2 * D - M - 2 * Mp) -
      2348 * sin(D + Mp) +
      2236 * sin(2 * D - 2 * M) -
      2120 * sin(M + 2 * Mp) -
      2069 * sin(2 * M) +
      2048 * sin(2 * D - 2 * M - Mp) -
      1773 * sin(2 * D + Mp - 2 * F) -
      1595 * sin(2 * D + 2 * F) +
      1215 * sin(4 * D - M - Mp) -
      1110 * sin(2 * Mp + 2 * F) +
      892 * sin(3 * D - Mp) -
      810 * sin(2 * D + M + Mp) +
      759 * sin(4 * D - M - 2 * Mp) -
      713 * sin(2 * M - Mp) -
      700 * sin(2 * D + 2 * M - Mp) +
      691 * sin(2 * D + M - 2 * F) +
      596 * sin(2 * D - M - 2 * F) +
      549 * sin(4 * D + Mp) +
      537 * sin(4 * Mp) +
      520 * sin(4 * D - M) -
      487 * sin(D - M) -
      399 * sin(2 * D + M - 2 * Mp) -
      381 * sin(2 * Mp + 2 * F) +
      351 * sin(D + M + Mp) -
      340 * sin(3 * D - 2 * Mp) +
      330 * sin(4 * D - 3 * Mp) +
      327 * sin(2 * D - M + 2 * Mp) -
      323 * sin(2 * M + Mp) +
      299 * sin(D + M - Mp) +
      294 * sin(2 * D + 3 * Mp);

    const sumR =
      -20905355 * cos(Mp) -
      3699111 * cos(2 * D - Mp) -
      2955968 * cos(2 * D) -
      569925 * cos(2 * Mp) +
      48888 * cos(M) -
      3149 * cos(2 * F) +
      246158 * cos(2 * D - 2 * Mp) -
      152138 * cos(2 * D - M - Mp) -
      170733 * cos(2 * D + Mp) -
      204586 * cos(2 * D - M) -
      129620 * cos(M - Mp) +
      108743 * cos(D) +
      104755 * cos(M + Mp) +
      10321 * cos(2 * D - 2 * F) +
      79661 * cos(Mp - 2 * F) -
      34782 * cos(4 * D - Mp) -
      23210 * cos(3 * Mp) -
      21636 * cos(4 * D - 2 * Mp) +
      24208 * cos(2 * D + M - Mp) +
      30824 * cos(2 * D + M) -
      8379 * cos(D - Mp) -
      16675 * cos(D + M) -
      12831 * cos(2 * D - M + Mp) -
      10445 * cos(2 * D + 2 * Mp) -
      11650 * cos(4 * D) -
      14403 * cos(2 * D - 3 * Mp) -
      7003 * cos(M - 2 * Mp) +
      10056 * cos(2 * D - Mp + 2 * F) +
      6322 * cos(2 * D - M - 2 * Mp) -
      9884 * cos(D + Mp) +
      5751 * cos(2 * D - 2 * M) -
      4950 * cos(M + 2 * Mp) +
      4130 * cos(2 * M) -
      3958 * cos(2 * D - 2 * M - Mp) +
      3258 * cos(2 * D + Mp - 2 * F) +
      2616 * cos(2 * D + 2 * F) -
      1897 * cos(4 * D - M - Mp) +
      1497 * cos(2 * Mp + 2 * F) -
      1472 * cos(3 * D - Mp) -
      1322 * cos(2 * D + M + Mp) +
      1270 * cos(4 * D - M - 2 * Mp) +
      1117 * cos(2 * M - Mp) +
      1077 * cos(2 * D + 2 * M - Mp) +
      1054 * cos(2 * D + M - 2 * F) +
      926 * cos(2 * D - M - 2 * F) +
      895 * cos(4 * D + Mp) +
      833 * cos(4 * Mp) +
      799 * cos(4 * D - M) +
      760 * cos(D - M) +
      717 * cos(2 * D + M - 2 * Mp) +
      688 * cos(Mp + 2 * F) +
      654 * cos(2 * D - 2 * Mp + 2 * F) +
      608 * cos(D - M - Mp) +
      567 * cos(4 * D - 2 * M - Mp) +
      524 * cos(2 * D + 2 * Mp - 2 * F) +
      514 * cos(4 * D - Mp - 2 * F) +
      495 * cos(2 * D - 2 * F) +
      494 * cos(Mp - M - 2 * F) +
      466 * cos(2 * D - M - 2 * F);

    const longitude = norm360(Lp + (sumL + 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2)) / 1000000);
    const latitude = (185 * sin(A1) + 115 * sin(2 * Lp - F)) / 1000000;
    const distance = 385000.56 + sumR / 1000;

    return { longitude, latitude, distance };
  }

  /* ---------- Основные величины ---------- */
  function phaseAngle(date) {
    return norm360(moonPosition(date).longitude - sunLongitude(date));
  }

  function signedAngleDiff(target, value) {
    let d = norm360(value - target);
    if (d > 180) d -= 360;
    return d;
  }

  const PHASES = [
    { key: 'new', angle: 0, name: 'Новолуние', short: 'Новолуние', icon: '🌑' },
    { key: 'first-quarter', angle: 90, name: 'Первая четверть', short: 'I четверть', icon: '🌓' },
    { key: 'full', angle: 180, name: 'Полнолуние', short: 'Полнолуние', icon: '🌕' },
    { key: 'last-quarter', angle: 270, name: 'Последняя четверть', short: 'III четверть', icon: '🌗' }
  ];

  function phaseKeyFromAngle(angle) {
    const a = norm360(angle);
    if (a < 7.5 || a >= 352.5) return 'new';
    if (a < 82.5) return 'waxing-crescent';
    if (a < 97.5) return 'first-quarter';
    if (a < 172.5) return 'waxing-gibbous';
    if (a < 187.5) return 'full';
    if (a < 262.5) return 'waning-gibbous';
    if (a < 277.5) return 'last-quarter';
    return 'waning-crescent';
  }

  const PHASE_META = {
    'new': {
      name: 'Новолуние',
      short: 'Новолуние',
      element: 'Земля · покой',
      energy: 'Тихое начало',
      color: '#8b93c9'
    },
    'waxing-crescent': {
      name: 'Молодая Луна',
      short: 'Растущий серп',
      element: 'Вода · рост',
      energy: 'Мягкий старт',
      color: '#8cc8ff'
    },
    'first-quarter': {
      name: 'Первая четверть',
      short: 'I четверть',
      element: 'Воздух · действие',
      energy: 'Движение вперёд',
      color: '#a6b7ff'
    },
    'waxing-gibbous': {
      name: 'Растущая Луна',
      short: 'Растущая',
      element: 'Огонь · сила',
      energy: 'Набор высоты',
      color: '#c4b5ff'
    },
    'full': {
      name: 'Полнолуние',
      short: 'Полнолуние',
      element: 'Вода · пик',
      energy: 'Максимум энергии',
      color: '#ffd58a'
    },
    'waning-gibbous': {
      name: 'Убывающая Луна',
      short: 'Убывающая',
      element: 'Воздух · ясность',
      energy: 'Спокойная отдача',
      color: '#c8b6ff'
    },
    'last-quarter': {
      name: 'Последняя четверть',
      short: 'III четверть',
      element: 'Земля · итоги',
      energy: 'Завершение',
      color: '#9fb8ff'
    },
    'waning-crescent': {
      name: 'Старая Луна',
      short: 'Убывающий серп',
      element: 'Вода · тишина',
      energy: 'Восстановление',
      color: '#9aa5d6'
    }
  };

  function phaseName(angle) {
    return PHASE_META[phaseKeyFromAngle(angle)].name;
  }

  function illumination(angle) {
    return (1 - Math.cos(norm360(angle) * RAD)) / 2;
  }

  function zodiacSign(longitude) {
    const signs = [
      { name: 'Овен', symbol: '♈', element: 'Огонь', key: 'aries' },
      { name: 'Телец', symbol: '♉', element: 'Земля', key: 'taurus' },
      { name: 'Близнецы', symbol: '♊', element: 'Воздух', key: 'gemini' },
      { name: 'Рак', symbol: '♋', element: 'Вода', key: 'cancer' },
      { name: 'Лев', symbol: '♌', element: 'Огонь', key: 'leo' },
      { name: 'Дева', symbol: '♍', element: 'Земля', key: 'virgo' },
      { name: 'Весы', symbol: '♎', element: 'Воздух', key: 'libra' },
      { name: 'Скорпион', symbol: '♏', element: 'Вода', key: 'scorpio' },
      { name: 'Стрелец', symbol: '♐', element: 'Огонь', key: 'sagittarius' },
      { name: 'Козерог', symbol: '♑', element: 'Земля', key: 'capricorn' },
      { name: 'Водолей', symbol: '♒', element: 'Воздух', key: 'aquarius' },
      { name: 'Рыбы', symbol: '♓', element: 'Вода', key: 'pisces' }
    ];
    return signs[Math.floor(norm360(longitude) / 30)];
  }

  /* «Луна в Деве» — форма для подписи. */
  function zodiacIn(sign) {
    return ZODIAC_PREPOSITIONAL[sign.name] || sign.name;
  }

  /* Предложный падеж для формулировки «Луна в …». */
  const ZODIAC_PREPOSITIONAL = {
    'Овен': 'Овне',
    'Телец': 'Тельце',
    'Близнецы': 'Близнецах',
    'Рак': 'Раке',
    'Лев': 'Льве',
    'Дева': 'Деве',
    'Весы': 'Весах',
    'Скорпион': 'Скорпионе',
    'Стрелец': 'Стрельце',
    'Козерог': 'Козероге',
    'Водолей': 'Водолее',
    'Рыбы': 'Рыбах'
  };

  const TITHI_NAMES = [
    'Пратипада', 'Двития', 'Трития', 'Чатуртхи', 'Панчами',
    'Шаштхи', 'Саптами', 'Аштами', 'Навами', 'Дашами',
    'Экадаши', 'Двадаши', 'Трайодаши', 'Чатурдаши', 'Пурнима'
  ];
  const TITHI_NAMES_KRISHNA = [
    'Пратипада', 'Двития', 'Трития', 'Чатуртхи', 'Панчами',
    'Шаштхи', 'Саптами', 'Аштами', 'Навами', 'Дашами',
    'Экадаши', 'Двадаши', 'Трайодаши', 'Чатурдаши', 'Амавасья'
  ];

  function tithi(angle) {
    const index = Math.min(29, Math.floor(norm360(angle) / 12));
    const number = (index % 15) + 1;
    const paksha = index < 15 ? 'Шукла' : 'Кришна';
    const name = index < 15 ? TITHI_NAMES[index] : TITHI_NAMES_KRISHNA[index - 15];
    return {
      index: index + 1,
      number,
      paksha,
      name,
      full: index === 29 ? 'Амавасья' : index === 14 ? 'Пурнима' : paksha + ' ' + name
    };
  }

  /* ---------- Поиск фазовых событий ---------- */
  function refineCrossing(start, end, target) {
    let lo = start.getTime();
    let hi = end.getTime();
    for (let i = 0; i < 42; i++) {
      const mid = (lo + hi) / 2;
      const diff = signedAngleDiff(target, phaseAngle(new Date(mid)));
      if (diff < 0) lo = mid;
      else hi = mid;
    }
    return new Date((lo + hi) / 2);
  }

  function phaseEvents(start, end) {
    const events = [];
    const step = 3 * 3600000;
    let prevDate = new Date(start);
    let prev = phaseAngle(prevDate);
    let unwrapped = prev;
    let nextTarget = Math.ceil((prev + 0.0001) / 90) * 90;

    for (let t = start.getTime() + step; t <= end.getTime(); t += step) {
      const date = new Date(t);
      const raw = phaseAngle(date);
      let delta = raw - (unwrapped % 360);
      if (delta < -180) delta += 360;
      if (delta > 180) delta -= 360;
      const current = unwrapped + delta;

      while (nextTarget <= current) {
        if (nextTarget > unwrapped) {
          const exact = refineCrossing(prevDate, date, norm360(nextTarget));
          const base = ((nextTarget % 360) + 360) % 360;
          const meta = PHASES.find((p) => Math.abs(p.angle - base) < 0.01) || PHASES[0];
          events.push({
            date: exact,
            angle: base,
            key: meta.key,
            name: meta.name,
            target: nextTarget
          });
        }
        nextTarget += 90;
      }
      unwrapped = current;
      prevDate = date;
    }
    return events;
  }

  function previousNewMoon(date, events) {
    let candidate = null;
    for (const event of events) {
      if (event.key === 'new' && event.date.getTime() <= date.getTime()) candidate = event.date;
    }
    if (candidate) return candidate;
    // Резервный поиск, если массив не покрывает дату.
    const fallback = phaseEvents(new Date(date.getTime() - 33 * MS_DAY), date);
    for (const event of fallback) {
      if (event.key === 'new' && event.date.getTime() <= date.getTime()) candidate = event.date;
    }
    return candidate || new Date(date.getTime() - 14.765 * MS_DAY);
  }

  function dayInfo(date, events) {
    const angle = phaseAngle(date);
    const moon = moonPosition(date);
    const key = phaseKeyFromAngle(angle);
    const meta = PHASE_META[key];
    const newMoon = previousNewMoon(date, events || []);
    const age = Math.max(0, (date.getTime() - newMoon.getTime()) / MS_DAY);
    const t = tithi(angle);
    // В 30-частной долготной системе титхи и есть лунный день:
    // полнолуние — 15-й день, амавасья — 30-й.
    const lunarDay = t.index;
    const sign = zodiacSign(moon.longitude);

    return {
      date,
      angle,
      illumination: illumination(angle),
      phaseKey: key,
      phaseName: meta.name,
      phaseShort: meta.short,
      element: meta.element,
      energy: meta.energy,
      color: meta.color,
      age,
      lunarDay,
      tithi: t,
      zodiac: sign,
      distance: moon.distance,
      longitude: moon.longitude,
      newMoon
    };
  }

  /* Номер недели по ISO 8601: неделя начинается с понедельника,
     первая неделя года содержит 4 января. */
  function isoWeek(date) {
    const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const weekday = day.getUTCDay() || 7; // воскресенье = 7
    day.setUTCDate(day.getUTCDate() + 4 - weekday);
    const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
    return Math.ceil(((day - yearStart) / MS_DAY + 1) / 7);
  }

  /* Границы фазы для подсветки: новолуние, полнолуние и четверти. */
  const KEY_PHASES = ['new', 'first-quarter', 'full', 'last-quarter'];

  function monthData(year, month, referenceDate) {
    const first = new Date(year, month - 1, 1, 12, 0, 0, 0);
    const last = new Date(year, month, 0, 12, 0, 0, 0);
    const scanStart = new Date(first.getTime() - 40 * MS_DAY);
    const scanEnd = new Date(last.getTime() + 40 * MS_DAY);
    const events = phaseEvents(scanStart, scanEnd);
    const eventsInMonth = events.filter((e) => e.date >= new Date(year, month - 1, 1) && e.date < new Date(year, month, 1));

    const startOffset = (first.getDay() + 6) % 7; // Понедельник — первый день
    const gridStart = new Date(year, month - 1, 1 - startOffset, 12, 0, 0, 0);
    const daysInMonth = last.getDate();
    // Печатаем ровно столько недель, сколько нужно месяцу (4–6).
    const weekCount = Math.ceil((startOffset + daysInMonth) / 7);

    /* Дни, в которые попадает точный момент фазы. Полоса ±7,5° вокруг 0°/180°
       захватывает по два суток, поэтому подпись «Новолуние» ставим только
       на тот день, где событие действительно произошло. */
    const exactNewMoon = new Set();
    const exactFullMoon = new Set();
    events.forEach((event) => {
      if (event.key === 'new') exactNewMoon.add(dateStamp(event.date));
      if (event.key === 'full') exactFullMoon.add(dateStamp(event.date));
    });

    const days = [];
    const weeks = [];
    for (let w = 0; w < weekCount; w++) {
      const weekDays = [];
      for (let d = 0; d < 7; d++) {
        const offset = w * 7 + d;
        const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + offset, 12, 0, 0, 0);
        const info = dayInfo(date, events);
        info.inMonth = date.getMonth() === month - 1;
        info.isToday = referenceDate ? sameDay(date, referenceDate) : false;
        info.isKeyPhase = KEY_PHASES.indexOf(info.phaseKey) !== -1;
        info.isNewMoon = info.phaseKey === 'new';
        info.isFullMoon = info.phaseKey === 'full';
        // Точные дни новолуния и полнолуния — для подписи в таблице.
        const stamp = dateStamp(date);
        info.isNewMoonDay = exactNewMoon.has(stamp);
        info.isFullMoonDay = exactFullMoon.has(stamp);
        days.push(info);
        weekDays.push(info);
      }
      weeks.push({ index: w + 1, number: isoWeek(weekDays[0].date), days: weekDays });
    }

    return {
      year,
      month,
      first,
      last,
      days,
      weeks,
      weekCount,
      startOffset,
      daysInMonth,
      events,
      eventsInMonth,
      monthName: new Intl.DateTimeFormat('ru-RU', { month: 'long' }).format(first),
      monthNameCapitalized: capitalize(new Intl.DateTimeFormat('ru-RU', { month: 'long' }).format(first))
    };
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  /* Ключ «год-месяц-день» в местном времени. */
  function dateStamp(date) {
    return date.getFullYear() + '-' +
      String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0');
  }

  function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function formatTime(date) {
    return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(date);
  }

  function formatDate(date, options) {
    return new Intl.DateTimeFormat('ru-RU', options || { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  }

  function formatWeekday(date, short) {
    return new Intl.DateTimeFormat('ru-RU', { weekday: short ? 'short' : 'long' }).format(date);
  }

  /* ---------- SVG Луны ---------- */
  let moonUid = 0;

  function moonPath(angle, radius) {
    const q = angle <= 180 ? angle : 360 - angle;
    const rx = Math.abs(radius * Math.cos(q * RAD));
    const sweep = q <= 90 ? 0 : 1;
    const R = radius;
    let path = `M 0 ${-R} A ${R} ${R} 0 0 1 0 ${R} `;
    if (rx < 0.01) path += `L 0 ${-R} Z`;
    else path += `A ${rx.toFixed(2)} ${R} 0 0 ${sweep} 0 ${-R} Z`;
    return path;
  }

  function moonSVG(angle, size, options) {
    const opts = options || {};
    const radius = 48;
    const uid = 'moon-' + (++moonUid);
    const clipId = uid + '-clip';
    const gradId = uid + '-grad';
    const glowId = uid + '-glow';
    const mirror = angle > 180 ? ' transform="scale(-1 1)"' : '';
    const path = moonPath(angle, radius);
    const lit = Math.round(illumination(angle) * 100);
    const useGlow = opts.glow !== false;
    // Тёмная часть диска берётся из CSS-переменной: тогда она меняется
    // вместе с темой без перерисовки SVG.
    const craters = opts.craters === false ? '' : `
      <g clip-path="url(#${clipId})" opacity=".2" fill="#8d7d61">
        <circle cx="-16" cy="-12" r="7"/><circle cx="17" cy="9" r="9"/>
        <circle cx="-8" cy="25" r="4"/><circle cx="24" cy="-21" r="3.5"/>
        <circle cx="-28" cy="11" r="3"/><circle cx="6" cy="-30" r="2.5"/>
        <circle cx="3" cy="4" r="2.1"/><circle cx="29" cy="26" r="1.8"/>
      </g>
      <g clip-path="url(#${clipId})" opacity=".16" fill="none" stroke="#fff8e6" stroke-width="1">
        <circle cx="-16" cy="-12" r="7"/><circle cx="17" cy="9" r="9"/>
        <circle cx="-8" cy="25" r="4"/>
      </g>`;
    return `<svg class="moon-svg${opts.className ? ' ' + opts.className : ''}" viewBox="-60 -60 120 120" width="${size}" height="${size}" role="img" aria-label="Освещённость Луны ${lit}%">
      <defs>
        <radialGradient id="${gradId}" cx="38%" cy="32%" r="72%">
          <stop offset="0%" stop-color="#fffdf5"/>
          <stop offset="55%" stop-color="#f4e7c8"/>
          <stop offset="100%" stop-color="#c9b78f"/>
        </radialGradient>
        <clipPath id="${clipId}"><path d="${path}"${mirror}/></clipPath>
        ${useGlow ? `<filter id="${glowId}" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="4" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>` : ''}
      </defs>
      <circle cx="0" cy="0" r="${radius + 0.6}" fill="var(--moon-limb, #141731)" stroke="rgb(var(--tint, 255 255 255) / .10)"/>
      <g${mirror}>
        <path d="${path}" fill="url(#${gradId})"${useGlow ? ` filter="url(#${glowId})"` : ''}/>
        ${craters}
      </g>
    </svg>`;
  }

  function miniMoonSVG(angle, size) {
    return moonSVG(angle, size, { craters: false, glow: false, className: 'moon-svg--mini' });
  }

  /* ---------- Диск фазы для таблицы месяца ----------
   * Требования макета: чёрный контур, тёмно-серая неосвещённая часть
   * и жёлтая освещённая. Новолуние — полностью тёмный диск,
   * полнолуние — полностью жёлтый.
   * options.exactNew / options.exactFull позволяют показать полный диск
   * только в сутки точной фазы, а в соседние дни — реальную долю.
   */
  const PHASE_LIT = '#f5f200';   // RGB(245, 242, 0)
  const PHASE_DARK = '#5a5a5a';  // RGB(90, 90, 90)
  const PHASE_RING = '#000000';

  function phaseDiskSVG(angle, size, options) {
    const opts = options || {};
    const radius = 44;
    const uid = 'phase-' + (++moonUid);
    const clipId = uid + '-clip';
    const lit = illumination(angle);
    const a = norm360(angle);

    // Терминатор: та же геометрия, что и у основного диска.
    const q = a <= 180 ? a : 360 - a;
    const path = moonPath(a, radius);

    // Полностью освещённый или полностью тёмный диск — без терминатора.
    const isFull = opts.exactFull === true || (opts.exactFull === undefined && lit >= 0.999);
    const isNew = opts.exactNew === true || (opts.exactNew === undefined && lit <= 0.001);

    let body;
    if (isFull) {
      body = `<circle cx="0" cy="0" r="${radius}" fill="${PHASE_LIT}"/>`;
    } else if (isNew) {
      body = `<circle cx="0" cy="0" r="${radius}" fill="${PHASE_DARK}"/>`;
    } else {
      // Базовый тёмный диск, поверх — освещённая часть по контуру терминатора.
      // Для убывающей Луны (угол > 180°) контур зеркалим, как в moonSVG,
      // иначе освещённая сторона окажется не с той стороны.
      const flip = a > 180 ? ' transform="scale(-1 1)"' : '';
      body =
        `<circle cx="0" cy="0" r="${radius}" fill="${PHASE_DARK}"/>` +
        `<g${flip}><path d="${path}" fill="${PHASE_LIT}"/></g>`;
    }

    const label = isNew ? 'Новолуние'
      : isFull ? 'Полнолуние'
      : (lit > 0.5 ? 'Растущая Луна' : 'Убывающая Луна') + ', освещено ' + Math.round(lit * 100) + '%';

    return `<svg class="phase-disk${opts.className ? ' ' + opts.className : ''}" viewBox="-52 -52 104 104" width="${size}" height="${size}" role="img" aria-label="${label}">
      <defs><clipPath id="${clipId}"><circle cx="0" cy="0" r="${radius}"/></clipPath></defs>
      <g clip-path="url(#${clipId})">${body}</g>
      <circle cx="0" cy="0" r="${radius}" fill="none" stroke="${PHASE_RING}" stroke-width="3.5"/>
    </svg>`;
  }

  function zodiacForDate(date) {
    return zodiacSign(moonPosition(date).longitude);
  }

  global.MoonCalc = {
    SYNODIC_MONTH,
    sunLongitude,
    moonPosition,
    phaseAngle,
    phaseEvents,
    phaseKeyFromAngle,
    phaseName,
    illumination,
    zodiacSign,
    zodiacIn,
    zodiacForDate,
    tithi,
    dayInfo,
    monthData,
    moonPath,
    moonSVG,
    miniMoonSVG,
    phaseDiskSVG,
    PHASE_COLORS: { lit: PHASE_LIT, dark: PHASE_DARK, ring: PHASE_RING },
    formatTime,
    formatDate,
    formatWeekday,
    sameDay,
    capitalize,
    PHASES,
    PHASE_META
  };
})(window);
