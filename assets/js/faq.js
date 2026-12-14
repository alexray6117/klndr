/*!
 * FAQ: аккордеон частых вопросов (страница «О сайте»).
 */
(function () {
  'use strict';

  function initFaq() {
    const items = Array.from(document.querySelectorAll('.faq-item'));
    if (!items.length) return;

    items.forEach((item, index) => {
      const button = item.querySelector('.faq-question');
      const answer = item.querySelector('.faq-answer');
      if (!button || !answer) return;
      answer.id = 'faq-answer-' + (index + 1);
      button.setAttribute('aria-controls', answer.id);
      button.setAttribute('aria-expanded', String(item.classList.contains('is-open')));
      button.addEventListener('click', () => {
        const isOpen = item.classList.contains('is-open');
        items.forEach((other) => {
          other.classList.remove('is-open');
          const otherButton = other.querySelector('.faq-question');
          if (otherButton) otherButton.setAttribute('aria-expanded', 'false');
        });
        if (!isOpen) {
          item.classList.add('is-open');
          button.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', initFaq);
})();