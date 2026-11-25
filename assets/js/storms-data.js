/*!
 * Геомагнитная обстановка — загрузка и нормализация открытых данных.
 * Основной источник: NOAA SWPC (3-часовой планетарный Kp-индекс).
 * Резервный источник: GFZ Helmholtz Centre for Geosciences (nowcast Kp).
 * При отсутствии сети интерфейс показывает честно помеченный демо-прогноз.
 */
(function (global) {
  'use strict';

  const MS_HOUR = 3600000;
  const MS_DAY = 86400000;
  const NOAA_OBS = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json';
  const NOAA_FC = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json';
  const CACHE_KEY = 'lunaria.storm.cache.v2';

  const CLASSES = {
    calm: {
      key: 'calm', label: 'Спокойная', short: 'Kp < 3', level: 0,
      color: '#75d9ff', glow: 'rgba(117,217,255,.28)',
      health: 'Геомагнитный фон стабилен. Можно жить в обычном ритме и планировать важные дела.'
    },
    unsettled: {
      key: 'unsettled', label: 'Возмущённая', short: 'Kp 3–4', level: 0.5,
      color: '#9fadff', glow: 'rgba(159,173,255,.3)',
      health: 'Лёгкая геомагнитная рябь. Метеочувствительные люди могут почувствовать усталость или тяжесть в голове.'
    },
    g1: {
      key: 'g1', label: 'Слабая буря', short: 'G1 · Kp 5', level: 1,
      color: '#ffcf73', glow: 'rgba(255,207,115,.34)',
      health: 'Возможны головная боль, сонливость и перепады настроения. Снизьте интенсивность нагрузок и пейте больше воды.'
    },
    g2: {
      key: 'g2', label: 'Умеренная буря', short: 'G2 · Kp 6', level: 2,
      color: '#ffa06a', glow: 'rgba(255,160,106,.36)',
      health: 'Заметный дискомфорт у метеозависимых, возможны нарушения сна и скачки давления. Планируйте день мягче.'
    },
    g3: {
      key: 'g3', label: 'Сильная буря', short: 'G3 · Kp 7', level: 3,
      color: '#ff7688', glow: 'rgba(255,118,136,.38)',
      health: 'Выраженная реакция организма: мигрень, тревожность, обострение хронических состояний. Избегайте перегрузок.'
    },
    g4: {
      key: 'g4', label: 'Очень сильная буря', short: 'G4 · Kp 8', level: 4,
      color: '#dc74ff', glow: 'rgba(220,116,255,.4)',
      health: 'Сильное влияние на самочувствие и связь. По возможности сократите дела, больше отдыхайте и держите лекарства под рукой.'
    },
    g5: {
      key: 'g5', label: 'Экстремальная буря', short: 'G5 · Kp 9', level: 5,
      color: '#ff5d72', glow: 'rgba(255,93,114,.44)',
      health: 'Экстремальное событие. Возможны выраженное недомогание и сбои техники. Оставайтесь в спокойном режиме и следите за самочувствием.'
    }
  };

  const SCALE = [
    {
      level: 0, key: 'calm', name: 'Спокойно', range: 'Kp 0–2', classLabel: 'Фон',
      color: '#75d9ff', tech: 'Стабильная работа связи и навигации.'
    },
    {
      level: 0.5, key: 'unsettled', name: 'Возмущённо', range: 'Kp 3–4', classLabel: '—',
      color: '#9fadff', tech: 'Полярные сияния у высоких широт, связь без сбоев.'
    },
    {
      level: 1, key: 'g1', name: 'Слабая', range: 'Kp 5', classLabel: 'G1',
      color: '#ffcf73', tech: 'Возможны слабые колебания напряжения и помехи GPS.'
    },
    {
      level: 2, key: 'g2', name: 'Умеренная', range: 'Kp 6', classLabel: 'G2',
      color: '#ffa06a', tech: 'Высокоширотная КВ-связь может прерываться, дрейф спутников.'
    },
    {
      level: 3, key: 'g3', name: 'Сильная', range: 'Kp 7', classLabel: 'G3',
      color: '#ff7688', tech: 'Перебои КВ-связи и навигации, ложные срабатывания защиты сетей.'
    },
    {
      level: 4, key: 'g4', name: 'Очень сильная', range: 'Kp 8', classLabel: 'G4',
      color: '#dc74ff', tech: 'Массовые сбои КВ-связи, проблемы с интернетом и энергосетями.'
    },
    {
      level: 5, key: 'g5', name: 'Экстремальная', range: 'Kp 9', classLabel: 'G5',
      color: '#ff5d72', tech: 'Отказ связи, повреждение трансформаторов, сбои спутников.'
    }
  ];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function classFor(kp) {
    if (kp >= 9) return CLASSES.g5;
    if (kp >= 8) return CLASSES.g4;
    if (kp >= 7) return CLASSES.g3;
    if (kp >= 6) return CLASSES.g2;
    if (kp >= 5) return CLASSES.g1;
    if (kp >= 3) return CLASSES.unsettled;
    return CLASSES.calm;
  }

  function scaleFor(kp) {
    return SCALE.reduce((best, item) => (kp >= item.level ? item : best), SCALE[0]);
  }

  function kpColor(kp) {
    return classFor(kp).color;
  }

  function fetchJSON(url, timeout) {
    const ms = timeout || 9000;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => controller && controller.abort(), ms);
    const request = fetch(url, {
      cache: 'no-store',
      mode: 'cors',
      signal: controller ? controller.signal : undefined,
      headers: { Accept: 'application/json' }
    }).then((response) => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    });
    return request.finally(() => clearTimeout(timer));
  }

  function normalizeHeader(value) {
    return String(value).trim().toLowerCase().replace(/[\s-]+/g, '_');
  }

  function tableToObjects(data) {
    if (!Array.isArray(data) || data.length === 0) return [];
    if (Array.isArray(data[0])) {
      const headers = data[0].map(normalizeHeader);
      return data.slice(1).map((row) => {
        const item = {};
        headers.forEach((header, index) => { item[header] = row[index]; });
        return item;
      });
    }
    return data.map((row) => {
      const item = {};
      Object.keys(row || {}).forEach((key) => { item[normalizeHeader(key)] = row[key]; });
      return item;
    });
  }

  function pick(row, keys) {
    for (const key of keys) {
      if (row[key] !== undefined && row[key] !== null && row[key] !== '') return row[key];
    }
    return undefined;
  }

  function parseTime(value) {
    if (!value) return null;
    if (value instanceof Date) return new Date(value.getTime());
    let text = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(text)) text = text.replace(' ', 'T') + 'Z';
    else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(text)) text += 'Z';
    const date = new Date(text);
    return isNaN(date.getTime()) ? null : date;
  }

  function parseKp(value) {
    const number = parseFloat(String(value).replace(',', '.'));
    if (!isFinite(number)) return null;
    return clamp(Math.round(number * 10) / 10, 0, 9);
  }

  function parseNoaaObserved(data) {
    return tableToObjects(data)
      .map((row) => {
        const time = parseTime(pick(row, ['time_tag', 'time', 'datetime']));
        const kp = parseKp(pick(row, ['kp', 'k_index', 'index']));
        return time && kp !== null ? { time, kp, type: 'observed', source: 'NOAA' } : null;
      })
      .filter(Boolean);
  }

  function parseNoaaForecast(data) {
    return tableToObjects(data)
      .map((row) => {
        const time = parseTime(pick(row, ['time_tag', 'time', 'datetime']));
        const kp = parseKp(pick(row, ['kp', 'k_index', 'index']));
        const status = String(pick(row, ['observed', 'status', 'type']) || '').toLowerCase();
        if (!time || kp === null) return null;
        const type = /predict|forecast|estimated/.test(status) ? 'forecast' : 'observed';
        return { time, kp, type, source: 'NOAA' };
      })
      .filter(Boolean);
  }

  async function fetchGfzNowcast(now) {
    const start = new Date(now.getTime() - 2 * MS_DAY).toISOString().replace(/\.\d{3}Z$/, 'Z');
    const end = new Date(now.getTime() + MS_HOUR).toISOString().replace(/\.\d{3}Z$/, 'Z');
    const url = 'https://kp.gfz.de/app/json/?start=' + encodeURIComponent(start) + '&end=' + encodeURIComponent(end) + '&index=Kp&status=def';
    const data = await fetchJSON(url, 7000);
    const points = [];
    if (data && Array.isArray(data.datetime)) {
      const values = data.Kp || data.kp || [];
      data.datetime.forEach((value, index) => {
        const time = parseTime(value);
        const kp = parseKp(values[index]);
        if (time && kp !== null) points.push({ time, kp, type: 'observed', source: 'GFZ' });
      });
    } else {
      const rows = tableToObjects(data);
      rows.forEach((row) => {
        const time = parseTime(pick(row, ['datetime', 'time_tag', 'time']));
        const kp = parseKp(pick(row, ['kp', 'k_index', 'index']));
        if (time && kp !== null) points.push({ time, kp, type: 'observed', source: 'GFZ' });
      });
    }
    return points;
  }

  function dedupe(points) {
    const map = new Map();
    points.forEach((point) => {
      const key = point.time.toISOString();
      const existing = map.get(key);
      if (!existing || existing.type === 'forecast') map.set(key, point);
    });
    return Array.from(map.values()).sort((a, b) => a.time - b.time);
  }

  function groupStorms(points, now) {
    const relevant = points
      .filter((point) => point.kp >= 5 && point.time.getTime() >= now.getTime() - 3 * MS_HOUR)
      .sort((a, b) => a.time - b.time);
    const groups = [];
    let current = null;

    relevant.forEach((point) => {
      if (!current || point.time.getTime() - current.lastTime > 4 * MS_HOUR) {
        current = { points: [point], firstTime: point.time.getTime(), lastTime: point.time.getTime() };
        groups.push(current);
      } else {
        current.points.push(point);
        current.lastTime = point.time.getTime();
      }
    });

    return groups.map((group) => {
      const max = group.points.reduce((best, point) => (point.kp > best.kp ? point : best), group.points[0]);
      const start = group.points[0].time;
      const end = new Date(group.lastTime + 3 * MS_HOUR);
      const cls = classFor(max.kp);
      return {
        start,
        end,
        maxKp: max.kp,
        maxTime: max.time,
        classInfo: cls,
        duration: Math.max(3, Math.round((end - start) / MS_HOUR)),
        isNow: start.getTime() <= now.getTime() && end.getTime() > now.getTime(),
        isForecast: group.points.some((point) => point.type === 'forecast')
      };
    });
  }

  function buildDaily(points, now, days) {
    const result = [];
    const count = days || 3;
    for (let dayIndex = 0; dayIndex < count; dayIndex++) {
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayIndex);
      const cells = [];
      for (let bin = 0; bin < 8; bin++) {
        const targetStart = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), bin * 3);
        const targetEnd = new Date(targetStart.getTime() + 3 * MS_HOUR);
        const candidates = points.filter((point) => point.time >= targetStart && point.time < targetEnd);
        let point = null;
        if (candidates.length) {
          point = candidates.reduce((best, item) => {
            const bestDistance = Math.abs(best.time - (targetStart.getTime() + 1.5 * MS_HOUR));
            const itemDistance = Math.abs(item.time - (targetStart.getTime() + 1.5 * MS_HOUR));
            return itemDistance < bestDistance ? item : best;
          }, candidates[0]);
        }
        cells.push({
          bin,
          label: String(bin * 3).padStart(2, '0') + '–' + String(bin * 3 + 3).padStart(2, '0'),
          kp: point ? point.kp : null,
          time: point ? point.time : null,
          type: point ? point.type : null
        });
      }
      const filled = cells.filter((cell) => cell.kp !== null);
      const peak = filled.reduce((best, cell) => (cell.kp > best.kp ? cell : best), filled[0] || null);
      result.push({
        date: dayStart,
        label: new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' }).format(dayStart),
        longLabel: new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(dayStart),
        cells,
        peak
      });
    }
    return result;
  }

  function buildModel(raw) {
    const now = raw.now || new Date();
    const observed = dedupe((raw.observed || []).filter((point) => point.type !== 'forecast'));
    const forecast = dedupe((raw.forecast || []).filter((point) => point.type === 'forecast'));
    const all = dedupe([...observed, ...forecast]);

    let current = null;
    for (const point of observed) {
      if (point.time.getTime() <= now.getTime() + 1.5 * MS_HOUR) current = point;
    }
    if (!current && observed.length) current = observed[observed.length - 1];
    if (!current && forecast.length) current = forecast[0];

    const future = forecast.filter((point) => point.time.getTime() >= now.getTime() - 1.5 * MS_HOUR);
    const next24 = future.filter((point) => point.time.getTime() <= now.getTime() + MS_DAY);
    const next24Peak = next24.reduce((best, point) => (!best || point.kp > best.kp ? point : best), null);
    const forecastPeak = future.reduce((best, point) => (!best || point.kp > best.kp ? point : best), null);
    const upcoming = groupStorms(all, now);
    const nearest = upcoming.find((storm) => storm.end.getTime() > now.getTime()) || null;
    const currentClass = classFor(current ? current.kp : 0);

    let sourceLabel = 'NOAA SWPC';
    if (raw.source === 'fallback') sourceLabel = 'Демо-данные';
    else if (raw.source === 'cache') sourceLabel = 'Кэш NOAA';
    else if (raw.source === 'gfz') sourceLabel = 'GFZ Potsdam';
    else if (observed.some((point) => point.source === 'GFZ')) sourceLabel = 'NOAA + GFZ';

    return {
      live: raw.source !== 'fallback',
      source: raw.source || 'fallback',
      sourceLabel,
      sourceNote: raw.note || '',
      fetchedAt: raw.fetchedAt || now,
      now,
      observed,
      forecast,
      all,
      current,
      currentClass,
      currentScale: current ? scaleFor(current.kp) : SCALE[0],
      next24Peak,
      forecastPeak,
      upcoming,
      nearest,
      daily: buildDaily(all, now, 3),
      error: raw.error || null
    };
  }

  function fallbackModel(now, error) {
    const ref = now || new Date();
    const anchor = new Date(Math.floor(ref.getTime() / (3 * MS_HOUR)) * 3 * MS_HOUR);
    const observed = [];
    const forecast = [];
    const seed = (ref.getFullYear() * 372 + ref.getMonth() * 31 + ref.getDate()) % 17 / 17;

    for (let index = -56; index <= 24; index++) {
      const offset = index * 3;
      const wave =
        2.1 +
        0.95 * Math.sin(index * 0.43 + seed * 4) +
        0.55 * Math.sin(index * 0.17 + 1.2) +
        4.5 * Math.exp(-Math.pow((offset + 21) / 6, 2)) +
        2.9 * Math.exp(-Math.pow((offset - 21) / 5, 2)) +
        3.7 * Math.exp(-Math.pow((offset - 45) / 4.5, 2)) +
        2.2 * Math.exp(-Math.pow((offset - 66) / 5, 2));
      const kp = Math.round(clamp(wave + (index % 3 === 0 ? 0.2 : 0), 0.3, 8.4) * 10) / 10;
      const point = {
        time: new Date(anchor.getTime() + offset * MS_HOUR),
        kp,
        type: offset < 0 ? 'observed' : 'forecast',
        source: 'DEMO'
      };
      if (offset < 0) observed.push(point);
      else forecast.push(point);
    }

    return buildModel({
      now: ref,
      observed,
      forecast,
      source: 'fallback',
      note: 'Демонстрационный прогноз: нет соединения с NOAA SWPC.',
      fetchedAt: ref,
      error: error || null
    });
  }

  function serialize(model) {
    return {
      fetchedAt: model.fetchedAt.toISOString(),
      source: model.source,
      observed: model.observed.map((point) => ({ time: point.time.toISOString(), kp: point.kp, type: point.type, source: point.source })),
      forecast: model.forecast.map((point) => ({ time: point.time.toISOString(), kp: point.kp, type: point.type, source: point.source }))
    };
  }

  function deserialize(data) {
    if (!data || !data.fetchedAt) return null;
    const hydrate = (points) => (points || []).map((point) => ({
      time: new Date(point.time),
      kp: point.kp,
      type: point.type,
      source: point.source
    })).filter((point) => !isNaN(point.time.getTime()) && isFinite(point.kp));
    return buildModel({
      now: new Date(),
      observed: hydrate(data.observed),
      forecast: hydrate(data.forecast),
      source: data.source === 'live' ? 'cache' : 'cache',
      fetchedAt: new Date(data.fetchedAt)
    });
  }

  function readCache() {
    try {
      const text = localStorage.getItem(CACHE_KEY);
      if (!text) return null;
      const parsed = JSON.parse(text);
      const model = deserialize(parsed);
      if (!model || Date.now() - new Date(parsed.fetchedAt).getTime() > 6 * MS_HOUR) return null;
      return model;
    } catch (error) {
      return null;
    }
  }

  function writeCache(model) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(serialize(model)));
    } catch (error) {
      /* приватный режим — просто не кэшируем */
    }
  }

  let inFlight = null;
  let retryTimer = null;
  let lastModel = null;
  let lastFetch = 0;

  function scheduleRetry() {
    if (retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      load({ force: true })
        .then((model) => {
          if (model.source !== 'fallback') {
            window.dispatchEvent(new CustomEvent('stormdata:refresh', { detail: model }));
          }
        })
        .catch(() => {});
    }, 30000);
  }

  async function load(options) {
    const opts = options || {};
    if (!opts.force && lastModel && Date.now() - lastFetch < 60000) return lastModel;
    if (inFlight && !opts.force) return inFlight;

    inFlight = (async () => {
      const now = new Date();
      const results = await Promise.allSettled([
        fetchJSON(NOAA_OBS, 9000),
        fetchJSON(NOAA_FC, 9000)
      ]);

      let observed = [];
      let forecast = [];
      let source = 'live';
      let error = null;

      if (results[0].status === 'fulfilled') observed = parseNoaaObserved(results[0].value);
      else error = results[0].reason;

      if (results[1].status === 'fulfilled') forecast = parseNoaaForecast(results[1].value);
      else if (!error) error = results[1].reason;

      if (!observed.length) {
        try {
          const gfz = await fetchGfzNowcast(now);
          if (gfz.length) {
            observed = gfz;
            source = 'gfz';
          }
        } catch (gfzError) {
          /* NOAA forecast может остаться доступным */
        }
      }

      if (!observed.length && !forecast.length) throw error || new Error('Нет данных NOAA');

      const model = buildModel({
        now,
        observed,
        forecast,
        source,
        fetchedAt: now,
        error: error ? String(error.message || error) : null
      });
      lastModel = model;
      lastFetch = Date.now();
      writeCache(model);
      return model;
    })()
      .catch((error) => {
        const cached = readCache();
        if (cached) {
          cached.source = 'cache';
          cached.sourceLabel = 'Кэш NOAA';
          cached.sourceNote = 'Источник временно недоступен, показаны последние сохранённые данные.';
          cached.error = String(error.message || error);
          return cached;
        }
        const fallback = fallbackModel(new Date(), String(error.message || error));
        scheduleRetry();
        return fallback;
      })
      .finally(() => {
        inFlight = null;
      });

    return inFlight;
  }

  function quick() {
    if (lastModel) return lastModel;
    return readCache() || fallbackModel(new Date());
  }

  function formatPointTime(date) {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
    }).format(date);
  }

  function formatRange(storm) {
    const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(storm.start);
    const start = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(storm.start);
    const end = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(storm.end);
    return date + ', ' + start + '–' + end;
  }

  function timeAgo(date) {
    const diff = Date.now() - date.getTime();
    if (diff < 90000) return 'только что';
    const minutes = Math.round(diff / 60000);
    if (minutes < 60) return minutes + ' мин назад';
    const hours = Math.round(minutes / 60);
    if (hours < 24) return hours + ' ч назад';
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date);
  }

  global.StormData = {
    CLASSES,
    SCALE,
    load,
    quick,
    classFor,
    scaleFor,
    kpColor,
    fallbackModel,
    buildModel,
    formatPointTime,
    formatRange,
    timeAgo,
    parseNoaaObserved,
    parseNoaaForecast
  };
})(window);
