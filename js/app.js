/* Progressive enhancement, accessible navigation, WhatsApp booking, and live gallery. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const config = window.SALON_CONFIG || {};
  const $ = (selector) => document.querySelector(selector);
  const note = $('#notice');
  let timer;
  function notify(message) {
    note.textContent = message;
    clearTimeout(timer);
    timer = setTimeout(() => { note.textContent = ''; }, 8500);
  }
  const toggle = $('.menu-toggle');
  const nav = $('#main-nav');
  const mobile = matchMedia('(max-width:650px)');
  const menu = (open) => {
    nav.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };
  function updateMenu() { menu(!mobile.matches); }
  updateMenu();
  mobile.addEventListener('change', updateMenu);
  toggle.addEventListener('click', () => menu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (event) => { if (mobile.matches && event.target.closest('a')) menu(false); });
  nav.addEventListener('keydown', (event) => { if (event.key === 'Escape' && mobile.matches) { menu(false); toggle.focus(); } });

  const phone = String(config.whatsappNumber || '').replace(/[^0-9]/g, '');
  const validPhone = /^[1-9]\d{7,14}$/.test(phone);
  const salon = config.businessName || 'el salón';
  const whatsapp = (message) => validPhone ? 'https://wa.me/' + phone + '?text=' + encodeURIComponent(message) : '';
  const demoMessage = 'Este sitio es una demostración. Configura el número de WhatsApp en js/config.js para recibir citas.';
  document.querySelectorAll('[data-wa]').forEach(link => {
    link.href = whatsapp('¡Hola! Quisiera consultar disponibilidad en ' + salon + '.') || '#contacto';
    if (!validPhone) link.addEventListener('click', (event) => { event.preventDefault(); notify(demoMessage); });
    else { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
  });
  for (const link of document.querySelectorAll('[data-service]')) {
    link.addEventListener('click', (event) => {
      if ($('#service')) { $('#service').value = link.dataset.service; return; }
      event.preventDefault();
      const url = whatsapp('¡Hola! Quisiera consultar disponibilidad para ' + link.dataset.service + ' en ' + salon + '.');
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      else notify(demoMessage);
    });
  }
  function safeHttps(value) {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.toString() : ''; } catch { return ''; }
  }
  function revealLink(id, value) {
    const link = document.getElementById(id);
    const url = safeHttps(value);
    if (link && url) { link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.hidden = false; }
  }
  revealLink('instagram',config.instagram); revealLink('facebook',config.facebook);
  revealLink('tiktok',config.tiktok); revealLink('review-link',config.reviewsUrl);
  revealLink('map-link',config.mapUrl);
  const iframe = $('#map-embed');
  if (iframe && safeHttps(config.mapEmbedUrl)) {
    const map = new URL(config.mapEmbedUrl);
    if (['www.google.com','maps.google.com'].includes(map.hostname) && map.pathname.startsWith('/maps/embed')) { iframe.src = map.href; iframe.hidden = false; }
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.email || '')) {
    const link = $('#email-link'); link.href = 'mailto:' + config.email; link.textContent = config.email; link.hidden = false;
  }
  if (config.demo === false) $('#demo-note')?.setAttribute('hidden','');
  $('#year').textContent = String(new Date().getFullYear());

  const form = $('#booking-form');
  if (form) {
    const date = $('#date');
    const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const getPart = type => parts.find(part => part.type === type).value;
    const today = getPart('year') + '-' + getPart('month') + '-' + getPart('day');
    date.min = today;
    form.addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(form);
      const message = ['¡Hola, ' + salon + '!', 'Quisiera solicitar una cita:', 'Nombre: ' + data.get('customer'), 'Servicio: ' + data.get('service'), 'Fecha preferida: ' + data.get('date'), 'Horario: ' + data.get('time'), 'Especialista: ' + data.get('specialist'), '¿Podrían confirmar disponibilidad?'].join('\n');
      const url = whatsapp(message);
      if (url) {
        $('#form-status').textContent = 'Abriendo WhatsApp. La cita queda pendiente de confirmación.';
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        $('#form-status').textContent = 'Demostración: solicitud preparada. No se ha enviado ni reservado ninguna cita. Configura WhatsApp antes de publicar.';
      }
    });
  }
  if (config.enableLiveGallery) {
    const gallery = $('#gallery'); let prev = '';
    async function refreshGallery() {
      try {
        const res = await fetch('./api/gallery', {cache:'no-store',headers:{Accept:'application/json'}});
        if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return false;
        const items = await res.json(); if (!Array.isArray(items)) return false;
        const valid = items.filter(item => typeof item.id === 'string' && /^[a-f0-9-]{36}$/.test(item.id) && typeof item.alt === 'string' && /^\/uploads\/[a-f0-9-]+\.(jpg|png|webp)$/.test(item.url));
        const signature = JSON.stringify(valid);
        if (signature === prev) return true;
        prev = signature;
        gallery.querySelectorAll('[data-upload]').forEach(el => el.remove());
        for (const item of valid) {
          const figure = document.createElement('figure'); figure.className='gallery-item'; figure.dataset.upload=item.id;
          const img = document.createElement('img'); img.src=item.url; img.alt=item.alt; img.loading='lazy'; img.decoding='async'; img.width=512; img.height=512;
          const caption=document.createElement('figcaption'); caption.textContent=item.caption || item.alt;
          figure.append(img,caption); gallery.append(figure);
        }
        $('#gallery-status').textContent = valid.length ? 'Galería actualizada. ' + valid.length + ' fotos adicionales.' : '';
        return true;
      } catch { return false; } // GitHub Pages: static gallery remains usable.
    }
    refreshGallery().then(enabled => { if (enabled) setInterval(refreshGallery, 10000); });
  }
})();
