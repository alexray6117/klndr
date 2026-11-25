/*!
 * Контакты: аккордеон FAQ, валидация формы и подготовка письма.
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

  function initForm() {
    const form = document.querySelector('[data-contact-form]');
    if (!form) return;
    const status = document.querySelector('[data-form-status]');

    function mark(field, invalid) {
      const wrapper = field.closest('.form-field');
      if (wrapper) wrapper.classList.toggle('is-invalid', invalid);
      field.setAttribute('aria-invalid', String(invalid));
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = form.elements.name;
      const email = form.elements.email;
      const message = form.elements.message;
      const consent = form.elements.consent;

      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
      const checks = [
        { field: name, valid: name.value.trim().length >= 2 },
        { field: email, valid: emailOk },
        { field: message, valid: message.value.trim().length >= 10 }
      ];
      checks.forEach((check) => mark(check.field, !check.valid));

      if (consent) mark(consent, !consent.checked);
      if (status) status.classList.toggle('is-error', !checks.every((check) => check.valid) || !consent.checked);

      if (!checks.every((check) => check.valid) || !consent.checked) {
        if (status) status.textContent = 'Проверьте имя, email, сообщение и согласие.';
        const firstInvalid = checks.find((check) => !check.valid);
        if (firstInvalid) firstInvalid.field.focus();
        else if (consent) consent.focus();
        return;
      }

      const topic = form.elements.topic ? form.elements.topic.value : 'Обратная связь';
      const subject = 'Луна и бури · ' + topic;
      const body = 'Имя: ' + name.value.trim() + '\nEmail: ' + email.value.trim() + '\nТема: ' + topic + '\n\n' + message.value.trim();
      const mailto = 'mailto:hello@luna-buri.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      if (status) {
        status.classList.remove('is-error');
        status.textContent = 'Открываем почтовый клиент…';
      }
      window.location.href = mailto;
      setTimeout(() => {
        if (status) status.textContent = 'Если письмо не открылось, напишите на hello@luna-buri.ru';
      }, 1600);
    });

    form.querySelectorAll('input, textarea').forEach((field) => {
      field.addEventListener('input', () => {
        const wrapper = field.closest('.form-field');
        if (wrapper) wrapper.classList.remove('is-invalid');
        field.removeAttribute('aria-invalid');
      });
    });
  }

  function initMoon() {
    const target = document.querySelector('[data-contact-moon]');
    if (!target || !window.MoonCalc) return;
    target.innerHTML = window.MoonCalc.moonSVG(window.MoonCalc.phaseAngle(new Date()), 280);
  }

  function init() {
    initFaq();
    initForm();
    initMoon();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
