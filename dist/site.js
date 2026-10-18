(() => {
  'use strict';

  // Set this to the verified enquiry mailbox before connecting the contact form.
  const contactEmail = '';
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileNav = document.querySelector('#mobile-nav');
  const form = document.querySelector('#contact-form');
  const status = document.querySelector('#form-status');
  const privacyDialog = document.querySelector('#privacy-dialog');
  form.querySelector('[type="submit"]').disabled = !contactEmail;
  if (!contactEmail) document.querySelector('#contact-note').textContent = 'Enquiries will open soon.';

  const closeMenu = (restoreFocus = false) => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    mobileNav.hidden = true;
    document.body.classList.remove('menu-open');
    if (restoreFocus) menuToggle.focus();
  };

  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    if (isOpen) return closeMenu();
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Close navigation');
    mobileNav.hidden = false;
    document.body.classList.add('menu-open');
    mobileNav.querySelector('a').focus();
  });

  mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      closeMenu();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  });

  document.addEventListener('keydown', event => {
    if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
    if (event.key === 'Escape') closeMenu(true);
    if (event.key === 'Tab') {
      const links = [...mobileNav.querySelectorAll('a')];
      const first = menuToggle;
      const last = links.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  window.matchMedia('(min-width: 601px)').addEventListener('change', event => {
    if (event.matches) closeMenu();
  });

  document.querySelectorAll('[data-service]').forEach(link => {
    link.addEventListener('click', () => {
      const input = [...form.querySelectorAll('input[name="interest"]')]
        .find(option => option.value === link.dataset.service);
      if (input) input.checked = true;
      status.textContent = '';
    });
  });

  // Keep service content usable in browsers without named details support.
  document.querySelectorAll('details.service').forEach(detail => {
    detail.addEventListener('toggle', () => {
      if (!detail.open) return;
      document.querySelectorAll('details.service').forEach(other => {
        if (other !== detail) other.open = false;
      });
    });
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (!contactEmail) {
      status.textContent = 'The contact service is being set up. Please try again soon.';
      return;
    }
    const data = new FormData(form);
    const subject = `Türkiye enquiry: ${data.get('interest')} — ${data.get('company').trim()}`;
    const body = [
      'Hello Oğuzhan,', '',
      data.get('message').trim(), '',
      `Area of interest: ${data.get('interest')}`,
      `Name: ${data.get('name').trim()}`,
      `Company: ${data.get('company').trim()}`,
      `Email: ${data.get('email').trim()}`,
    ].join('\n');
    window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Your introduction is ready in your email app. Review it and send it when you’re ready.';
  });

  document.querySelector('[data-open-privacy]').addEventListener('click', () => privacyDialog.showModal());
  privacyDialog.querySelector('.close-dialog').addEventListener('click', () => privacyDialog.close());
  privacyDialog.addEventListener('click', event => {
    if (event.target !== privacyDialog) return;
    const rect = privacyDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) privacyDialog.close();
  });
  document.querySelector('#year').textContent = new Date().getFullYear();
})();
