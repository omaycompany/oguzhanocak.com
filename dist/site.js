(() => {
  'use strict';

  const contactEmail = 'info@oguzhanocak.com';
  // Paste the deployed Cloudflare Worker endpoint here once live, e.g.:
  // 'https://contact.oguzhanocak.com/api/contact'
  // or 'https://oguzhanocak-contact.<subdomain>.workers.dev/api/contact'
  const contactEndpoint = 'https://oguzhanocak-contact.omaycompany.workers.dev/api/contact';

  const formLoadedAt = Date.now();
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileNav = document.querySelector('#mobile-nav');
  const form = document.querySelector('#contact-form');
  const submitButton = form.querySelector('[type="submit"]');
  const submitLabel = submitButton.querySelector('.button-label') || submitButton;
  const contactNote = document.querySelector('#contact-note');
  const status = document.querySelector('#form-status');
  const privacyDialog = document.querySelector('#privacy-dialog');

  const configureFormMode = () => {
    const canSubmit = Boolean(contactEndpoint || contactEmail);
    submitButton.disabled = !canSubmit;

    if (contactEndpoint) {
      contactNote.textContent = `Delivered directly to ${contactEmail}.`;
      submitLabel.textContent = 'Send enquiry';
      submitButton.setAttribute('aria-label', 'Send enquiry');
    } else if (contactEmail) {
      contactNote.textContent = `Opens a draft to ${contactEmail} in your email app.`;
      submitLabel.textContent = 'Prepare enquiry';
      submitButton.setAttribute('aria-label', 'Prepare enquiry');
    } else {
      contactNote.textContent = 'Enquiries will open soon.';
    }
  };

  configureFormMode();

  const buildMailtoUrl = payload => {
    const subject = `Türkiye enquiry: ${payload.interest} — ${payload.company}`;
    const body = [
      'Hello Oğuzhan Ocak team,', '',
      payload.message, '',
      `Area of interest: ${payload.interest}`,
      `Name: ${payload.name}`,
      `Company: ${payload.company}`,
      `Email: ${payload.email}`,
    ].join('\n');
    return `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const setStatus = (text, state = '') => {
    status.textContent = text;
    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  };

  const setErrorWithEmailFallback = message => {
    status.textContent = '';
    status.dataset.state = 'error';
    status.append(document.createTextNode(`${message} `));
    const link = document.createElement('a');
    link.href = `mailto:${contactEmail}`;
    link.textContent = contactEmail;
    status.append(link);
    status.append(document.createTextNode('.'));
  };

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
      setStatus('');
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

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const payload = {
      interest: String(data.get('interest') || '').trim(),
      name: String(data.get('name') || '').trim(),
      company: String(data.get('company') || '').trim(),
      email: String(data.get('email') || '').trim(),
      message: String(data.get('message') || '').trim(),
      website: String(data.get('website') || '').trim(),
      startedAt: formLoadedAt,
    };

    if (contactEndpoint) {
      submitButton.disabled = true;
      submitButton.setAttribute('aria-busy', 'true');
      setStatus('Sending your enquiry…');

      try {
        const response = await fetch(contactEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        let result = null;
        try {
          result = await response.json();
        } catch {
          result = null;
        }

        if (response.ok && result?.ok) {
          setStatus(`Thank you — your enquiry has been sent to our team at ${contactEmail}.`, 'success');
          form.reset();
        } else {
          const reason = result?.error || 'Unable to send your enquiry right now.';
          setErrorWithEmailFallback(`${reason} You can also email us directly at`);
        }
      } catch {
        setErrorWithEmailFallback('We could not reach the enquiry service right now. Please email us directly at');
      } finally {
        submitButton.disabled = false;
        submitButton.removeAttribute('aria-busy');
      }
      return;
    }

    if (!contactEmail) {
      setStatus('The contact service is being set up. Please try again soon.');
      return;
    }

    window.location.href = buildMailtoUrl(payload);
    setStatus(`Your enquiry draft is ready in your email app. You can also write directly to ${contactEmail}.`, 'success');
  });

  document.querySelector('[data-open-privacy]').addEventListener('click', () => privacyDialog.showModal());
  privacyDialog.querySelector('.close-dialog').addEventListener('click', () => privacyDialog.close());
  privacyDialog.addEventListener('click', event => {
    if (event.target !== privacyDialog) return;
    const rect = privacyDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) privacyDialog.close();
  });
  document.querySelector('#year').textContent = new Date().getFullYear();

  const header = document.querySelector('.site-header');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  const revealTargets = document.querySelectorAll('[data-reveal]');
  if (
    revealTargets.length &&
    'IntersectionObserver' in window &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    document.documentElement.classList.add('reveal-ready');
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    revealTargets.forEach(el => observer.observe(el));
  }
})();
