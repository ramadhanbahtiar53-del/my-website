// STORAGE — localStorage (teks/pengaturan) + IndexedDB (foto & lagu, ukuran besar)
window.MLStore = (() => {
  const STORE = 'blobs';
  let dbPromise;
  const open = () => dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open('mountain-log', 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const run = (mode, fn) => open().then(db => new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
  const json = {
    get: (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set: (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
    remove: key => { try { localStorage.removeItem(key); } catch {} }
  };
  return {
    json,
    putBlob: (id, blob) => run('readwrite', s => s.put(blob, id)),
    getBlob: id => run('readonly', s => s.get(id)),
    delBlob: id => run('readwrite', s => s.delete(id))
  };
})();
