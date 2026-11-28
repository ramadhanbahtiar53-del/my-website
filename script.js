// THE MOUNTAIN LOG — vanilla JavaScript
(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /* ---------- Menu mobile ---------- */
  function initMenu() {
    const toggle = $('.menu-toggle');
    const nav = $('#main-nav');
    if (!toggle || !nav) return;

    const setOpen = isOpen => {
      nav.classList.toggle('open', isOpen);
      toggle.setAttribute('aria-expanded', String(isOpen));
    };

    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    $$('a', nav).forEach(link => link.addEventListener('click', () => setOpen(false)));
  }

  /* ---------- Toast sambutan ---------- */
  function initToast() {
    const toast = $('#toast');
    if (!toast) return;

    window.addEventListener('load', () => {
      toast.classList.add('show');
      window.setTimeout(() => toast.classList.remove('show'), 3200);
    });
  }

  /* ---------- Animasi muncul saat di-scroll ---------- */
  function initReveal() {
    const items = $$('.trail-card, .gallery-item, .achievement');
    if (!items.length || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('is-visible');
        observer.unobserve(el);
        // Lepas class setelah animasi selesai agar efek hover kartu normal kembali.
        window.setTimeout(() => el.classList.remove('reveal', 'is-visible'), 700);
      });
    }, { threshold: 0.1 });

    items.forEach(item => {
      item.classList.add('reveal');
      observer.observe(item);
    });
  }

  /* ---------- Lightbox galeri ---------- */
  function initLightbox() {
    const grid = $('.gallery-grid');
    const dialog = $('#lightbox');
    if (!grid || !dialog || typeof dialog.showModal !== 'function') return;

    const image = $('#lightbox-img');
    const caption = $('#lightbox-caption');
    let index = 0;

    const photos = () => $$('.gallery-item', grid);

    const show = newIndex => {
      const list = photos();
      if (!list.length) return;
      index = (newIndex + list.length) % list.length; // berputar di kedua arah
      const img = $('img', list[index]);
      const cap = $('figcaption', list[index]);
      image.src = img.currentSrc || img.src;
      image.alt = img.alt;
      caption.textContent = cap ? cap.textContent : '';
    };

    grid.addEventListener('click', event => {
      const img = event.target.closest('.gallery-item img');
      if (!img) return;
      show(photos().indexOf(img.closest('.gallery-item')));
      dialog.showModal();
    });

    $('.lb-close', dialog).addEventListener('click', () => dialog.close());
    $('.lb-prev', dialog).addEventListener('click', () => show(index - 1));
    $('.lb-next', dialog).addEventListener('click', () => show(index + 1));

    // Klik area gelap di luar foto menutup lightbox.
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') show(index - 1);
      if (event.key === 'ArrowRight') show(index + 1);
    });
  }

  /* ---------- Unggah foto (pratinjau sementara di browser) ---------- */
  function initUploader() {
    const input = $('#image-upload');
    const grid = $('.gallery-grid');
    if (!input || !grid) return;

    const toAltText = fileName => fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');

    const createFigure = file => {
      const url = URL.createObjectURL(file);

      const figure = document.createElement('figure');
      figure.className = 'gallery-item uploaded';

      const img = document.createElement('img');
      img.src = url;
      img.alt = toAltText(file.name);
      img.loading = 'lazy';

      const caption = document.createElement('figcaption');
      caption.textContent = `YOUR MEMORY / ${file.name}`;

      const remove = document.createElement('button');
      remove.className = 'remove-photo';
      remove.type = 'button';
      remove.textContent = 'REMOVE PHOTO';
      remove.addEventListener('click', () => {
        URL.revokeObjectURL(url);
        figure.remove();
      });

      figure.append(img, caption, remove);
      return figure;
    };

    input.addEventListener('change', event => {
      Array.from(event.target.files || [])
        .filter(file => file.type.startsWith('image/'))
        .forEach(file => grid.appendChild(createFigure(file)));

      input.value = ''; // izinkan memilih file yang sama lagi
    });
  }

  initMenu();
  initToast();
  initReveal();
  initLightbox();
  initUploader();
})();
