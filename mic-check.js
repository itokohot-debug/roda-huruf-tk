(() => {
  'use strict';
  if (document.body.dataset.mode !== 'kata') return;
  const box = document.getElementById('mic-practice');
  const auto = document.getElementById('mic-auto');
  const stop = document.getElementById('mic-stop');
  const spin = document.getElementById('spin');
  const status = document.getElementById('mic-status');
  const lang = 'id-ID';
  const recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
  const available = window.isSecureContext && typeof recognizer === 'function';
  let word = '', current = null;
  const message = (text, state = 'note') => { status.textContent = text; status.dataset.state = state; };
  const normal = text => String(text ?? '').normalize('NFC').toLocaleLowerCase('id-ID').trim().replace(/[.!?,…]+$/u, '').trim();
  function update() {
    stop.hidden = !current;
    spin.disabled = !!current;
  }
  const readyText = () => auto.checked ? 'Tekan SPIN KATA untuk memilih kata dan mulai mendengarkan.' : 'Mikrofon otomatis mati. Kei bisa tetap baca tanpa mikrofon.';
  const result = document.getElementById('mic-result');
  const resultTitle = document.getElementById('mic-result-title');
  const resultText = document.getElementById('mic-result-text');
  const resultIcon = document.getElementById('mic-result-icon');
  const resultClose = document.getElementById('mic-result-close');
  result.addEventListener('close', () => {
    spin.focus();
  });
  function showResult(state) {
    if ((state !== 'match' && state !== 'retry') || typeof result.showModal !== 'function' || result.open) return;
    const matched = state === 'match';
    result.dataset.state = state;
    resultIcon.textContent = matched ? '✓' : '↻';
    resultTitle.textContent = matched ? 'Cocok!' : 'Ayo coba lagi';
    resultText.textContent = matched ? 'Bagus, Kei! Siap baca kata berikutnya?' : 'Belum cocok. Baca katanya sekali lagi, pelan-pelan.';
    resultClose.textContent = matched || !auto.checked ? 'Lanjut' : 'Coba lagi';
    result.showModal();
  }
  const finish = (session, text, state, abort = false) => {
    if (current !== session) return;
    current = null;
    window.clearTimeout(session.timer);
    if (abort) { try { session.rec.abort(); } catch {} }
    message(text, state);
    update();
    showResult(state);
  };
  window.addEventListener('kei:word', ev => {
    const next = ev.detail;
    if (next === word) return;
    word = next;
    if (current) finish(current, readyText(), 'note', true);
    else if (available) message(readyText());
    update();
  });
  window.addEventListener('pagehide', () => {
    if (current) finish(current, readyText(), 'note', true);
  });
  function listen() {
    if (!auto.checked || !word || current || !available) return;
    let rec;
    try {
      rec = new recognizer();
      rec.lang = lang;
      if ('processLocally' in rec) rec.processLocally = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      rec.interimResults = false;
    } catch {
      message('Pengenal suara tidak bisa dibuka. Lanjutkan latihan tanpa mikrofon.'); update(); return;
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
        e.error === 'no-speech' ? 'Belum terdengar jelas. Coba lagi, ya.' : e.error === 'network' ? 'Layanan suara belum terhubung. Cek internet atau lanjutkan latihan tanpa mikrofon.' :
        'Pengecekan suara belum bisa dipakai. Kei tetap bisa latihan SPIN.';
      finish(session, text, 'note', true);
    };
    session.timer = window.setTimeout(() => finish(session, 'Belum terdengar jelas. Tekan SPIN untuk mencoba kata berikutnya.', 'note', true), 9000);
    try { rec.start(); } catch { finish(session, 'Mikrofon belum bisa dimulai. Kei tetap bisa latihan SPIN.', 'note', true); }
  }
  window.addEventListener('kei:spin-word', listen);
  stop.addEventListener('click', () => {
    if (current) finish(current, 'Mikrofon dihentikan.', 'note', true);
    spin.focus();
  });
  auto.addEventListener('change', () => {
    if (current && !auto.checked) finish(current, readyText(), 'note', true);
    else message(readyText());
  });
  result.querySelector('form').addEventListener('submit', event => {
    if (result.dataset.state !== 'retry' || !auto.checked) return;
    event.preventDefault();
    result.close();
    listen();
  });
  box.hidden = !available;
  status.hidden = false;
  message(available ? readyText() : 'Browser ini tidak mendukung cek suara. Coba di Chrome atau lanjutkan latihan tanpa mikrofon.');
  update();
})();