// EDITOR — teks, foto profil, dan foto Trail Records. Tersimpan otomatis di browser ini.
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const KEY = 'mountainLog.v2';
  const state = { texts: {}, photos: {}, ...MLStore.json.get(KEY, {}) };
  const urls = {};
  let timer;

  const save = () => MLStore.json.set(KEY, state);
  const saveSoon = () => { clearTimeout(timer); timer = setTimeout(save, 400); };
  const notify = msg => {
    const toast = $('#toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2400);
  };

  /* ---------- Teks ---------- */
  const TEXT = 'h1,h2,h3,p,figcaption,.stat strong,.stat span,.trail-number,.trail-tags span,.badge-code,.unlocked,.locked-label,.brand,.hero-bottom span,footer span,.photo-stamp,.bio-table span,.bio-table strong,.eyebrow,.section-label span,.pixel-button';

  const clean = html => { // buang script & atribut berbahaya dari data tersimpan
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    $$('script,style,iframe,object,embed,link', tpl.content).forEach(n => n.remove());
    $$('*', tpl.content).forEach(n => Array.from(n.attributes)
      .forEach(a => /^(on|href$|src$)/i.test(a.name) && n.removeAttribute(a.name)));
    return tpl.innerHTML;
  };

  // Kunci teks = urutan elemen di halaman. Jika index.html diubah susunannya, tekan RESET.
  $$(TEXT).filter(el => !el.closest('.dock, #lightbox')).forEach((el, i) => {
    el.dataset.key = `t${i}`;
    if (state.texts[el.dataset.key] != null) el.innerHTML = clean(state.texts[el.dataset.key]);
  });

  document.addEventListener('input', event => {
    const el = event.target.closest?.('[data-key]');
    if (!el) return;
    state.texts[el.dataset.key] = el.innerHTML;
    saveSoon();
  });
  document.addEventListener('keydown', event => { // Enter hanya untuk paragraf
    if (event.key === 'Enter' && event.target.matches?.('[data-key]:not(p)')) event.preventDefault();
  });
  document.addEventListener('paste', event => { // tempel sebagai teks polos
    if (!event.target.closest?.('[data-key][contenteditable="true"]')) return;
    event.preventDefault();
    document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
  });
  document.addEventListener('click', event => { // tautan tidak berpindah saat mengedit
    if (document.body.classList.contains('editing') && event.target.closest('a[data-key]')) event.preventDefault();
  });

  /* ---------- Foto (slot: profil & tiap trail card) ---------- */
  const slotImg = slot => {
    let img = $('img', slot);
    if (!img) { img = new Image(); img.alt = ''; slot.prepend(img); } // mis. Gunung Sumbing belum punya foto
    return img;
  };

  const applyPhoto = async slot => {
    const id = slot.dataset.slot, img = slotImg(slot), p = state.photos[id];
    img.dataset.orig ??= img.getAttribute('src') || '';
    img.dataset.def ??= getComputedStyle(img).objectPosition;
    let src = p?.hidden ? '' : img.dataset.orig;
    if (p?.blob && !p.hidden) {
      const blob = await MLStore.getBlob(p.blob).catch(() => null);
      if (blob) { URL.revokeObjectURL(urls[id]); src = urls[id] = URL.createObjectURL(blob); }
    }
    if (src) img.src = src; else img.removeAttribute('src');
    img.hidden = !src;
    const { x = 50, y = 50, zoom = 1 } = p || {};
    img.style.objectPosition = p ? `${x}% ${y}%` : '';
    img.style.transformOrigin = `${x}% ${y}%`;
    img.style.transform = zoom > 1 ? `scale(${zoom})` : '';
  };

  const shrink = async (file, max = 1400) => { // kecilkan foto agar hemat penyimpanan
    const bmp = await createImageBitmap(file);
    const r = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * r);
    canvas.height = Math.round(bmp.height * r);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  };

  /* Dialog edit foto */
  const dlg = $('#photo-dialog'), pv = $('#photo-preview-img');
  const ctl = { zoom: $('#photo-zoom'), x: $('#photo-x'), y: $('#photo-y') };
  let slot = null, d = null;

  const draw = () => {
    pv.hidden = d.hidden || !d.src;
    if (d.src) pv.src = d.src;
    pv.style.objectPosition = pv.style.transformOrigin = `${d.x}% ${d.y}%`;
    pv.style.transform = `scale(${d.zoom})`;
    Object.keys(ctl).forEach(k => { ctl[k].value = d[k]; });
  };

  const draft = (img, p = {}) => {
    const def = img.dataset.def.split(' ').map(parseFloat);
    return { blob: p.blob || null, file: null, reset: false, hidden: !!p.hidden,
      src: img.getAttribute('src') || img.dataset.orig,
      x: p.x ?? def[0] ?? 50, y: p.y ?? def[1] ?? 50, zoom: p.zoom ?? 1 };
  };

  const openEditor = target => {
    slot = target;
    d = draft(slotImg(slot), state.photos[slot.dataset.slot]);
    draw();
    dlg.showModal();
  };

  Object.keys(ctl).forEach(k => ctl[k].addEventListener('input', () => { d[k] = Number(ctl[k].value); draw(); }));

  $('#photo-file').addEventListener('change', async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      d.file = await shrink(file);
      d.src = URL.createObjectURL(d.file);
      d.hidden = false; d.reset = false;
      draw();
    } catch { notify('FILE BUKAN FOTO YANG VALID'); }
  });
  $('#photo-remove').addEventListener('click', () => { d.hidden = true; draw(); });
  $('#photo-restore').addEventListener('click', () => {
    const img = slotImg(slot);
    d = { ...draft(img), reset: true, src: img.dataset.orig, x: draft(img).x, y: draft(img).y };
    const def = img.dataset.def.split(' ').map(parseFloat);
    Object.assign(d, { x: def[0] ?? 50, y: def[1] ?? 50, zoom: 1, blob: null });
    draw();
  });
  $('#photo-cancel').addEventListener('click', () => dlg.close());

  $('#photo-save').addEventListener('click', async () => {
    const id = slot.dataset.slot, old = state.photos[id]?.blob;
    try {
      if (d.reset) {
        delete state.photos[id];
        if (old) MLStore.delBlob(old);
      } else {
        let blob = d.blob;
        if (d.file) {
          blob = `p-${Date.now()}`;
          await MLStore.putBlob(blob, d.file);
          if (old) MLStore.delBlob(old);
        }
        state.photos[id] = { blob, hidden: d.hidden, x: d.x, y: d.y, zoom: d.zoom };
      }
      save();
      await applyPhoto(slot);
      dlg.close();
      notify('FOTO TERSIMPAN');
    } catch { notify('GAGAL MENYIMPAN FOTO'); }
  });

  /* ---------- Mode edit ---------- */
  const setEditing = on => {
    document.body.classList.toggle('editing', on);
    $$('[data-key]').forEach(el => { el.contentEditable = on; el.spellcheck = on; });
    $$('[data-slot]').forEach(s => {
      $('.slot-edit', s)?.remove();
      if (!on) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot-edit';
      btn.textContent = '✎ EDIT FOTO';
      btn.addEventListener('click', () => openEditor(s));
      s.append(btn);
    });
    $('#edit-mode').textContent = on ? '✓ SELESAI EDIT' : '✎ AKTIFKAN EDIT';
  };
  $('#edit-mode').addEventListener('click', () => setEditing(!document.body.classList.contains('editing')));

  $('#reset-edits').addEventListener('click', async () => {
    if (!confirm('Hapus semua perubahan teks dan foto yang tersimpan?')) return;
    await Promise.all(Object.values(state.photos).map(p => p.blob && MLStore.delBlob(p.blob).catch(() => {})));
    MLStore.json.remove(KEY);
    location.reload();
  });

  $$('[data-slot]').forEach(applyPhoto);

  /* ---------- Dock (tab Edit / Musik) ---------- */
  const body = $('.dock-body');
  const openTab = name => {
    body.hidden = !name;
    $$('.dock-tab').forEach(t => t.setAttribute('aria-selected', t.dataset.tab === name));
    $$('.dock-pane').forEach(p => { p.hidden = p.id !== `pane-${name}`; });
    $('#dock-toggle').textContent = name ? '−' : '+';
  };
  $$('.dock-tab').forEach(t => t.addEventListener('click', () =>
    openTab(!body.hidden && t.getAttribute('aria-selected') === 'true' ? null : t.dataset.tab)));
  $('#dock-toggle').addEventListener('click', () => openTab(body.hidden ? 'edit' : null));
})();
