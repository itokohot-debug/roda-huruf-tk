(() => {
  'use strict';
  if (document.body.dataset.mode !== 'kata') return;
  const box = document.getElementById('mic-practice');
  const button = document.getElementById('mic-check');
  const status = document.getElementById('mic-status');
  const install = document.getElementById('mic-prepare');
  const lang = 'id-ID';
  const recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
  const opts = { langs: [lang], processLocally: true };
  let word = '', current = null, installing = false, availability;
  const message = (text, state = 'note') => { status.textContent = text; status.dataset.state = state; };
  const normal = text => String(text ?? '').normalize('NFC').toLocaleLowerCase('id-ID').trim().replace(/[.!?,…]+$/u, '').trim();
  function update() {
    button.disabled = availability !== 'available' || !word || !!current;
    install.hidden = !['downloadable','downloading'].includes(availability);
    install.disabled = installing || availability === 'downloading';
    install.textContent = installing || availability === 'downloading' ? 'Sedang menyiapkan…' : 'Siapkan bahasa Indonesia';
  }
  const readyText = () => word ? 'Ketuk Cek bacaan, lalu baca katanya dengan utuh.' : 'Tekan SPIN KATA dulu untuk mengambil kartu.';
  async function check() {
    try {
      if (!window.isSecureContext || !recognizer || typeof recognizer.available !== 'function' ||
          !('processLocally' in recognizer.prototype)) throw new Error('No local speech');
      availability = await recognizer.available(opts);
      if (availability === 'available') message(readyText());
      else if (availability === 'downloadable' && typeof recognizer.install === 'function') message('Unduh paket bahasa Indonesia satu kali agar pengecekan bisa dilakukan di HP ini.');
      else if (availability === 'downloading') message('Paket bahasa sedang disiapkan. Buka ulang halaman setelah unduhan selesai.');
      else throw new Error('Indonesian local speech unavailable');
    } catch {
      availability = 'unavailable';
      message('Pengenalan suara bahasa Indonesia di HP ini belum tersedia. Kei tetap bisa bermain SPIN tanpa mikrofon.');
    }
    update();
  }
  install.addEventListener('click', async () => {
    if (installing || availability !== 'downloadable') return;
    installing = true; update();
    let worked = false;
    try { worked = await recognizer.install(opts); } catch {}
    installing = false;
    await check();
    if (!worked && availability === 'downloadable') message('Paket bahasa belum terpasang. Coba lagi atau lanjutkan latihan tanpa mikrofon.');
    update();
  });
  const finish = (session, text, state, abort = false) => {
    if (current !== session) return;
    current = null;
    window.clearTimeout(session.timer);
    if (abort) { try { session.rec.abort(); } catch {} }
    message(text, state);
    update();
  };
  window.addEventListener('kei:word', ev => {
    const next = ev.detail;
    if (next === word) return;
    word = next;
    if (current) finish(current, readyText(), 'note', true);
    else if (availability === 'available') message(readyText());
    update();
  });
  window.addEventListener('pagehide', () => {
    if (current) finish(current, readyText(), 'note', true);
  });
  button.addEventListener('click', () => {
    if (button.disabled || !word || current || availability !== 'available') return;
    let rec;
    try {
      rec = new recognizer();
      rec.lang = lang;
      rec.processLocally = true;
      if (rec.processLocally !== true) throw new Error('Local processing not enforced');
      rec.maxAlternatives = 1;
      rec.continuous = false;
      rec.interimResults = false;
    } catch {
      availability = 'unavailable'; message('Mikrofon lokal tidak tersedia. Lanjutkan tanpa mikrofon.'); update(); return;
    }
    const session = { rec, target: word, timer: null };
    current = session; update();
    message('Menyiapkan mikrofon…');
    rec.onstart = () => { if (current === session) message('🎙️ Sedang mendengarkan. Baca katanya, Kei!'); };
    rec.onresult = event => {
      const best = event.results[event.resultIndex]?.[0];
      const heard = normal(best?.transcript);
      if (!heard) finish(session, 'Belum terdengar jelas. Coba lagi, ya.', 'note', true);
      else if (heard === session.target) finish(session, '✓ Cocok! Bagus, Kei.', 'match', true);
      else if (!(best.confidence >= 0.6)) finish(session, 'Belum terdengar jelas. Coba lagi, ya.', 'note', true);
      else finish(session, '↻ Belum cocok. Coba baca lagi pelan-pelan.', 'retry', true);
    };
    rec.onnomatch = () => finish(session, 'Belum terdengar jelas. Coba lagi, ya.', 'note', true);
    rec.onend = () => finish(session, 'Belum terdengar jelas. Coba lagi, ya.', 'note');
    rec.onerror = e => {
      const text = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Mikrofon belum diizinkan. Izinkan di pengaturan situs kalau mau mencoba.' :
        e.error === 'audio-capture' ? 'Mikrofon tidak tersedia. Kei tetap bisa latihan tanpa mikrofon.' :
        e.error === 'no-speech' ? 'Belum terdengar jelas. Coba lagi, ya.' : 'Pengecekan suara lokal belum bisa dipakai. Kei tetap bisa latihan SPIN.';
      finish(session, text, 'note', true);
    };
    session.timer = window.setTimeout(() => finish(session, 'Belum terdengar jelas. Ketuk Cek bacaan untuk mencoba lagi.', 'note', true), 9000);
    try { rec.start(); } catch { finish(session, 'Mikrofon belum bisa dimulai. Kei tetap bisa latihan SPIN.', 'note', true); }
  });
  box.hidden = false;
  check();
})();