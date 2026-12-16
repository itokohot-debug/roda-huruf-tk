const KEI = {"ids":["huruf","vokal","suku-kata","kata","kalimat","cerita"],"hints":{"huruf":"Sebut nama huruf yang muncul.","vokal":"Sebut bunyi vokalnya dari kiri ke kanan.","suku-kata":"Gabungkan bunyi hurufnya, lalu baca suku katanya.","kata":"Baca tiap suku kata, lalu ucapkan kata utuh.","kalimat":"Tunjuk tiap kata. Baca pelan dari kiri ke kanan.","cerita":"Baca satu baris dulu, lalu lanjutkan."},"suku":["ma","mi","mu","me","mo","ba","bi","bu","be","bo","pa","pi","pu","pe","po","sa","si","su","se","so","ka","ki","ku","ke","ko","da","di","du","de","do","la","li","lu","le","lo","na","ni","nu","ne","no","ta","ti","tu","te","to","ra","ri","ru","re","ro"],"kata":["ma|ma","pa|pa","bu|ku","bo|la","sa|pi","su|su","ku|da","ka|ki","ku|ku","to|pi","ro|ti","me|ja","na|si","gu|la","ma|du","bi|ru","ba|ju","ba|tu","ba|ta","ba|ca","ba|wa","bu|ka","bu|di","da|du","da|hi","da|gu","di|a","di|na","ja|ri","ka|ca","ka|mu","ka|yu","ko|ta","ku|tu","la|gu","la|ri","lu|cu","ma|ta","mu|ka","na|da","pa|di","pa|gi","pa|ku","pi|pi","pi|ta","sa|tu","sa|ku","so|to","ta|li","to|ko"],"kalimat":["Ini buku.","Ini bola.","Itu kuda.","Bola itu biru.","Mama baca buku.","Papa beli roti.","Budi suka susu.","Dina bawa topi.","Ini baju.","Ini meja.","Ini gula.","Ini madu.","Ini tali.","Ini roti.","Ini topi.","Ini batu.","Ini kaca.","Ini paku.","Ini pita.","Ini dadu.","Itu sapi.","Itu bola.","Itu buku.","Itu baju.","Itu toko.","Itu kayu.","Itu batu.","Itu meja.","Itu nasi.","Itu susu.","Baju itu biru.","Pita itu biru.","Bola itu baru.","Buku itu baru.","Topi itu baru.","Meja itu baru.","Budi baca buku.","Budi bawa bola.","Budi beli roti.","Budi pakai topi.","Dina baca buku.","Dina bawa pita.","Dina suka roti.","Dina beli baju.","Dina lari pagi.","Mama beli gula.","Mama suka madu.","Papa bawa susu.","Papa beli nasi.","Papa pakai topi."],"cerita":[["Bola biru",["Ini bola Budi.","Bola itu biru.","Budi bawa bola ke teras."],"Apa warna bola Budi?"],["Roti pagi",["Dina beli roti.","Dina bawa roti ke meja.","Mama makan roti."],"Siapa yang makan roti?"],["Topi baru",["Budi punya topi baru.","Topi itu ada di meja.","Budi pakai topi itu."],"Di mana topi tadi?"],["Buku di meja",["Ini buku Dina.","Dina buka buku.","Dina baca satu kata."],"Apa yang Dina baca?"],["Susu di pagi hari",["Papa bawa susu.","Susu ada di gelas.","Budi minum susu."],"Apa yang Budi minum?"],["Pita biru",["Mama bawa pita.","Pita itu biru.","Dina suka pita itu."],"Apa yang dibawa Mama?"],["Sapi dan kuda",["Ada sapi di sana.","Ada kuda di dekat sapi.","Budi lihat dua hewan."],"Hewan apa saja yang Budi lihat?"],["Ke toko",["Dina dan Papa ke toko.","Dina beli roti.","Papa beli gula."],"Apa yang Papa beli?"]]};
(() => {
'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const storeKey='ayo-baca-kei-progress-v1';
const read=()=>{try{const p=JSON.parse(localStorage.getItem(storeKey));return p&&typeof p==='object'&&!Array.isArray(p)?p:{}}catch{return {}}};
const marks=read(), mode=document.body.dataset.mode;
let installEvent, wasInstalled=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const install=$('[data-install]'), dialog=$('#install-dialog'), help=$('#install-help');
if(wasInstalled)install.hidden=true;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
window.addEventListener('appinstalled',()=>{wasInstalled=true;install.hidden=true;installEvent=null; if(dialog.open)dialog.close();});
install.addEventListener('click',async()=>{
 if(wasInstalled)return;
 if(installEvent){
   const event=installEvent;installEvent=null;
   try{await event.prompt();const result=await event.userChoice;if(result.outcome==='accepted'){install.hidden=true;return;}}catch{}
 }
 const isIOS=/iPad|iPhone|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 help.innerHTML=isIOS
   ? '<p>Buka halaman ini di <strong>Safari</strong>. Ketuk <strong>Bagikan</strong>, lalu pilih <strong>Tambah ke Layar Utama</strong> dan ketuk <strong>Tambah</strong>.</p>'
   : '<p>Di <strong>Chrome Android</strong>, buka menu <strong>⋮</strong>, pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>, lalu ikuti petunjuk. Jika sedang di browser dalam chat, buka dulu di Chrome.</p><p>Di komputer, lihat opsi instal di menu atau bilah alamat browser.</p>';
 if(!dialog.open)dialog.showModal();
});
if('serviceWorker' in navigator&&location.protocol==='https:') navigator.serviceWorker.register('./sw.js').catch(()=>{});
if(!mode){
 const done=KEI.ids.filter(k=>marks[k]===true);
 $('#kei-progress').textContent=done.length+' dari 6 sudah dicoba';
 all('[data-badge]').forEach(b=>{if(done.includes(b.dataset.badge))b.textContent+='  ·  ✓ Dicoba';});
 const next=KEI.ids.find(x=>!done.includes(x));
 if(done.length&&next){const link=$('#start-kei');link.href='./'+next+'.html';link.textContent='Lanjut latihan →';}
 return;
}
const alph=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], v=[...'aiueo'];
const join=(a,b)=>a+' '+b;
const vowels=[v.flatMap(a=>[a,a.toUpperCase()]),[],[]];
for(const a of v)for(const b of v)if(a!==b){vowels[1].push(join(a,b));for(const c of v)if(c!==a&&c!==b)vowels[2].push(join(join(a,b),c));}
const dict={huruf:[alph.flatMap(a=>[a,a.toLowerCase()]),alph,alph.map(x=>x.toLowerCase())],vokal:vowels,'suku-kata':[KEI.suku],kata:[KEI.kata],kalimat:[KEI.kalimat],cerita:[KEI.cerita]};
const decks=dict[mode].map(list=>({list,pool:[],last:null,count:0}));
let n=0,busy=false,drawn=false,turn=0;
const choices=all('[data-choice]'), card=$('#card'), hint=$('#hint'), count=$('#card-count'), spin=$('#spin'), finish=$('#finish'), note=$('#mark-status'), wheel=$('.wheel-face');
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
const elt=(tag,text,klass)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(klass)e.className=klass;return e};
const makeStory=(t,lines,q)=>{
 const title=elt('h2',t), details=elt('details');
 details.append(elt('summary','Ayo cerita kembali'),elt('p',q));
 card.replaceChildren(title,...lines.map(s=>elt('p',s)),details);
};
function render(){
 const d=decks[n];
 if(mode==='kata')window.dispatchEvent(new CustomEvent('kei:word',{detail:busy||d.last===null?'':d.last.replace('|','')}));
 choices.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===n));b.setAttribute('aria-disabled',String(busy));});
 spin.setAttribute('aria-disabled',String(busy));
 finish.disabled=busy||!drawn||marks[mode]===true;
 finish.textContent=marks[mode]===true?'★ Sudah latihan':'☆ Tandai sudah latihan';
 hint.textContent=busy?'Sedang berputar…':d.last? KEI.hints[mode]:'Tekan SPIN untuk mulai.';
 count.textContent=d.count?'Kartu '+d.count+' dari '+d.list.length:d.list.length+(mode==='cerita'?' cerita acak':' kartu acak');
 card.className=busy?'card-text rolling':'card-text'+(d.last&&mode==='cerita'?' story':d.last&&mode==='kalimat'?' sentence':'');
 if(busy||d.last===null)card.textContent=busy?'•••':'?';
 else if(mode==='kata'){
   const [a,b]=d.last.split('|'), sep=elt('span','•','dot');sep.setAttribute('aria-hidden','true');
   card.replaceChildren(elt('span',a),sep,elt('span',b,'part2'));
 }else if(mode==='cerita')makeStory(...d.last);
 else card.textContent=d.last;
}
function draw(d){
 if(!d.pool.length){
   d.pool=[...d.list];
   for(let i=d.pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d.pool[i],d.pool[j]]=[d.pool[j],d.pool[i]];}
   const end=d.pool.length-1;if(end>0&&d.pool[end]===d.last)[d.pool[end],d.pool[0]]=[d.pool[0],d.pool[end]];
   d.count=0;
 }
 d.last=d.pool.pop();d.count++;
}
choices.forEach((b,i)=>b.addEventListener('click',()=>{if(!busy){n=i;render();}}));
spin.addEventListener('click',()=>{
 if(busy)return;
 if(mode==='kata'){
   draw(decks[n]);drawn=true;render();
   card.classList.remove('autopop');void card.offsetWidth;card.classList.add('autopop');
   window.dispatchEvent(new CustomEvent('kei:spin-word'));
   return;
 }
 busy=true;render();
 if(wheel&&!reduce.matches){turn+=1080+Math.floor(360*Math.random());wheel.style.transform='rotate('+turn+'deg)';}
 window.setTimeout(()=>{draw(decks[n]);busy=false;drawn=true;render();},reduce.matches?25:wheel?1550:620);
});
finish.addEventListener('click',()=>{marks[mode]=true;try{localStorage.setItem(storeKey,JSON.stringify(marks));note.textContent='✓ Latihan dicatat di browser ini.';}catch{note.textContent='✓ Selesai untuk sesi ini. Browser tidak mengizinkan penyimpanan.';}render();});
render();
})();