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
  function popup(matched){
    if(typeof result.showModal!=='function'||result.open)return;
    const next=matched&&line+1<lines.length;
    action=next?'next':matched?'close':'retry';
    result.dataset.state=matched?'match':'retry';
    title.textContent=matched?'Cocok!':'Ayo coba lagi';badge.textContent=matched?'★':'↻';
    copy.textContent=next?'Bagus, Kei! Baca baris berikutnya.':matched?'Bagus, Kei! Kamu dapat bintang.':'Belum cocok. Baca lagi pelan-pelan.';
    close.textContent=next?'Baca baris berikutnya':matched?'Lanjut':'Coba lagi';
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
  }
  function listen(){
    if(!available||!auto.checked||!lines[line]||session)return;
    prepareAudio();
    let rec;
    try{
      rec=new Recognizer();rec.lang='id-ID';
      if('processLocally' in rec)rec.processLocally=false;
      rec.maxAlternatives=1;rec.continuous=false;rec.interimResults=false;
    } catch {write('Mikrofon belum tersedia. Kei tetap bisa latihan.');return;}
    const s={rec,target:lines[line],timer:null,didStart:false};session=s;sync();
    write('Menyiapkan mikrofon…');
    const timeout=()=>done(s,'Belum terdengar jelas. Tekan SPIN untuk mencoba lagi.','note',true);
    s.timer=window.setTimeout(timeout,35000);
    rec.onstart=()=>{
      if(session!==s)return;
      s.didStart=true;window.clearTimeout(s.timer);s.timer=window.setTimeout(timeout,mode==='cerita'||mode==='kalimat'?13000:9000);
      write(mode==='cerita'?'🎙️ Baca baris yang disorot, Kei.':'🎙️ Sedang mendengarkan. Ayo baca, Kei!');
    };
    rec.onresult=e=>{
      const top=e.results[e.resultIndex]?.[0], said=normalize(top?.transcript);
      if(matches(said,s.target))done(s,'✓ Cocok! Bagus, Kei.','match',true);
      else if(!said||!(top?.confidence>=.6))done(s,'Belum terdengar jelas. Coba baca pelan-pelan.','note',true);
      else done(s,'↻ Belum cocok. Ayo coba lagi.','retry',true);
    };
    rec.onnomatch=()=>done(s,'Belum terdengar jelas. Coba baca pelan-pelan.','note',true);
    rec.onend=()=>done(s,'Belum terdengar jelas. Tekan SPIN untuk mencoba lagi.');
    rec.onerror=e=>done(s,e.error==='not-allowed'||e.error==='service-not-allowed'?'Mikrofon belum diizinkan. Kei tetap bisa latihan tanpa suara.':e.error==='network'?'Layanan suara belum terhubung. Cek internet, ya.':e.error==='no-speech'?'Belum terdengar jelas. Coba baca pelan-pelan.':'Mikrofon belum bisa dipakai. Kei tetap bisa latihan.','note',true);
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
