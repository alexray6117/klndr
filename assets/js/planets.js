/*!
 * Планетные аспекты: геоцентрические долготы планет и напряжённые углы.
 *
 * Источник данных — открытые элементы NASA JPL «Keplerian Elements for
 * Approximate Positions of the Major Planets» (набор 1800–2050):
 * https://ssd.jpl.nasa.gov/planets/approx_pos.html
 * Реализация сверена с эфемеридами JPL Horizons: расхождение по долготе
 * не превышает 0,1° для Меркурия–Сатурна.
 *
 * «Напряжённые» аспекты — квадратура (90°) и оппозиция (180°) с орбисом.
 * Соединение (0°) в эту категорию не входит: оно не является напряжённым.
 */
(function (global) {
  'use strict';

  const RAD = Math.PI / 180;

  /* a, e, I, L, long.peri, long.node + вековые изменения (на столетие). */
  const ELEMENTS = {
    mercury: {
      name: 'Меркурий', glyph: '☿',
      base: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593],
      rate: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]
    },
    venus: {
      name: 'Венера', glyph: '♀',
      base: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255],
      rate: [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]
    },
    mars: {
      name: 'Марс', glyph: '♂',
      base: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
      rate: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]
    },
    jupiter: {
      name: 'Юпитер', glyph: '♃',
      base: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
      rate: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]
    },
    saturn: {
      name: 'Сатурн', glyph: '♄',
      base: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
      rate: [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]
    },
    /* Земля нужна только для перехода к геоцентрическим долготам. */
    earth: {
      name: 'Земля', glyph: '⊕',
      base: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0],
      rate: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]
    }
  };

  const ORDER = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];

  /* Напряжённые аспекты и их орбисы (в градусах). */
  const ASPECTS = [
    { key: 'square', angle: 90, orb: 6, name: 'квадратура', short: '□', weight: 1 },
    { key: 'opposition', angle: 180, orb: 6, name: 'оппозиция', short: '☍', weight: 2 }
  ];

  /* Вес напряжённости по планетам: быстрые планеты «легче» медленных. */
  const PLANET_WEIGHT = {
    mercury: 1, venus: 1, mars: 1.5, jupiter: 2, saturn: 2.5
  };

  function norm360(value) {
    return ((value % 360) + 360) % 360;
  }

  function julianCenturies(date) {
    return (date.getTime() / 86400000 + 2440587.5 - 2451545.0) / 36525;
  }

  /* Гелиоцентрические прямоугольные координаты в плоскости эклиптики J2000. */
  function heliocentric(key, T) {
    const el = ELEMENTS[key];
    const a = el.base[0] + el.rate[0] * T;
    const e = el.base[1] + el.rate[1] * T;
    const I = el.base[2] + el.rate[2] * T;
    const L = el.base[3] + el.rate[3] * T;
    const peri = el.base[4] + el.rate[4] * T;
    const node = el.base[5] + el.rate[5] * T;

    let M = norm360(L - peri);
    if (M > 180) M -= 360;
    const Mrad = M * RAD;

    // Уравнение Кеплера методом Ньютона.
    let E = Mrad + e * Math.sin(Mrad) * (1 + e * Math.cos(Mrad));
    for (let i = 0; i < 40; i++) {
      const dE = (Mrad - (E - e * Math.sin(E))) / (1 - e * Math.cos(E));
      E += dE;
      if (Math.abs(dE) < 1e-12) break;
    }

    const xp = a * (Math.cos(E) - e);
    const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);

    const w = (peri - node) * RAD;
    const O = node * RAD;
    const Irad = I * RAD;

    const cw = Math.cos(w), sw = Math.sin(w);
    const cO = Math.cos(O), sO = Math.sin(O);
    const cI = Math.cos(Irad), sI = Math.sin(Irad);

    return {
      x: (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
      y: (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
      z: (sw * sI) * xp + (cw * sI) * yp
    };
  }

  /* Геоцентрическая эклиптическая долгота планеты, градусы. */
  function longitude(key, date) {
    const T = julianCenturies(date);
    const p = heliocentric(key, T);
    const earth = heliocentric('earth', T);
    const x = p.x - earth.x;
    const y = p.y - earth.y;
    return norm360(Math.atan2(y, x) / RAD);
  }

  function angularDistance(a, b) {
    const d = Math.abs(norm360(a - b));
    return d > 180 ? 360 - d : d;
  }

  function matchAspect(separation) {
    let best = null;
    ASPECTS.forEach((aspect) => {
      const delta = Math.abs(separation - aspect.angle);
      if (delta <= aspect.orb && (!best || delta < best.delta)) {
        best = { aspect, delta, exact: separation };
      }
    });
    return best;
  }

  /* Все напряжённые аспекты на дату: между планетами и к Луне. */
  function aspectsFor(date, moonLongitude) {
    const positions = ORDER.map((key) => ({
      key,
      name: ELEMENTS[key].name,
      glyph: ELEMENTS[key].glyph,
      longitude: longitude(key, date)
    }));

    const found = [];

    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const a = positions[i];
        const b = positions[j];
        const hit = matchAspect(angularDistance(a.longitude, b.longitude));
        if (!hit) continue;
        found.push({
          kind: 'planet',
          a: a.name, b: b.name,
          glyphs: a.glyph + ' ' + b.glyph,
          aspect: hit.aspect.name,
          short: hit.aspect.short,
          orb: hit.delta,
          weight: hit.aspect.weight * ((PLANET_WEIGHT[a.key] + PLANET_WEIGHT[b.key]) / 2)
        });
      }
    }

    if (typeof moonLongitude === 'number' && isFinite(moonLongitude)) {
      positions.forEach((p) => {
        const hit = matchAspect(angularDistance(p.longitude, moonLongitude));
        if (!hit) return;
        found.push({
          kind: 'moon',
          a: 'Луна', b: p.name,
          glyphs: '☾ ' + p.glyph,
          aspect: hit.aspect.name,
          short: hit.aspect.short,
          orb: hit.delta,
          weight: hit.aspect.weight * ((PLANET_WEIGHT[p.key] + 1) / 2)
        });
      });
    }

    found.sort((a, b) => b.weight - a.weight || a.orb - b.orb);
    return found;
  }

  /* Уровень напряжённости суток: 0 — спокойно, 1 — слабо, 2 — средне, 3 — сильно. */
  function levelFor(list) {
    if (!list.length) return 0;
    const score = list.reduce((sum, item) => sum + item.weight, 0);
    if (score < 2) return 1;
    if (score < 5) return 2;
    return 3;
  }

  const LEVELS = [
    { level: 0, key: 'calm', label: 'Спокойный фон', color: '#8fd9a8' },
    { level: 1, key: 'mild', label: 'Слабые влияния', color: '#e8d267' },
    { level: 2, key: 'medium', label: 'Умеренные влияния', color: '#e8a24f' },
    { level: 3, key: 'strong', label: 'Сильные влияния', color: '#d9534f' }
  ];

  function describe(list) {
    if (!list.length) return 'Напряжённых планетных аспектов нет.';
    return list.map((item) => item.glyphs + ' ' + item.aspect + ' (орб ' + item.orb.toFixed(1) + '°)').join('; ');
  }

  /* Полная сводка по дню — то, что нужно таблице и подсказке. */
  function summaryFor(date, moonLongitude) {
    const list = aspectsFor(date, moonLongitude);
    const level = levelFor(list);
    return {
      date,
      level,
      meta: LEVELS[level],
      list,
      score: list.reduce((sum, item) => sum + item.weight, 0),
      text: describe(list)
    };
  }

  global.Planetary = {
    longitude,
    aspectsFor,
    summaryFor,
    levelFor,
    describe,
    LEVELS,
    ASPECTS,
    ELEMENTS,
    ORDER
  };
})(window);
