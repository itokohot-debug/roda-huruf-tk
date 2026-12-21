(() => {
  'use strict';
  const mode = document.body.dataset.mode;
  if (!mode) return;
  const $ = id => document.getElementById(id);
  const box=$('mic-practice'), auto=$('mic-auto'), sound=$('win-sound'), stop=$('mic-stop'), spin=$('spin'), status=$('mic-status');
  const result=$('mic-result'), title=$('mic-result-title'), copy=$('mic-result-text'), badge=$('mic-result-icon'), close=$('mic-result-close');
  const prefKey={mic:'ayo-baca-kei:mic-auto:v1',sound:'ayo-baca-kei:win-sound:v1'};
  function restore(input,key){
    try{input.checked=window.localStorage.getItem(key)!=='0';}catch{}
  }
  function remember(input,key){
    try{window.localStorage.setItem(key,input.checked?'1':'0');}catch{}
  }
  restore(auto,prefKey.mic);restore(sound,prefKey.sound);
  const dismiss=$('mic-result-dismiss');
  const Recognizer=window.SpeechRecognition || window.webkitSpeechRecognition;
  const available=window.isSecureContext && typeof Recognizer==='function';
  const name={
    a:['a','ah'], b:['b','be'], c:['c','ce'], d:['d','de'], e:['e','eh'], f:['f','ef'], g:['g','ge'], h:['h','ha'],
    i:['i','ih'], j:['j','je'], k:['k','ka'], l:['l','el'], m:['m','em'], n:['n','en'], o:['o','oh'], p:['p','pe'],
    q:['q','ki','qi'], r:['r','er'], s:['s','es'], t:['t','te'], u:['u','uh'], v:['v','fe','ve'],
    w:['w','we'], x:['x','eks'], y:['y','ye'], z:['z','zet','zed']
  };
  const numbers=['nol','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan'];
  let lines=[], line=0, session=null, action='', audio;
  const write=(s,k='note')=>{status.textContent=s;status.dataset.state=k;};
  const normalize=t=>String(t??'').normalize('NFC').toLocaleLowerCase('id-ID').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\b[0-9]\b/g,n=>numbers[n]).replace(/\s+/g,' ').trim();
  function matches(text,target){
    const said=normalize(text), need=normalize(target);
    if(!said||!need)return false;
    if(mode==='huruf')return (name[need]??[need]).includes(said);
    if(mode==='vokal'){
      const seq=need.split(' '), heard=said.split(' ');
      return seq.join('')===heard.join('') || (seq.length===heard.length && seq.every((x,i)=>(name[x]??[x]).includes(heard[i])));
    }
    return need===said || (['kata','suku-kata'].includes(mode) && need.replaceAll(' ','')===said.replaceAll(' ',''));
  }
  function prepareAudio(){
    if(!sound.checked)return;
    try{
      const A=window.AudioContext||window.webkitAudioContext;
      if(!audio&&A)audio=new A();
      if(audio?.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function chime(){
    if(!sound.checked||audio?.state!=='running')return;
    try{
      const t=audio.currentTime;
      [523.25,659.25,783.99].forEach((f,i)=>{
        const start=t+i*.08, osc=audio.createOscillator(), g=audio.createGain();
        osc.type='sine';osc.frequency.value=f;g.gain.setValueAtTime(.001,start);
        g.gain.exponentialRampToValueAtTime(.095,start+.025);g.gain.exponentialRampToValueAtTime(.001,start+.2);
        osc.connect(g);g.connect(audio.destination);osc.start(start);osc.stop(start+.21);
        osc.onended=()=>{osc.disconnect();g.disconnect();};
      });
    }catch{}
  }
  function sync(){
    stop.hidden=!session;spin.disabled=!!session;
    const active=auto.checked&&available&&lines[line];
    document.querySelectorAll('.story-line').forEach((e,i)=>{
      e.classList.toggle('is-done',auto.checked&&i<line);
      if(active&&i===line)e.setAttribute('aria-current','true');else e.removeAttribute('aria-current');
    });
  }
  function popup(matched,unclear=false){
    if(typeof result.showModal!=='function'||result.open)return;
    const next=matched&&line+1<lines.length;
    action=next?'next':matched?'close':'retry';
    result.dataset.state=matched?'match':'retry';
    title.textContent=matched?'Cocok!':unclear?'Belum terdengar jelas':'Belum bisa dicocokkan';badge.textContent=matched?'★':'↻';
    copy.textContent=next?'Bagus, Kei! Baca baris berikutnya.':matched?'Bagus, Kei! Kamu dapat bintang.':unclear?'Coba baca kartu ini lagi saat mikrofon siap.':'Pengenal suara belum memastikan bacaanmu. Yuk, coba kartu ini lagi.';
    close.textContent=next?'Baca baris berikutnya':matched?'Lanjut':'Ulangi bacaan';
    if(dismiss)dismiss.hidden=matched;
    result.showModal();
  }
  function done(s,text,kind='note',abort=false){
    if(session!==s)return;
    session=null;window.clearTimeout(s.timer);
    if(abort)try{s.rec.abort();}catch{}
    write(text,kind);
    sync();
    if(kind==='match'){chime();popup(true);}
    if(kind==='retry')popup(false);
    if(kind==='unclear')popup(false,true);
  }
  function listen(){
    if(!available||!auto.checked||!lines[line]||session)return;
    prepareAudio();
    let rec;
    try{
      rec=new Recognizer();rec.lang='id-ID';
      if('processLocally' in rec)rec.processLocally=false;
      rec.maxAlternatives=5;rec.continuous=false;rec.interimResults=false;
    } catch {write('Mikrofon belum tersedia. Kei tetap bisa latihan.');return;}
    const s={rec,target:lines[line],timer:null};session=s;sync();
    const longRead=mode==='cerita'||mode==='kalimat';
    const unclear=()=>done(s,'Belum terdengar jelas. Bacaan ini bisa diulang.','unclear',true);
    const wait=(fn,ms)=>{window.clearTimeout(s.timer);s.timer=window.setTimeout(fn,ms);};
    let audioReady=false;
    const readyToRead=()=>{
      if(session!==s||audioReady)return;
      audioReady=true;
      wait(unclear,longRead?23000:17000);
      write(mode==='cerita'?'🎙️ Siap. Baca baris yang disorot, Kei.':'🎙️ Siap. Ayo baca, Kei!');
    };
    write('Menyiapkan mikrofon…');
    wait(()=>done(s,'Mikrofon belum siap. Cek izin mikrofon atau koneksi internet.','note',true),35000);
    rec.onstart=()=>{
      if(session!==s)return;
      // Some browser versions signal service start before they can hear audio.
      if(!audioReady)wait(readyToRead,1000);
    };
    rec.onaudiostart=readyToRead;
    rec.onspeechstart=()=>{
      if(session!==s)return;
      readyToRead();
      wait(unclear,longRead?22000:14000);
      write('🎙️ Sedang mendengarkan…');
    };
    rec.onresult=e=>{
      if(session!==s)return;
      const alternatives=e.results[e.resultIndex];
      if(!alternatives||!alternatives.isFinal)return;
      // Browser confidence is not a grade. An exact alternative can be right
      // even when a different spelling is the browser's first suggestion.
      const heard=Array.from(alternatives,alt=>normalize(alt?.transcript)).filter(Boolean);
      if(heard.some(text=>matches(text,s.target)))done(s,'✓ Cocok! Bagus, Kei.','match',true);
      else if(!heard.length)unclear();
      else done(s,'↻ Suara terbaca, tapi belum bisa dicocokkan. Coba lagi di kartu yang sama.','retry',true);
    };
    rec.onnomatch=unclear;
    rec.onend=unclear;
    rec.onerror=e=>{
      if(e.error==='no-speech'){unclear();return;}
      const message=e.error==='not-allowed'||e.error==='service-not-allowed'?'Mikrofon belum diizinkan. Kei tetap bisa latihan tanpa suara.':
        e.error==='audio-capture'?'Mikrofon tidak terbaca. Pilih mikrofon yang aktif di pengaturan browser.':
        e.error==='network'?'Layanan suara belum terhubung. Cek internet, ya.':'Mikrofon belum bisa dipakai. Kei tetap bisa latihan.';
      done(s,message,'note',true);
    };
    try{rec.start();}catch{done(s,'Mikrofon belum bisa dimulai. Kei tetap bisa latihan.','note',true);}
  }
  function ready(){
    return !available?'Browser ini belum mendukung cek suara. SPIN tetap bisa dipakai.':
      auto.checked?'Tekan SPIN untuk mulai.':'Mikrofon mati. Kei tetap bisa membaca tanpa suara.';
  }
  result.querySelector('form').addEventListener('submit',e=>{
    if(action==='close'||!auto.checked)return;
    e.preventDefault();const task=action;result.close();
    if(task==='next')line++;
    sync();listen();
  });
  if(dismiss)dismiss.addEventListener('click',()=>result.close());
  result.addEventListener('close',()=>{if(!spin.disabled)spin.focus();});
  window.addEventListener('kei:spin-read',event=>{lines=event.detail.lines;line=0;write(ready());sync();listen();});
  window.addEventListener('kei:reset-card',()=>{lines=[];line=0;if(session)done(session,ready(),'note',true);else write(ready());sync();});
  window.addEventListener('pagehide',()=>{if(session)done(session,'Mikrofon dihentikan.','note',true);});
  stop.addEventListener('click',()=>{if(session)done(session,'Mikrofon dihentikan.','note',true);spin.focus();});
  function reflectMic(){
    if(!auto.checked&&session)done(session,ready(),'note',true);else write(ready());
    sync();
  }
  auto.addEventListener('change',()=>{remember(auto,prefKey.mic);reflectMic();});
  sound.addEventListener('change',()=>remember(sound,prefKey.sound));
  function refreshPrefs(){
    const wasEnabled=auto.checked;
    restore(auto,prefKey.mic);restore(sound,prefKey.sound);
    if(auto.checked!==wasEnabled)reflectMic();
  }
  window.addEventListener('pageshow',refreshPrefs);
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key===prefKey.mic||e.key===prefKey.sound)refreshPrefs();
  });
  box.hidden=!available;status.hidden=false;write(ready());sync();
})();

