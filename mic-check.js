(() => {
  'use strict';
  const mode = document.body.dataset.mode;
  if (!mode) return;
  const $ = id => document.getElementById(id);
  const box=$('mic-practice'), auto=$('mic-auto'), sound=$('win-sound'), stop=$('mic-stop'), spin=$('spin'), status=$('mic-status');
  const retry=$('mic-retry');
  const result=$('mic-result'), title=$('mic-result-title'), copy=$('mic-result-text'), badge=$('mic-result-icon'), close=$('mic-result-close');
  const prefKey={mic:'ayo-baca-kei:mic-auto:v1',sound:'ayo-baca-kei:win-sound:v1'};
  function restore(input,key){
    try{input.checked=window.localStorage.getItem(key)!=='0';}catch{}
  }
  function remember(input,key){
    try{window.localStorage.setItem(key,input.checked?'1':'0');}catch{}
  }
  restore(auto,prefKey.mic);restore(sound,prefKey.sound);
  const dismiss=$('mic-result-dismiss'), parentDetails=$('mic-heard'), heardText=$('mic-heard-text');
  const dictation=$('mic-dictation'), dictationForm=$('mic-dictation-form'), dictationInput=$('mic-dictation-input');
  const Recognizer=window.SpeechRecognition || window.webkitSpeechRecognition;
  const available=window.isSecureContext && typeof Recognizer==='function';
  const name={
    a:['a','ah'], b:['b','be'], c:['c','ce'], d:['d','de'], e:['e','eh'], f:['f','ef'], g:['g','ge'], h:['h','ha'],
    i:['i','ih'], j:['j','je'], k:['k','ka'], l:['l','el'], m:['m','em'], n:['n','en'], o:['o','oh'], p:['p','pe'],
    q:['q','ki','qi'], r:['r','er'], s:['s','es'], t:['t','te'], u:['u','uh'], v:['v','fe','ve'],
    w:['w','we'], x:['x','eks'], y:['y','ye'], z:['z','zet','zed']
  };
  const numbers=['nol','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan'];
  const cue={
    huruf:'Ucapkan “huruf” dulu, lalu nama huruf pada kartu.',
    vokal:'Ucapkan langsung bunyi vokalnya dari kiri ke kanan.',
    'suku-kata':'Ucapkan langsung suku kata pada kartu.',
    kata:'Ucapkan kata utuh, tanpa perlu awalan.',
    kalimat:'Baca kalimatnya utuh, pelan-pelan.',
    cerita:'Baca satu baris yang disorot.'
  };
  const prefixes={
    huruf:/^(?:(?:ini|itu) )?(?:nama )?huruf(?:nya)?(?: adalah)? /,
    vokal:/^(?:ini )?(?:bunyi )?vokal(?:nya)? /,
    'suku-kata':/^(?:ini )?suku kata(?:nya)? /,
    kata:/^(?:ini )?kata(?:nya)? /
  };
  let lines=[], line=0, session=null, action='', audio, retryable=false;
  const write=(s,k='note')=>{status.textContent=s;status.dataset.state=k;};
  const normalize=t=>String(t??'').normalize('NFC').toLocaleLowerCase('id-ID').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\b[0-9]\b/g,n=>numbers[n]).replace(/\s+/g,' ').trim();
  const foldLetters=t=>t.normalize('NFD').replace(/\p{M}+/gu,'');
  function matches(text,target){
    const raw=normalize(text), need=normalize(target);
    if(!raw||!need)return false;
    if(raw===need)return true;
    const candidates=[raw];
    if(prefixes[mode]){
      const contextual=raw.replace(/^(?:saya|aku) (?:sedang )?(?:membaca|baca|menyebut|lihat|melihat) /,'');
      candidates.push(contextual,contextual.replace(prefixes[mode],''));
    }
    return candidates.some(said=>{
      if(mode==='huruf'){
        const aliases=name[need]??[need], clean=foldLetters(said);
        const expanded=/^(?:[a-z] )+[a-z]$/.test(clean)?clean.replaceAll(' ',''):clean;
        const collapsed=expanded.replace(/([aiueo])\1+/g,'$1');
        return aliases.includes(expanded)||aliases.includes(collapsed);
      }
      if(mode==='vokal'){
        const seq=need.split(' '), heard=foldLetters(said).split(' ');
        return seq.join('')===heard.join('') || (seq.length===heard.length && seq.every((x,i)=>(name[x]??[x]).includes(heard[i])));
      }
      return need===said || (['kata','suku-kata'].includes(mode) && need.replaceAll(' ','')===said.replaceAll(' ',''));
    });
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
    stop.hidden=!(session?.audioReady&&!session.finishing);spin.disabled=!!session;
    if(retry)retry.hidden=!(retryable&&!session&&available&&auto.checked&&lines[line]);
    const active=auto.checked&&available&&lines[line];
    document.querySelectorAll('.story-line').forEach((e,i)=>{
      e.classList.toggle('is-done',auto.checked&&i<line);
      if(active&&i===line)e.setAttribute('aria-current','true');else e.removeAttribute('aria-current');
    });
  }
  function popup(kind, detail, heard=''){
    if(typeof result.showModal!=='function'||result.open)return;
    const matched=kind==='match', next=matched&&line+1<lines.length;
    action=next?'next':matched?'close':'retry';
    result.dataset.state=matched?'match':'retry';
    title.textContent=matched?'Cocok!':kind==='retry'?'Belum cocok':kind==='unclear'?'Suara belum tertangkap':'Mikrofon belum siap';
    badge.textContent=matched?'★':kind==='retry'?'↻':'🎙️';
    copy.textContent=next?'Bagus, Kei! Baca baris berikutnya.':matched?'Bagus, Kei! Kamu dapat bintang.':detail;
    if(parentDetails&&heardText){
      parentDetails.hidden=kind!=='retry'||!heard;
      parentDetails.open=false;
      heardText.textContent=parentDetails.hidden?'':heard;
    }
    if(dictation&&dictationInput){
      dictation.hidden=matched;
      dictation.open=false;
      dictationInput.value='';
    }
    close.textContent=next?'Baca baris berikutnya':matched?'Lanjut':'Ulangi bacaan';
    if(dismiss)dismiss.hidden=matched;
    result.showModal();
  }
  function done(s,text,kind='note',abort=false,heard=''){
    if(session!==s)return;
    session=null;window.clearTimeout(s.timer);
    if(abort)try{s.rec.abort();}catch{}
    retryable=['unclear','retry','problem'].includes(kind);
    write(text,kind==='problem'?'note':kind);
    sync();
    if(kind==='match')chime();
    if(kind!=='note')popup(kind,text,heard);
  }
  function listen(){
    if(!available||!auto.checked||!lines[line]||session)return;
    retryable=false;
    const shortMode=mode==='vokal'||mode==='suku-kata';
    prepareAudio();
    let rec;
    try{
      rec=new Recognizer();rec.lang='id-ID';
      if('processLocally' in rec)rec.processLocally=false;
      rec.maxAlternatives=5;rec.continuous=false;rec.interimResults=shortMode;
    } catch {const message='Coba mulai lagi atau teruskan latihan tanpa suara.';retryable=true;write(message);sync();popup('problem',message);return;}
    const s={rec,target:lines[line],timer:null,audioReady:false,finishing:false,finish:null,speechEnded:false,interim:''};session=s;sync();
    const longRead=mode==='cerita'||mode==='kalimat';
    const unclear=()=>done(s,s.audioReady?'Browser belum menangkap ucapan yang bisa dinilai. '+cue[mode]:'Cek izin mikrofon dan koneksi internet, lalu coba lagi.',s.audioReady?'unclear':'problem',true);
    const wait=(fn,ms)=>{window.clearTimeout(s.timer);s.timer=window.setTimeout(fn,ms);};
    s.finish=()=>{
      if(session!==s||!s.audioReady||s.finishing)return;
      s.finishing=true;
      write('Sedang memeriksa bacaan…');sync();
      wait(unclear,7000);
      try{rec.stop();}catch{unclear();}
    };
    const readyToRead=()=>{
      if(session!==s||s.audioReady)return;
      s.audioReady=true;
      sync();
      wait(s.finish,longRead?23000:17000);
      write('🎙️ Siap. '+cue[mode]);
    };
    write('Menyiapkan mikrofon…');
    wait(()=>done(s,'Mikrofon belum siap. Cek izin mikrofon atau koneksi internet.','problem',true),35000);
    const reportsAudioStart='onaudiostart' in rec;
    rec.onstart=()=>{
      if(session!==s||s.audioReady)return;
      if(!reportsAudioStart)wait(readyToRead,1200);
    };
    rec.onaudiostart=readyToRead;
    rec.onsoundstart=readyToRead;
    rec.onspeechstart=()=>{
      if(session!==s||s.finishing)return;
      s.speechEnded=false;
      readyToRead();
      wait(s.finish,longRead?22000:14000);
      write('🎙️ Sedang mendengarkan…');
    };
    rec.onspeechend=()=>{
      if(session!==s)return;
      s.speechEnded=true;
      if(shortMode&&!s.finishing&&!/\s/.test(s.target.trim()))wait(s.finish,1300);
    };
    rec.onresult=e=>{
      if(session!==s)return;
      const alternatives=e.results[e.resultIndex];
      if(!alternatives?.isFinal){
        if(shortMode)s.interim=String(alternatives?.[0]?.transcript??'');
        return;
      }
      s.interim='';
      // Browser confidence is not a grade. An exact alternative can be right
      // even when a different spelling is the browser's first suggestion.
      const heard=Array.from(alternatives,alt=>String(alt?.transcript??'').trim()).filter(text=>normalize(text));
      if(heard.some(text=>matches(text,s.target)))done(s,'✓ Cocok! Bagus, Kei.','match',true);
      else if(!heard.length)unclear();
      else done(s,'Bacaan yang ditangkap browser berbeda dari kartu. '+cue[mode],'retry',true,heard[0].slice(0,160));
    };
    rec.onnomatch=unclear;
    rec.onend=()=>{
      if(session!==s)return;
      wait(()=>{
        // Only salvage a complete matching short reading after the browser's
        // speech-end event. A mismatch or missing result is never graded here.
        if(shortMode&&s.speechEnded&&s.interim&&matches(s.interim,s.target))
          done(s,'✓ Cocok! Bagus, Kei.','match');
        else unclear();
      },450);
    };
    rec.onerror=e=>{
      if(e.error==='no-speech'){unclear();return;}
      const message=e.error==='not-allowed'||e.error==='service-not-allowed'?'Mikrofon belum diizinkan. Kei tetap bisa latihan tanpa suara.':
        e.error==='audio-capture'?'Mikrofon tidak terbaca. Pilih mikrofon yang aktif di pengaturan browser.':
        e.error==='network'?'Layanan suara belum terhubung. Cek internet, ya.':'Mikrofon belum bisa dipakai. Kei tetap bisa latihan.';
      done(s,message,'problem',true);
    };
    try{rec.start();}catch{done(s,'Mikrofon belum bisa dimulai. Coba lagi atau teruskan tanpa suara.','problem',true);}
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
  dictationForm?.addEventListener('submit',e=>{
    e.preventDefault();
    if(!result.open||!lines[line]||!dictationInput)return;
    const input=dictationInput.value.trim();
    if(!normalize(input))return;
    prepareAudio();
    const ok=matches(input,lines[line]);
    result.close();
    retryable=!ok;sync();
    if(ok){write('✓ Cocok! Bagus, Kei.','match');chime();popup('match','');}
    else{
      const message='Teks dari keyboard belum cocok dengan kartu. '+cue[mode];
      write(message,'retry');popup('retry',message,input.slice(0,160));
    }
  });
  retry?.addEventListener('click',listen);
  stop.textContent='Selesai baca';
  if(dismiss)dismiss.addEventListener('click',()=>result.close());
  result.addEventListener('close',()=>{if(result.open)return;if(heardText)heardText.textContent='';if(dictationInput)dictationInput.value='';if(retry&&!retry.hidden)retry.focus();else if(!spin.disabled)spin.focus();});
  window.addEventListener('kei:spin-read',event=>{lines=event.detail.lines;line=0;retryable=false;write(ready());sync();listen();});
  window.addEventListener('kei:reset-card',()=>{lines=[];line=0;retryable=false;if(session)done(session,ready(),'note',true);else write(ready());sync();});
  window.addEventListener('pagehide',()=>{if(session)done(session,'Mikrofon dihentikan.','note',true);});
  stop.addEventListener('click',()=>session?.finish?.());
  function reflectMic(){
    if(!auto.checked&&session)done(session,ready(),'note',true);else{
      retryable=auto.checked&&!!lines[line];
      write(retryable?'Mikrofon aktif. Tekan Ulangi bacaan untuk kartu ini.':ready());
    }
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

