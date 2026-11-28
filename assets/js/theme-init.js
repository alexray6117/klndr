/*!
 * Тема оформления: применяется до первой отрисовки, чтобы не было вспышки.
 * Подключается в <head> каждой страницы как обычный (не отложенный) скрипт.
 * Полноценное управление переключателем живёт в main.js.
 */
(function () {
  'use strict';

  var THEMES = ['dark', 'light'];

  function stored() {
    try {
      var value = localStorage.getItem('lunaria.theme');
      return THEMES.indexOf(value) !== -1 ? value : null;
    } catch (error) {
      return null;
    }
  }

  function preferred() {
    var saved = stored();
    if (saved) return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  var theme = preferred();
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();
