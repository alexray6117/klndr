/*!
 * Визуализация геомагнитной обстановки: график Kp, шкала, тепловая карта,
 * карточки предстоящих бурь. Без внешних библиотек.
 */
(function (global) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const MS_HOUR = 3600000;
  const MS_DAY = 86400000;

  function svgEl(tag, attrs) {
    const el = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach((key) => el.setAttribute(key, attrs[key]));
    return el;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function themeToken(name, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name);
    return value && value.trim() ? value.trim() : fallback;
  }

  function chartTheme() {
    return {
      line1: themeToken('--chart-line-1', '#75d9ff'),
      line2: themeToken('--chart-line-2', '#b49bff'),
      line3: themeToken('--chart-line-3', '#ff9b84'),
      area: themeToken('--chart-area', '#8da2ff'),
      axis: themeToken('--chart-axis', 'rgba(210,218,255,.5)'),
      axisX: themeToken('--chart-axis-x', 'rgba(205,214,250,.5)'),
      axisStorm: themeToken('--chart-axis-storm', 'rgba(255,220,180,.75)'),
      threshold: themeToken('--chart-threshold', 'rgba(255,207,115,.45)'),
      grid: themeToken('--chart-grid', 'rgba(255,255,255,.08)'),
      gridStrong: themeToken('--chart-grid-strong', 'rgba(255,255,255,.045)'),
      now: themeToken('--chart-now', 'rgba(255,255,255,.45)'),
      nowSoft: themeToken('--chart-now-soft', 'rgba(255,255,255,.35)'),
      nowLabel: themeToken('--chart-now-label', 'rgba(255,255,255,.7)'),
      dotCore: themeToken('--chart-dot-core', '#0b0e20'),
      sparkLine: themeToken('--spark-line', '#9fb1ff'),
      sparkForecast: themeToken('--spark-forecast', '#ffb37c')
    };
  }

  function classColor(kp) {
    return global.StormData.classFor(kp).color;
  }

  function hexToRgba(hex, alpha) {
    const value = hex.replace('#', '');
    const bigint = parseInt(value, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function formatTick(date, withTime) {
    if (withTime) {
      return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
    }
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date);
  }

  function formatTooltipTime(date) {
    return new Intl.DateTimeFormat('ru-RU', {
      weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
    }).format(date);
  }

  /* ---------- График Kp ---------- */
  function chartPoints(model, mode) {
    const now = model.now;
    let min, max;
    if (mode === '7d') {
      min = now.getTime() - 4 * MS_DAY;
      max = now.getTime() + 3 * MS_DAY;
    } else {
      min = now.getTime() - 24 * MS_HOUR;
      max = now.getTime() + 72 * MS_HOUR;
    }
    const points = model.all.filter((point) => point.time.getTime() >= min && point.time.getTime() <= max);
    if (!points.length) return { points: [], min, max };
    min = Math.min(min, points[0].time.getTime());
    max = Math.max(max, points[points.length - 1].time.getTime());
    return { points, min, max };
  }

  function renderKpChart(container, model, options) {
    if (!container || !model) return;
    const opts = options || {};
    const mode = opts.mode || '72h';
    const data = chartPoints(model, mode);

    if (!container._chartResizeBound) {
      container._chartResizeBound = true;
      let timer = null;
      const handler = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (container._chartModel) renderKpChart(container, container._chartModel, container._chartOptions);
        }, 180);
      };
      window.addEventListener('resize', handler);
      window.addEventListener('themechange', handler);
    }
    container._chartModel = model;
    container._chartOptions = opts;

    if (!data.points.length) {
      container.innerHTML = '<div class="empty-state">Нет данных для построения графика.</div>';
      return;
    }

    const compact = !!opts.compact;
    const width = Math.max(280, Math.round(container.clientWidth || (compact ? 360 : 860)));
    const height = compact ? 120 : (opts.height || 310);
    const margin = compact
      ? { top: 14, right: 8, bottom: 18, left: 26 }
      : { top: 26, right: 18, bottom: 34, left: 40 };
    const plotW = width - margin.left - margin.right;
    const plotH = height - margin.top - margin.bottom;
    const now = model.now.getTime();
    const xScale = (time) => margin.left + ((time - data.min) / Math.max(1, data.max - data.min)) * plotW;
    const yScale = (kp) => margin.top + ((9 - kp) / 9) * plotH;

    container.classList.add('kp-chart-wrap');
    container.innerHTML = '';
    const svg = svgEl('svg', {
      class: 'kp-chart',
      viewBox: '0 0 ' + width + ' ' + height,
      width: '100%',
      height: height,
      role: 'img',
      'aria-label': 'График планетарного Kp-индекса с ' + formatTick(new Date(data.min), true) + ' по ' + formatTick(new Date(data.max), true)
    });

    const uid = 'kp-' + Math.random().toString(36).slice(2, 9);
    const theme = chartTheme();
    const defs = svgEl('defs');
    const areaGradient = svgEl('linearGradient', { id: uid + '-area', x1: '0', y1: '0', x2: '0', y2: '1' });
    areaGradient.appendChild(svgEl('stop', { offset: '0%', 'stop-color': theme.area, 'stop-opacity': '.34' }));
    areaGradient.appendChild(svgEl('stop', { offset: '65%', 'stop-color': theme.area, 'stop-opacity': '.08' }));
    areaGradient.appendChild(svgEl('stop', { offset: '100%', 'stop-color': theme.area, 'stop-opacity': '0' }));
    defs.appendChild(areaGradient);
    const lineGradient = svgEl('linearGradient', { id: uid + '-line', x1: '0', y1: '0', x2: '1', y2: '0' });
    lineGradient.appendChild(svgEl('stop', { offset: '0%', 'stop-color': theme.line1 }));
    lineGradient.appendChild(svgEl('stop', { offset: '52%', 'stop-color': theme.line2 }));
    lineGradient.appendChild(svgEl('stop', { offset: '100%', 'stop-color': theme.line3 }));
    defs.appendChild(lineGradient);
    svg.appendChild(defs);

    const bands = [
      { from: 0, to: 3, color: 'rgba(117,217,255,.035)' },
      { from: 3, to: 5, color: 'rgba(159,173,255,.06)' },
      { from: 5, to: 6, color: 'rgba(255,207,115,.10)' },
      { from: 6, to: 7, color: 'rgba(255,160,106,.12)' },
      { from: 7, to: 8, color: 'rgba(255,118,136,.14)' },
      { from: 8, to: 9, color: 'rgba(220,116,255,.16)' }
    ];
    bands.forEach((band) => {
      const y = yScale(band.to);
      svg.appendChild(svgEl('rect', {
        x: margin.left, y, width: plotW, height: yScale(band.from) - y, fill: band.color
      }));
    });

    [0, 2, 4, 5, 6, 7, 8, 9].forEach((kp) => {
      const y = yScale(kp);
      const line = svgEl('line', {
        x1: margin.left, y1: y, x2: margin.left + plotW, y2: y,
        stroke: kp === 5 ? theme.threshold : theme.grid,
        'stroke-width': 1,
        'stroke-dasharray': kp === 5 ? '4 5' : ''
      });
      svg.appendChild(line);
      if (!compact) {
        const label = svgEl('text', {
          x: margin.left - 10, y: y + 4, 'text-anchor': 'end',
          class: 'kp-chart__axis', fill: kp >= 5 ? theme.axisStorm : theme.axis
        });
        label.textContent = kp;
        svg.appendChild(label);
      }
    });

    const tickCount = compact ? 2 : (width < 480 ? 2 : width < 700 ? 3 : 5);
    if (!compact) {
      for (let i = 0; i <= tickCount; i++) {
        const time = data.min + (data.max - data.min) * (i / tickCount);
        const x = xScale(time);
        svg.appendChild(svgEl('line', {
          x1: x, y1: margin.top, x2: x, y2: margin.top + plotH,
          stroke: theme.gridStrong, 'stroke-width': 1
        }));
        const label = svgEl('text', {
          x: Math.min(width - 42, Math.max(36, x)), y: height - 10,
          'text-anchor': 'middle', class: 'kp-chart__axis', fill: theme.axisX
        });
        label.textContent = formatTick(new Date(time), mode !== '7d');
        svg.appendChild(label);
      }
    }

    // Разделение на наблюдения и прогноз
    const observed = data.points.filter((point) => point.type !== 'forecast');
    const forecast = data.points.filter((point) => point.type === 'forecast');
    const forecastWithAnchor = forecast.length && observed.length
      ? [observed[observed.length - 1], ...forecast]
      : forecast;

    function pathFor(points) {
      return points.map((point, index) => (index === 0 ? 'M' : 'L') + xScale(point.time.getTime()).toFixed(2) + ' ' + yScale(point.kp).toFixed(2)).join(' ');
    }

    if (observed.length > 1) {
      const area = pathFor(observed) + ' L' + xScale(observed[observed.length - 1].time.getTime()).toFixed(2) + ' ' + (margin.top + plotH) + ' L' + xScale(observed[0].time.getTime()).toFixed(2) + ' ' + (margin.top + plotH) + ' Z';
      svg.appendChild(svgEl('path', { d: area, fill: 'url(#' + uid + '-area)' }));
      svg.appendChild(svgEl('path', {
        d: pathFor(observed), fill: 'none', stroke: 'url(#' + uid + '-line)',
        'stroke-width': compact ? 2 : 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }));
    }

    if (forecastWithAnchor.length > 1) {
      if (observed.length > 1 && forecast.length) {
        const lastObserved = observed[observed.length - 1];
        const area = 'M' + xScale(lastObserved.time.getTime()) + ' ' + (margin.top + plotH) + ' ' + pathFor(forecastWithAnchor).replace(/^M/, 'L') + ' L' + xScale(forecast[forecast.length - 1].time.getTime()) + ' ' + (margin.top + plotH) + ' Z';
        svg.appendChild(svgEl('path', { d: area, fill: 'url(#' + uid + '-area)', opacity: '.45' }));
      }
      svg.appendChild(svgEl('path', {
        d: pathFor(forecastWithAnchor), fill: 'none', stroke: 'url(#' + uid + '-line)',
        'stroke-width': compact ? 1.8 : 2.2, 'stroke-dasharray': '7 6',
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '.9'
      }));
    }

    if (!compact) {
      const nowX = xScale(Math.min(data.max, Math.max(data.min, now)));
      svg.appendChild(svgEl('line', {
        x1: nowX, y1: margin.top - 6, x2: nowX, y2: margin.top + plotH,
        stroke: theme.now, 'stroke-width': 1, 'stroke-dasharray': '3 4'
      }));
      const nowLabel = svgEl('text', {
        x: nowX + 6, y: margin.top - 11, class: 'kp-chart__now-label', fill: theme.nowLabel
      });
      nowLabel.textContent = 'сейчас';
      svg.appendChild(nowLabel);
    }

    const maxPoints = compact ? forecast.slice(0, 12) : forecast;
    maxPoints.forEach((point) => {
      svg.appendChild(svgEl('circle', {
        cx: xScale(point.time.getTime()).toFixed(2),
        cy: yScale(point.kp).toFixed(2),
        r: compact ? 2.2 : 3.1,
        fill: theme.dotCore,
        stroke: classColor(point.kp),
        'stroke-width': compact ? 1.2 : 1.7
      }));
    });
    observed.forEach((point) => {
      svg.appendChild(svgEl('circle', {
        cx: xScale(point.time.getTime()).toFixed(2),
        cy: yScale(point.kp).toFixed(2),
        r: compact ? 1.7 : 2.5,
        fill: classColor(point.kp),
        opacity: compact ? '.8' : '.92'
      }));
    });

    // Пик ближайшей бури
    if (!compact && model.nearest) {
      const peakTime = model.nearest.maxTime.getTime();
      if (peakTime >= data.min && peakTime <= data.max) {
        const px = xScale(peakTime);
        const py = yScale(model.nearest.maxKp);
        svg.appendChild(svgEl('circle', {
          cx: px, cy: py, r: 9, fill: 'none',
          stroke: classColor(model.nearest.maxKp), 'stroke-width': 1.4, opacity: '.7'
        }));
      }
    }

    const overlay = svgEl('rect', {
      x: margin.left, y: margin.top, width: plotW, height: plotH,
      fill: 'transparent', style: 'cursor: crosshair'
    });
    svg.appendChild(overlay);

    container.appendChild(svg);

    if (compact) return;

    const tooltip = document.createElement('div');
    tooltip.className = 'chart-tooltip';
    container.appendChild(tooltip);

    const legend = document.createElement('div');
    legend.className = 'chart-legend';
    legend.innerHTML = '<span><i class="legend-dot legend-dot--observed"></i>Наблюдения NOAA</span><span><i class="legend-dot legend-dot--forecast"></i>Прогноз</span><span><i class="legend-dot legend-dot--threshold"></i>Порог бури Kp 5</span>';
    container.appendChild(legend);

    function locate(event) {
      const rect = svg.getBoundingClientRect();
      const scaleX = width / rect.width;
      const x = (event.clientX - rect.left) * scaleX;
      let nearest = data.points[0];
      let best = Infinity;
      data.points.forEach((point) => {
        const distance = Math.abs(xScale(point.time.getTime()) - x);
        if (distance < best) { best = distance; nearest = point; }
      });
      return nearest;
    }

    overlay.addEventListener('pointermove', (event) => {
      const point = locate(event);
      const rect = svg.getBoundingClientRect();
      const px = xScale(point.time.getTime()) * (rect.width / width);
      const py = yScale(point.kp) * (rect.height / height);
      const info = global.StormData.classFor(point.kp);
      tooltip.innerHTML =
        '<div class="chart-tooltip__time">' + escapeHtml(formatTooltipTime(point.time)) + '</div>' +
        '<div class="chart-tooltip__row"><strong style="color:' + info.color + '">Kp ' + point.kp.toFixed(1) + '</strong><span>' + escapeHtml(info.label) + '</span></div>' +
        '<div class="chart-tooltip__type">' + (point.type === 'forecast' ? 'Прогноз' : 'Наблюдение') + '</div>';
      tooltip.style.opacity = '1';
      tooltip.style.transform = 'translate(-50%, 0)';
      tooltip.style.left = Math.max(80, Math.min(rect.width - 80, px)) + 'px';
      tooltip.style.top = Math.max(8, py - 8) + 'px';
    });
    overlay.addEventListener('pointerleave', () => {
      tooltip.style.opacity = '0';
    });
  }

  /* ---------- Спарклайн ---------- */
  function renderSparkline(container, model, options) {
    if (!container || !model) return;
    if (!container._sparkThemeBound) {
      container._sparkThemeBound = true;
      window.addEventListener('themechange', () => {
        if (container._sparkModel) renderSparkline(container, container._sparkModel, container._sparkOptions);
      });
    }
    container._sparkModel = model;
    container._sparkOptions = options;
    const opts = options || {};
    const width = Math.max(180, Math.round(container.clientWidth || 280));
    const height = opts.height || 64;
    const now = model.now.getTime();
    const points = model.all.filter((point) => point.time.getTime() >= now - 24 * MS_HOUR && point.time.getTime() <= now + 30 * MS_HOUR);
    if (!points.length) {
      container.innerHTML = '';
      return;
    }
    const margin = { top: 8, right: 4, bottom: 8, left: 4 };
    const plotW = width - margin.left - margin.right;
    const plotH = height - margin.top - margin.bottom;
    const min = now - 24 * MS_HOUR;
    const max = now + 30 * MS_HOUR;
    const x = (time) => margin.left + ((time - min) / (max - min)) * plotW;
    const y = (kp) => margin.top + ((9 - kp) / 9) * plotH;
    const observed = points.filter((point) => point.type !== 'forecast');
    const forecast = points.filter((point) => point.type === 'forecast');
    const forecastPoints = forecast.length && observed.length ? [observed[observed.length - 1], ...forecast] : forecast;
    const uid = 'spark-' + Math.random().toString(36).slice(2, 8);
    const theme = chartTheme();
    const path = (list) => list.map((point, index) => (index === 0 ? 'M' : 'L') + x(point.time.getTime()).toFixed(1) + ' ' + y(point.kp).toFixed(1)).join(' ');
    let html = '<svg viewBox="0 0 ' + width + ' ' + height + '" width="100%" height="' + height + '" aria-hidden="true">';
    html += '<defs><linearGradient id="' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + theme.area + '" stop-opacity=".35"/><stop offset="100%" stop-color="' + theme.area + '" stop-opacity="0"/></linearGradient></defs>';
    if (observed.length > 1) {
      const area = path(observed) + ' L' + x(observed[observed.length - 1].time.getTime()) + ' ' + (margin.top + plotH) + ' L' + x(observed[0].time.getTime()) + ' ' + (margin.top + plotH) + ' Z';
      html += '<path d="' + area + '" fill="url(#' + uid + ')"/>';
      html += '<path d="' + path(observed) + '" fill="none" stroke="' + theme.sparkLine + '" stroke-width="2" stroke-linecap="round"/>';
    }
    if (forecastPoints.length > 1) {
      html += '<path d="' + path(forecastPoints) + '" fill="none" stroke="' + theme.sparkForecast + '" stroke-width="1.7" stroke-dasharray="5 4" stroke-linecap="round" opacity=".9"/>';
    }
    const currentX = x(now);
    html += '<line x1="' + currentX + '" y1="' + margin.top + '" x2="' + currentX + '" y2="' + (margin.top + plotH) + '" stroke="' + theme.nowSoft + '" stroke-dasharray="2 3"/>';
    points.slice(-30).forEach((point) => {
      if (point.type !== 'forecast') {
        html += '<circle cx="' + x(point.time.getTime()).toFixed(1) + '" cy="' + y(point.kp).toFixed(1) + '" r="1.7" fill="' + classColor(point.kp) + '"/>';
      }
    });
    html += '</svg>';
    container.innerHTML = html;
  }

  /* ---------- Круговая шкала ---------- */
  function renderGauge(container, model, options) {
    if (!container || !model) return;
    const opts = options || {};
    const kp = model.current ? model.current.kp : 0;
    const info = global.StormData.classFor(kp);
    const pct = Math.max(0, Math.min(100, (kp / 9) * 100));
    const compact = !!opts.compact;
    const width = compact ? 180 : 230;
    const height = compact ? 118 : 148;
    const cx = width / 2;
    const cy = compact ? 94 : 116;
    const r = compact ? 62 : 82;
    const startX = cx - r;
    const endX = cx + r;
    const arc = 'M ' + startX + ' ' + cy + ' A ' + r + ' ' + r + ' 0 0 1 ' + endX + ' ' + cy;
    const label = info.label;
    const gaugeTheme = chartTheme();
    container.innerHTML =
      '<div class="gauge" style="--gauge-color:' + info.color + ';--gauge-glow:' + info.glow + '">' +
        '<svg viewBox="0 0 ' + width + ' ' + height + '" width="100%" height="' + height + '" role="img" aria-label="Текущий Kp-индекс ' + kp.toFixed(1) + ', ' + escapeHtml(label) + '">' +
          '<defs><linearGradient id="gaugeGrad-' + Math.random().toString(36).slice(2, 7) + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="' + gaugeTheme.line1 + '"/><stop offset="55%" stop-color="' + gaugeTheme.line2 + '"/><stop offset="100%" stop-color="' + info.color + '"/></linearGradient></defs>' +
          '<path d="' + arc + '" fill="none" stroke="' + themeToken('--gauge-track', 'rgba(255,255,255,.08)') + '" stroke-width="' + (compact ? 9 : 12) + '" stroke-linecap="round"/>' +
          '<path class="gauge__value" d="' + arc + '" fill="none" stroke="' + info.color + '" stroke-width="' + (compact ? 9 : 12) + '" stroke-linecap="round" pathLength="100" stroke-dasharray="' + pct + ' 100" style="filter:drop-shadow(0 0 9px ' + info.glow + ')"/>' +
          '<text x="' + cx + '" y="' + (cy - (compact ? 16 : 22)) + '" text-anchor="middle" class="gauge__number" fill="' + themeToken('--gauge-number', '#f4f6ff') + '">' + kp.toFixed(1) + '</text>' +
          '<text x="' + cx + '" y="' + (cy - (compact ? 3 : 5)) + '" text-anchor="middle" class="gauge__caption" fill="' + themeToken('--gauge-caption', 'rgba(220,226,255,.62)') + '">Kp-индекс</text>' +
          '<text x="' + startX + '" y="' + (cy + (compact ? 18 : 22)) + '" text-anchor="middle" class="gauge__edge" fill="' + themeToken('--gauge-edge', 'rgba(220,226,255,.4)') + '">0</text>' +
          '<text x="' + endX + '" y="' + (cy + (compact ? 18 : 22)) + '" text-anchor="middle" class="gauge__edge" fill="' + themeToken('--gauge-edge', 'rgba(220,226,255,.4)') + '">9</text>' +
        '</svg>' +
        '<div class="gauge__status"><span class="status-dot" style="--dot-color:' + info.color + '"></span>' + escapeHtml(label) + '</div>' +
      '</div>';
  }

  /* ---------- Тепловая карта ---------- */
  function renderHeatmap(container, model, options) {
    if (!container || !model) return;
    const opts = options || {};
    const days = opts.days || 3;
    const daily = model.daily.slice(0, days);
    const bins = ['00', '03', '06', '09', '12', '15', '18', '21'];
    let html = '<div class="heatmap" role="table" aria-label="Тепловая карта Kp-индекса на три дня">';
    html += '<div class="heatmap__corner" role="columnheader"></div>';
    bins.forEach((bin) => {
      html += '<div class="heatmap__head" role="columnheader">' + bin + '<span>ч</span></div>';
    });
    daily.forEach((day) => {
      html += '<div class="heatmap__day" role="rowheader"><strong>' + escapeHtml(day.label.split(',')[0]) + '</strong><span>' + escapeHtml(day.label.split(',')[1] || '') + '</span></div>';
      day.cells.forEach((cell) => {
        if (cell.kp === null) {
          html += '<div class="heatmap__cell heatmap__cell--empty" role="cell" aria-label="Нет данных"><span>·</span></div>';
        } else {
          const info = global.StormData.classFor(cell.kp);
          const level = Math.max(0.08, cell.kp / 9);
          html += '<div class="heatmap__cell" role="cell" tabindex="0" style="--cell-color:' + info.color + ';--cell-alpha:' + (0.12 + level * 0.7).toFixed(2) + '" ' +
            'aria-label="' + escapeHtml(day.longLabel) + ', ' + cell.label + ', Kp ' + cell.kp.toFixed(1) + ', ' + escapeHtml(info.label) + '" ' +
            'data-tooltip="Kp ' + cell.kp.toFixed(1) + ' · ' + escapeHtml(info.label) + '">' +
            '<span>' + cell.kp.toFixed(1) + '</span></div>';
        }
      });
    });
    html += '</div>';
    html += '<div class="heatmap-legend"><span>Kp 0</span><i class="heatmap-legend__gradient"></i><span>Kp 9</span><span class="heatmap-legend__note">цвет = интенсивность</span></div>';
    container.innerHTML = html;

    container.querySelectorAll('.heatmap__cell[data-tooltip]').forEach((cell) => {
      cell.addEventListener('mouseenter', () => {
        cell.classList.add('is-hovered');
      });
      cell.addEventListener('mouseleave', () => {
        cell.classList.remove('is-hovered');
      });
    });
  }

  /* ---------- Карточки предстоящих бурь ---------- */
  function renderUpcoming(container, model, options) {
    if (!container || !model) return;
    const opts = options || {};
    const limit = opts.limit || 4;
    const storms = model.upcoming
      .filter((storm) => storm.end.getTime() > model.now.getTime())
      .slice(0, limit);

    if (!storms.length) {
      container.innerHTML =
        '<div class="empty-storm">' +
          '<div class="empty-storm__icon">' +
            '<svg viewBox="0 0 48 48" width="48" height="48" fill="none"><circle cx="24" cy="24" r="13" stroke="currentColor" stroke-width="1.6"/><path d="M12 31c5-3 9-6 12-11 2 6 5 10 10 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M24 4v5M24 39v5M4 24h5M39 24h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".55"/></svg>' +
          '</div>' +
          '<div><h3>Бурь в прогнозе нет</h3><p>В ближайшие три дня NOAA не ожидает геомагнитных бурь класса G1 и выше. Хорошее время для спокойных планов.</p></div>' +
        '</div>';
      return;
    }

    container.innerHTML = storms.map((storm) => {
      const info = storm.classInfo;
      return '<article class="storm-card' + (storm.isNow ? ' storm-card--now' : '') + '" style="--storm-color:' + info.color + ';--storm-glow:' + info.glow + '">' +
        '<div class="storm-card__top">' +
          '<span class="storm-card__badge">' + escapeHtml(info.short) + '</span>' +
          (storm.isNow ? '<span class="storm-card__live"><i></i>идёт сейчас</span>' : '<span class="storm-card__when">' + escapeHtml(storm.isForecast ? 'прогноз' : 'наблюдение') + '</span>') +
        '</div>' +
        '<div class="storm-card__main">' +
          '<div class="storm-card__kp"><strong>' + storm.maxKp.toFixed(1) + '</strong><span>Kp max</span></div>' +
          '<div class="storm-card__body">' +
            '<h3>' + escapeHtml(info.label) + '</h3>' +
            '<p class="storm-card__time">' + escapeHtml(global.StormData.formatRange(storm)) + '</p>' +
            '<p class="storm-card__duration">≈ ' + storm.duration + ' ч · ' + (storm.isForecast ? 'прогноз' : 'наблюдение') + '</p>' +
          '</div>' +
        '</div>' +
        '<p class="storm-card__health">' + escapeHtml(info.health) + '</p>' +
      '</article>';
    }).join('');
  }

  /* ---------- Статус источника ---------- */
  function renderStatus(container, model, options) {
    if (!container || !model) return;
    const opts = options || {};
    const isDemo = !model.live;
    const dotColor = isDemo ? '#ffcf73' : '#75e0b0';
    const updated = global.StormData.timeAgo(model.fetchedAt);
    container.innerHTML =
      '<span class="source-status' + (isDemo ? ' source-status--demo' : '') + '">' +
        '<i class="source-status__dot" style="--dot-color:' + dotColor + '"></i>' +
        '<span>' + escapeHtml(model.sourceLabel) + '</span>' +
        '<span class="source-status__sep">·</span>' +
        '<span>обновлено ' + escapeHtml(updated) + '</span>' +
      '</span>' +
      (isDemo ? '<span class="source-hint">' + escapeHtml(model.sourceNote || 'Демонстрационные данные.') + '</span>' : '') +
      (model.source === 'cache' ? '<span class="source-hint">' + escapeHtml(model.sourceNote || 'Показаны последние сохранённые данные.') + '</span>' : '');
  }

  function renderScale(container) {
    if (!container) return;
    container.innerHTML = global.StormData.SCALE.map((item) => (
      '<div class="scale-row' + (item.level >= 1 ? ' scale-row--storm' : '') + '" style="--scale-color:' + item.color + '">' +
        '<span class="scale-row__level">' + escapeHtml(item.classLabel) + '</span>' +
        '<span class="scale-row__name">' + escapeHtml(item.name) + '</span>' +
        '<span class="scale-row__range">' + escapeHtml(item.range) + '</span>' +
        '<span class="scale-row__tech">' + escapeHtml(item.tech) + '</span>' +
      '</div>'
    )).join('');
  }

  global.StormUI = {
    renderKpChart,
    renderSparkline,
    renderGauge,
    renderHeatmap,
    renderUpcoming,
    renderStatus,
    renderScale,
    escapeHtml
  };
})(window);
