// Quentin Plomberie Chauffage, site de démonstration : quelques comportements, sans dépendance.
(() => {
  'use strict';
  const AGENT = 'quentin-plomberie';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  // --- Ouvert ou fermé, à l'heure de Paris ----------------------------------------------------------------------
  // Lundi-vendredi 8 h – 18 h 30, samedi 8 h – 12 h ; urgences tous les jours 7 h – 22 h.
  function parisNow() {
    const parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
    const day = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'].indexOf(get('weekday'));
    return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
  }
  function status() {
    const { day, minutes } = parisNow();
    const weekday = day >= 1 && day <= 5;
    const open = (weekday && minutes >= 480 && minutes < 1110) || (day === 6 && minutes >= 480 && minutes < 720);
    const emergency = minutes >= 420 && minutes < 1320;
    if (open) return { state: 'open', text: day === 6 ? 'Ouvert · jusqu’à 12 h' : 'Ouvert · jusqu’à 18 h 30', listing: 'Ouvert' };
    if (emergency) return { state: 'emergency', text: 'Urgences · jusqu’à 22 h', listing: 'Fermé' };
    return { state: 'closed', text: 'Fermé · urgences dès 7 h', listing: 'Fermé' };
  }
  function paintStatus() {
    const now = status();
    const node = document.querySelector('[data-status]');
    if (node) {
      node.dataset.state = now.state;
      node.querySelector('[data-status-text]').textContent = now.text;
    }
    const listing = document.querySelector('[data-listing-open]');
    if (listing) {
      listing.textContent = now.listing;
      listing.classList.toggle('is-closed', now.listing !== 'Ouvert');
    }
  }
  paintStatus();
  setInterval(paintStatus, 60_000);

  // --- Le filet laiton sous le numéro se trace une fois ---------------------------------------------------------
  const stripe = document.querySelector('.pinstripe');
  if (stripe && !reduceMotion.matches) {
    root.classList.add('js-motion');
    requestAnimationFrame(() => requestAnimationFrame(() => stripe.classList.add('is-drawn')));
  }

  // --- Barre d'action sur téléphone, une fois le premier écran passé ----------------------------------------------
  const dock = document.querySelector('[data-dock]');
  const hero = document.querySelector('.hero');
  if (dock && hero && 'IntersectionObserver' in window) {
    const quote = document.querySelector('#devis');
    let heroVisible = true;
    let quoteVisible = false;
    const update = () => {
      const shown = !heroVisible && !quoteVisible;
      dock.classList.toggle('is-shown', shown);
      dock.setAttribute('aria-hidden', String(!shown));
      dock.querySelectorAll('a').forEach((link) => (shown ? link.removeAttribute('tabindex') : link.setAttribute('tabindex', '-1')));
    };
    new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      update();
    }, { rootMargin: '0px 0px -40% 0px' }).observe(hero);
    // Sur le formulaire de devis, la barre s'efface : elle ne doit pas couvrir le bouton d'envoi.
    if (quote) new IntersectionObserver(([entry]) => {
      quoteVisible = entry.isIntersecting;
      update();
    }).observe(quote);
  }

  // --- L'assistant : questions et rappel envoyés à la bulle ------------------------------------------------------
  /** Attend que la bulle soit prête (elle démarre après le chargement de la page), puis lui envoie l'action. */
  function assistant(type, detail = {}) {
    const started = Date.now();
    const send = () => {
      const host = document.querySelector('automata-faq');
      if (host && host.dataset.api === '1') {
        window.dispatchEvent(new CustomEvent(`automata-faq:${type}`, { detail: { agent: AGENT, ...detail } }));
        return;
      }
      if (Date.now() - started < 10_000) setTimeout(send, 120);
      else if (type === 'callback') document.querySelector('#devis')?.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    };
    send();
  }
  document.querySelectorAll('[data-ask]').forEach((button) => {
    button.addEventListener('click', () => {
      const question = button.dataset.ask;
      assistant(question ? 'ask' : 'open', question ? { question } : {});
    });
  });

  // --- Numéro fictif : une feuille explique ce que ferait le vrai site -------------------------------------------
  const sheet = document.querySelector('[data-sheet]');
  const panel = sheet?.querySelector('.sheet-panel');
  let lastFocus = null;
  function openSheet() {
    lastFocus = document.activeElement;
    sheet.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
    panel.focus({ preventScroll: true });
    document.addEventListener('keydown', onKey);
  }
  function closeSheet(then) {
    sheet.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    const done = () => {
      sheet.hidden = true;
      if (typeof then === 'function') then();
      else lastFocus?.focus?.({ preventScroll: true });
    };
    if (reduceMotion.matches) done();
    else setTimeout(done, 240);
  }
  function onKey(event) {
    if (event.key === 'Escape') closeSheet();
    if (event.key === 'Tab') {
      const focusable = [...panel.querySelectorAll('button')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }
  if (sheet) {
    // Tous les liens d'appel, y compris ceux des réponses de l'assistant (dans la bulle, derrière son Shadow DOM).
    document.addEventListener('click', (event) => {
      const link = event.composedPath().find((node) => node instanceof HTMLAnchorElement && node.getAttribute('href')?.startsWith('tel:'));
      if (!link) return;
      event.preventDefault();
      openSheet();
    });
    sheet.querySelectorAll('[data-sheet-close]').forEach((node) => node.addEventListener('click', () => closeSheet()));
    sheet.querySelector('[data-callback]').addEventListener('click', () => closeSheet(() => assistant('callback')));
  }

  // --- Formulaire de devis : la demande arrive dans l'espace de l'artisan, comme celles de la bulle -------------
  const form = document.querySelector('#devis');
  if (form) {
    const error = form.querySelector('.form-error');
    const submit = form.querySelector('button[type="submit"]');
    const fail = (text, field) => {
      error.textContent = text;
      if (field) {
        field.setAttribute('aria-invalid', 'true');
        field.focus();
      }
    };
    form.addEventListener('input', (event) => event.target.removeAttribute?.('aria-invalid'));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      error.textContent = '';
      const fields = form.elements;
      if (!fields.name.value.trim()) return fail('Indiquez votre nom.', fields.name);
      const digits = fields.phone.value.replace(/\D/g, '');
      if (digits.length < 6) return fail('Indiquez un numéro de téléphone où vous joindre.', fields.phone);
      const need = form.querySelector('input[name="besoin"]:checked')?.value ?? 'Autre';
      const message = [`Devis · ${need} · ${fields.commune.value}`, fields.message.value.trim()].filter(Boolean).join('\n');
      submit.disabled = true;
      submit.textContent = 'Envoi…';
      try {
        const response = await fetch(form.dataset.endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ source: 'form', name: fields.name.value, phone: fields.phone.value, message, pageUrl: location.origin + location.pathname, website: fields.website.value }),
        });
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          if (body.error === 'invalid_phone') return fail('Ce numéro ne semble pas valable.', fields.phone);
          if (body.error === 'visitor_limit') return fail('Plusieurs demandes viennent déjà de partir. Réessayez dans un moment, ou appelez.');
          return fail('La demande n’est pas partie. Réessayez, ou appelez le 06 39 98 41 07.');
        }
        const name = fields.name.value.trim().split(/\s+/)[0];
        const done = document.createElement('div');
        done.className = 'quote-done';
        done.setAttribute('role', 'status');
        done.tabIndex = -1;
        const title = document.createElement('h3');
        title.textContent = `C’est envoyé, ${name}.`;
        const text = document.createElement('p');
        text.textContent = 'Quentin a reçu votre demande et vous rappelle au plus vite, souvent dans l’heure en journée.';
        done.append(title, text);
        form.replaceChildren(done);
        done.focus();
      } catch {
        fail('Pas de connexion pour le moment. Réessayez, ou appelez le 06 39 98 41 07.');
      } finally {
        if (submit.isConnected) {
          submit.disabled = false;
          submit.textContent = 'Envoyer ma demande';
        }
      }
    });
  }
})();
