/*!
 * Производственный календарь РФ: выходные, праздники и переносы.
 *
 * Источник — открытый API isdayoff.ru (CORS разрешён, ключ не нужен).
 * Он отдаёт строку по дням года: «0» — рабочий день, «1» — нерабочий.
 * Это именно производственный календарь, поэтому он учитывает и официальные
 * праздники, и переносы выходных (например, рабочая суббота).
 *
 * Если сеть недоступна, работает офлайн-правило: выходные по дню недели плюс
 * фиксированные государственные праздники. Переносы в этом режиме не видны —
 * об этом честно сообщает Holidays.source().
 */
(function (global) {
  'use strict';

  const API = 'https://isdayoff.ru/api/getdata';
  const CACHE_PREFIX = 'lunaria.holidays.';
  const CACHE_TTL = 30 * 24 * 60 * 60 * 1000; // производственный календарь стабилен
  const TIMEOUT = 9000;

  /* Фиксированные государственные праздники РФ: [месяц, день]. */
  const FIXED_HOLIDAYS = [
    [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [1, 8],
    [2, 23], [3, 8], [5, 1], [5, 9], [6, 12], [11, 4]
  ];

  /* Названия для подсказок. Переносы описываются обобщённо. */
  const NAMES = {
    '1-1': 'Новый год',
    '1-2': 'Новогодние каникулы',
    '1-3': 'Новогодние каникулы',
    '1-4': 'Новогодние каникулы',
    '1-5': 'Новогодние каникулы',
    '1-6': 'Новогодние каникулы',
    '1-7': 'Рождество Христово',
    '1-8': 'Новогодние каникулы',
    '2-23': 'День защитника Отечества',
    '3-8': 'Международный женский день',
    '5-1': 'Праздник Весны и Труда',
    '5-9': 'День Победы',
    '6-12': 'День России',
    '11-4': 'День народного единства'
  };

  const years = new Map();   // year -> { off: Set|null, source }
  const pending = new Map(); // year -> Promise

  function dateKey(date) {
    return date.getFullYear() + '-' +
      String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0');
  }

  function isWeekend(date) {
    const day = date.getDay();
    return day === 0 || day === 6;
  }

  function fixedHoliday(date) {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return FIXED_HOLIDAYS.some((pair) => pair[0] === month && pair[1] === day);
  }

  function daysInYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
  }

  function readCache(year) {
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + year);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.data !== 'string') return null;
      if (typeof parsed.at !== 'number' || Date.now() - parsed.at > CACHE_TTL) return null;
      if (parsed.data.length !== daysInYear(year)) return null;
      return parsed.data;
    } catch (error) {
      return null;
    }
  }

  function writeCache(year, data) {
    try {
      localStorage.setItem(CACHE_PREFIX + year, JSON.stringify({ at: Date.now(), data: data }));
    } catch (error) {
      /* приватный режим — просто не кэшируем */
    }
  }

  /* Разбирает строку API в набор нерабочих дат. */
  function parse(data, year) {
    const off = new Set();
    for (let i = 0; i < data.length; i++) {
      if (data[i] !== '1') continue;
      const date = new Date(year, 0, 1 + i, 12, 0, 0, 0);
      off.add(dateKey(date));
    }
    return off;
  }

  function fetchYear(year) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => controller && controller.abort(), TIMEOUT);
    return fetch(API + '?year=' + year + '&cc=ru', {
      cache: 'no-store',
      mode: 'cors',
      signal: controller ? controller.signal : undefined,
      headers: { Accept: 'text/plain' }
    })
      .then((response) => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.text();
      })
      .then((text) => {
        const data = String(text).trim();
        if (data.length !== daysInYear(year) || /[^01]/.test(data)) {
          throw new Error('Неожиданный формат производственного календаря');
        }
        return data;
      })
      .finally(() => clearTimeout(timer));
  }

  /* Загружает календарь на год. Промис не отклоняется: при сбое
     возвращается запись с source: 'fallback'. */
  function ensure(year) {
    if (years.has(year)) return Promise.resolve(years.get(year));
    if (pending.has(year)) return pending.get(year);

    const cached = readCache(year);
    if (cached) {
      const record = { off: parse(cached, year), source: 'cache' };
      years.set(year, record);
      return Promise.resolve(record);
    }

    const task = fetchYear(year)
      .then((data) => {
        writeCache(year, data);
        const record = { off: parse(data, year), source: 'live' };
        years.set(year, record);
        return record;
      })
      .catch(() => {
        const record = { off: null, source: 'fallback' };
        years.set(year, record);
        return record;
      })
      .finally(() => pending.delete(year));

    pending.set(year, task);
    return task;
  }

  /* Синхронная проверка: нерабочий ли день (праздник, выходной или перенос). */
  function isOff(date) {
    const record = years.get(date.getFullYear());
    if (record && record.off) return record.off.has(dateKey(date));
    return isWeekend(date) || fixedHoliday(date);
  }

  /* Праздник в смысле «государственный», без обычных выходных. */
  function isHoliday(date) {
    const record = years.get(date.getFullYear());
    if (record && record.off) {
      // Нерабочий будний день — это праздник или перенос.
      return record.off.has(dateKey(date)) && !isWeekend(date);
    }
    return fixedHoliday(date);
  }

  /* Короткое пояснение для подсказки. */
  function reason(date) {
    const named = NAMES[date.getMonth() + 1 + '-' + date.getDate()];
    if (isHoliday(date)) return named || 'Нерабочий день (перенос)';
    if (isWeekend(date)) return 'Выходной';
    return '';
  }

  function source(year) {
    const record = years.get(year);
    return record ? record.source : 'unknown';
  }

  function statusLabel() {
    const sources = new Set();
    years.forEach((record) => sources.add(record.source));
    if (sources.has('live')) return 'производственный календарь isdayoff.ru';
    if (sources.has('cache')) return 'производственный календарь (кэш)';
    return 'выходные и фиксированные праздники';
  }

  global.Holidays = {
    ensure,
    isOff,
    isHoliday,
    reason,
    source,
    statusLabel,
    dateKey,
    FIXED_HOLIDAYS
  };
})(window);
