// MUSIK — playlist bawaan + lagu dari perangkat (tersimpan di browser), shuffle, repeat, seek.
(() => {
  'use strict';

  /* Lagu bawaan: simpan file di folder music/ lalu tambahkan barisnya di sini. */
  const DEFAULT_TRACKS = [
    // { title: 'Judul Lagu', artist: 'Nama Artis', src: 'music/lagu.mp3' },
  ];

  const $ = s => document.querySelector(s);
  const audio = $('#site-audio');
  if (!audio) return;

  const KEY = 'mountainLog.music';
  const REPEAT = { all: '↻ ALL', one: '↻ 1', off: '↻ OFF' };
  const st = { uploads: [], volume: 0.35, shuffle: false, repeat: 'all', current: null, ...MLStore.json.get(KEY, {}) };
  let tracks = [], index = -1, objectUrl = null;

  const persist = () => MLStore.json.set(KEY, st);
  const say = msg => { $('#music-status').textContent = msg; };
  const fmt = s => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
  const hasSrc = () => !!audio.getAttribute('src');

  const buildTracks = () => {
    tracks = [...DEFAULT_TRACKS.map((t, i) => ({ ...t, id: `d${i}` })), ...st.uploads];
    index = tracks.findIndex(t => t.id === st.current);
  };

  const button = (text, cls, onClick) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = text;
    b.addEventListener('click', onClick);
    return b;
  };

  const render = () => {
    $('#music-title').textContent = tracks[index]?.title || 'Belum ada lagu';
    const list = $('#music-list');
    list.replaceChildren();
    if (!tracks.length) {
      const li = document.createElement('li');
      li.textContent = 'Tambahkan lagu dengan tombol di atas.';
      list.append(li);
    }
    tracks.forEach((t, i) => {
      const li = document.createElement('li');
      const play = button(`${i + 1}. ${t.title}`, 'track', () => load(i));
      if (i === index) play.setAttribute('aria-current', 'true');
      li.append(play);
      if (!t.src) li.append(button('✕', 'track-del', () => remove(t.id))); // hanya lagu unggahan
      list.append(li);
    });
    $('#music-shuffle').setAttribute('aria-pressed', st.shuffle);
    $('#music-repeat').textContent = REPEAT[st.repeat];
  };

  const load = async (i, autoplay = true) => {
    const t = tracks[i];
    if (!t) return;
    let src = t.src;
    if (!src) {
      const blob = await MLStore.getBlob(t.id).catch(() => null);
      if (!blob) return say('File lagu tidak ditemukan.');
      URL.revokeObjectURL(objectUrl);
      src = objectUrl = URL.createObjectURL(blob);
    }
    index = i; st.current = t.id; persist();
    audio.src = src;
    say('');
    render();
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist || 'TYARSS — The Mountain Log' });
    }
    if (autoplay) audio.play().catch(() => say('Tekan ▶ untuk memulai.'));
  };

  const step = dir => {
    if (!tracks.length) return;
    let i = (index + dir + tracks.length) % tracks.length;
    if (st.shuffle && tracks.length > 1) do { i = Math.floor(Math.random() * tracks.length); } while (i === index);
    load(i);
  };

  const toggle = () => {
    if (!tracks.length) return say('Tambahkan lagu dulu.');
    if (!hasSrc()) return load(Math.max(index, 0));
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
  };

  const remove = id => {
    const wasCurrent = tracks[index]?.id === id;
    st.uploads = st.uploads.filter(t => t.id !== id);
    MLStore.delBlob(id).catch(() => {});
    if (wasCurrent) { audio.pause(); audio.removeAttribute('src'); st.current = null; }
    buildTracks(); persist(); render();
  };

  /* Kontrol */
  $('#music-play').addEventListener('click', toggle);
  $('#dock-play').addEventListener('click', toggle);
  $('#music-prev').addEventListener('click', () => step(-1));
  $('#music-next').addEventListener('click', () => step(1));
  $('#music-shuffle').addEventListener('click', () => { st.shuffle = !st.shuffle; persist(); render(); });
  $('#music-repeat').addEventListener('click', () => {
    st.repeat = { all: 'one', one: 'off', off: 'all' }[st.repeat];
    persist(); render();
  });
  $('#music-volume').addEventListener('input', event => {
    st.volume = audio.volume = Number(event.target.value);
    persist();
  });
  $('#music-seek').addEventListener('input', event => {
    if (audio.duration) audio.currentTime = event.target.value / 1000 * audio.duration;
  });

  $('#music-upload').addEventListener('change', async event => {
    const files = Array.from(event.target.files).filter(f => f.type.startsWith('audio/'));
    event.target.value = '';
    const firstNew = tracks.length;
    for (const file of files) {
      const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      try {
        await MLStore.putBlob(id, file);
        st.uploads.push({ id, title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') });
      } catch { say('Gagal menyimpan lagu (penyimpanan penuh?).'); }
    }
    buildTracks(); persist(); render();
    if (files.length && !hasSrc()) load(firstNew);
  });

  /* Status pemutar */
  const syncButtons = () => {
    const icon = audio.paused ? '▶' : 'Ⅱ';
    $('#music-play').textContent = $('#dock-play').textContent = icon;
  };
  audio.addEventListener('play', syncButtons);
  audio.addEventListener('pause', syncButtons);
  audio.addEventListener('timeupdate', () => {
    $('#music-time').textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
    if (audio.duration) $('#music-seek').value = audio.currentTime / audio.duration * 1000;
  });
  audio.addEventListener('error', () => hasSrc() && say('Lagu tidak bisa diputar.'));
  audio.addEventListener('ended', () => {
    if (st.repeat === 'one') { audio.currentTime = 0; audio.play(); }
    else if (st.repeat === 'off' && !st.shuffle && index === tracks.length - 1) audio.currentTime = 0;
    else step(1);
  });

  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', toggle);
    navigator.mediaSession.setActionHandler('pause', toggle);
    navigator.mediaSession.setActionHandler('previoustrack', () => step(-1));
    navigator.mediaSession.setActionHandler('nexttrack', () => step(1));
  }

  audio.volume = st.volume;
  $('#music-volume').value = st.volume;
  buildTracks();
  render();
})();
