/*!
 * Общие взаимодействия: иконки, звёздное поле, навигация,
 * анимации появления, часы и мини-виджет Kp в шапке.
 */
(function () {
  'use strict';

  const ICONS = {
    moon: '<path d="M20.2 14.9A8.4 8.4 0 0 1 9.1 3.8a8.4 8.4 0 1 0 11.1 11.1Z"/>',
    magnet: '<path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M6 8h4M14 8h4"/><path d="M6 4h4v4H6zM14 4h4v4h-4z"/>',
    sparkles: '<path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z"/><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
    heart: '<path d="M20.8 5.8a5.2 5.2 0 0 0-7.4 0L12 7.2l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 22l8.8-8.8a5.2 5.2 0 0 0 0-7.4Z"/><path d="M3.5 12h4l1.5-3 3 6 2-4h6.5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
    star: '<path d="m12 3 2.6 5.7 6.2.8-4.6 4.3 1.2 6.2-5.4-3-5.4 3 1.2-6.2L3.2 9.5l6.2-.8L12 3Z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
    chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    wave: '<path d="M3 9c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2"/><path d="M3 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
    send: '<path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17h.01"/>',
    orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-28 12 12)"/><circle cx="20" cy="7" r="1.4" fill="currentColor" stroke="none"/>',
    book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22V4.5Z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5a3 3 0 0 1 0 6M17 14c2.3.5 4 2.5 4 6"/>',
    location: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    telegram: '<path d="m21 4-3 16-6-5-3 3-1-5 9-7-11 5-3-1 18-6Z"/>',
    pulse: '<path d="M2 12h4l2-5 4 10 3-7 2 2h5"/>'
  };

  function icon(name, className) {
    const path = ICONS[name] || ICONS.star;
    return '<svg class="icon ' + (className || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach((node) => {
      if (node.dataset.iconReady) return;
      node.innerHTML = icon(node.dataset.icon);
      node.dataset.iconReady = 'true';
    });
  }

  /* ---------- Тема ---------- */
  const THEME_KEY = 'lunaria.theme';
  const THEMES = ['dark', 'light'];

  function readStoredTheme() {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return THEMES.includes(value) ? value : null;
    } catch (error) {
      return null;
    }
  }

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function activeTheme() {
    const attr = document.documentElement.dataset.theme;
    return THEMES.includes(attr) ? attr : (readStoredTheme() || systemTheme());
  }

  function applyTheme(theme, persist) {
    const next = THEMES.includes(theme) ? theme : systemTheme();
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next === 'light' ? 'light' : 'dark';
    if (persist) {
      try { localStorage.setItem(THEME_KEY, next); } catch (error) { /* приватный режим */ }
    }
    syncThemeControls(next);
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
    return next;
  }

  function syncThemeControls(theme) {
    const isLight = theme === 'light';
    document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
      button.setAttribute('aria-pressed', String(isLight));
      button.setAttribute('aria-label', isLight ? 'Включить тёмную тему' : 'Включить светлую тему');
      button.setAttribute('title', isLight ? 'Тёмная тема' : 'Светлая тема');
    });
    document.querySelectorAll('[data-theme-label]').forEach((node) => {
      node.textContent = isLight ? 'Светлая' : 'Тёмная';
    });
  }

  function initTheme() {
    document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        applyTheme(activeTheme() === 'light' ? 'dark' : 'light', true);
      });
    });

    syncThemeControls(activeTheme());

    if (window.matchMedia) {
      const query = window.matchMedia('(prefers-color-scheme: light)');
      const onChange = (event) => {
        if (!readStoredTheme()) applyTheme(event.matches ? 'light' : 'dark', false);
      };
      if (query.addEventListener) query.addEventListener('change', onChange);
      else if (query.addListener) query.addListener(onChange);
    }
  }

  function themeToken(name, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name);
    return value && value.trim() ? value.trim() : fallback;
  }

  /* ---------- Звёздное поле ---------- */
  function initStarfield() {
    const canvas = document.getElementById('starfield');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let shooting = null;
    let lastShoot = performance.now() + 8000;
    let palette = { star: '220 228 255', streak: '220 235 255', trail: '160 180 255' };

    function readPalette() {
      palette = {
        star: themeToken('--star-color', '220 228 255'),
        streak: themeToken('--star-streak', '220 235 255'),
        trail: themeToken('--star-trail', '160 180 255'),
        opacity: parseFloat(themeToken('--star-opacity', '1')) || 1
      };
    }

    function rgba(triplet, alpha) {
      return 'rgba(' + triplet.split(/\s+/).join(',') + ',' + alpha + ')';
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(210, Math.round((width * height) / 10500));
      stars = Array.from({ length: count }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.25 + 0.25,
        base: Math.random() * 0.5 + 0.22,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.0006 + 0.0002,
        drift: (Math.random() - 0.5) * 0.018,
        index
      }));
      if (reduced) drawStatic();
    }

    function drawStatic() {
      ctx.clearRect(0, 0, width, height);
      stars.forEach((star) => {
        ctx.beginPath();
        ctx.fillStyle = rgba(palette.star, star.base * palette.opacity);
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      stars.forEach((star) => {
        const twinkle = star.base + Math.sin(time * star.speed + star.phase) * 0.17;
        star.x += star.drift;
        if (star.x < -2) star.x = width + 2;
        if (star.x > width + 2) star.x = -2;
        ctx.beginPath();
        ctx.fillStyle = rgba(palette.star, Math.max(0.06, twinkle) * palette.opacity);
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!shooting && time - lastShoot > 11000) {
        shooting = {
          x: Math.random() * width * 0.7,
          y: Math.random() * height * 0.3,
          vx: 5 + Math.random() * 3,
          vy: 2 + Math.random() * 1.4,
          life: 1
        };
        lastShoot = time;
      }
      if (shooting) {
        shooting.x += shooting.vx * 2;
        shooting.y += shooting.vy * 2;
        shooting.life -= 0.015;
        const gradient = ctx.createLinearGradient(shooting.x, shooting.y, shooting.x - 110, shooting.y - 50);
        gradient.addColorStop(0, rgba(palette.streak, Math.max(0, shooting.life) * palette.opacity));
        gradient.addColorStop(1, rgba(palette.trail, 0));
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(shooting.x, shooting.y);
        ctx.lineTo(shooting.x - 110, shooting.y - 50);
        ctx.stroke();
        if (shooting.life <= 0) shooting = null;
      }
      requestAnimationFrame(draw);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('themechange', () => {
      readPalette();
      if (reduced) drawStatic();
    });
    readPalette();
    resize();
    if (!reduced) requestAnimationFrame(draw);
  }

  /* ---------- Шапка ---------- */
  function initHeader() {
    const header = document.querySelector('.site-header');
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.getElementById('site-nav');

    function onScroll() {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (toggle && nav) {
      function closeMenu() {
        nav.classList.remove('is-open');
        toggle.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Открыть меню');
        document.body.classList.remove('menu-open');
      }
      toggle.addEventListener('click', () => {
        const open = !nav.classList.contains('is-open');
        nav.classList.toggle('is-open', open);
        toggle.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
        document.body.classList.toggle('menu-open', open);
      });
      nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && nav.classList.contains('is-open')) closeMenu();
      });
      window.addEventListener('resize', () => {
        if (window.innerWidth > 900) closeMenu();
      });
    }

    const page = document.body.dataset.page;
    if (page) {
      document.querySelectorAll('[data-nav]').forEach((link) => {
        if (link.dataset.nav === page) {
          link.classList.add('is-active');
          link.setAttribute('aria-current', 'page');
        }
      });
    }
  }

  /* ---------- Появление блоков ---------- */
  function initReveal() {
    const nodes = document.querySelectorAll('.reveal');
    if (!nodes.length) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      nodes.forEach((node) => node.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    nodes.forEach((node) => observer.observe(node));
  }

  /* ---------- Даты ---------- */
  function initDates() {
    const now = new Date();
    document.querySelectorAll('[data-current-date]').forEach((node) => {
      node.textContent = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
    });
    document.querySelectorAll('[data-current-year]').forEach((node) => {
      node.textContent = String(now.getFullYear());
    });
    document.querySelectorAll('[data-current-year-short]').forEach((node) => {
      node.textContent = String(now.getFullYear()).slice(2);
    });
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'местное время';
    document.querySelectorAll('[data-timezone]').forEach((node) => {
      node.textContent = zone.replace('_', ' ');
    });
  }

  /* ---------- Kp в шапке ---------- */
  function initHeaderKp() {
    const chip = document.querySelector('[data-header-kp]');
    if (!chip || !window.StormData) return;
    let model = window.StormData.quick();
    function paint(current) {
      const kp = current.current ? current.current.kp : 0;
      const info = window.StormData.classFor(kp);
      chip.style.setProperty('--kp-color', info.color);
      chip.innerHTML = '<i class="header-kp__dot"></i><span class="header-kp__label">Kp</span><strong>' + kp.toFixed(1) + '</strong>';
      chip.setAttribute('title', info.label);
    }
    paint(model);
    window.StormData.load().then((live) => {
      model = live;
      paint(live);
    }).catch(() => {});
    window.addEventListener('stormdata:refresh', (event) => {
      if (!event.detail) return;
      model = event.detail;
      paint(model);
    });
    window.setInterval(() => {
      window.StormData.load({ force: true }).then((live) => {
        model = live;
        paint(live);
        window.dispatchEvent(new CustomEvent('stormdata:refresh', { detail: live }));
      }).catch(() => {});
    }, 15 * 60 * 1000);
  }

  /* ---------- Параллакс космических объектов ---------- */
  function initParallax() {
    const hero = document.querySelector('[data-parallax]');
    if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(pointer: coarse)').matches) return;
    hero.addEventListener('pointermove', (event) => {
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      hero.style.setProperty('--px', x.toFixed(3));
      hero.style.setProperty('--py', y.toFixed(3));
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--px', '0');
      hero.style.setProperty('--py', '0');
    });
  }

  /* ---------- Плавное появление страницы ---------- */
  document.documentElement.classList.add('is-ready');

  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons(document);
    initTheme();
    initStarfield();
    initHeader();
    initReveal();
    initDates();
    initHeaderKp();
    initParallax();
  });

  window.Site = {
    icon,
    hydrateIcons,
    applyTheme,
    activeTheme,
    themeToken
  };
})();
