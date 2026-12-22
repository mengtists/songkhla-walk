{
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)], P=(x,y)=>x+' '+y, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const by=Object.fromEntries(STOPS.map(s=>[s.id,s])), hash=s=>'#stop-'+s.id.toLowerCase();
const store={get(){try{return JSON.parse(localStorage.getItem('songkhla-walk'))||{}}catch{return{}}},set(v){try{localStorage.setItem('songkhla-walk',JSON.stringify(v))}catch{}}};
const A=new Walk(), GPS={on:false,text:''}; let drag=false, ready=false, cur=STOPS[0], seen=new Set(store.get().seen||[]), pos=[...cur.at], anim=null, say=null;
const img=s=>`img/${s.id}.webp`;

// ---------- กราฟถนนและเส้นทาง
const adj={}, key=p=>p.join(), segs=[];
for(const [,l] of STREETS) for(let i=1;i<l.length;i++){ const a=l[i-1],b=l[i],d=Math.hypot(a[0]-b[0],a[1]-b[1]); segs.push([a,b]); (adj[key(a)]??={})[key(b)]=d; (adj[key(b)]??={})[key(a)]=d; }
function route(a,b){ // a อาจอยู่กลางถนน
  const S=key(a), extra={}; if(!adj[S]){ const [p,q]=snap(a).seg; extra[key(p)]=dist(a,p); extra[key(q)]=dist(a,q); const t=snap(b); if(key(t.seg[0])===key(p)&&key(t.seg[1])===key(q)&&!adj[key(b)]) return [a,b]; }
  const D={[S]:0},prev={},Q=new Set([S]); while(Q.size){ let u=null; for(const k of Q) if(u===null||D[k]<D[u]) u=k; Q.delete(u); if(u===key(b)) break; for(const [v,d] of Object.entries(u===S&&!adj[S]?extra:adj[u])) if(D[u]+d<(D[v]??1e9)){ D[v]=D[u]+d; prev[v]=u; Q.add(v);} }
  const o=[]; for(let k=key(b);k;k=prev[k]) o.unshift(k.split(',').map(Number)); return o; }
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), len=r=>r.slice(1).reduce((s,p,i)=>s+dist(r[i],p),0), m=px=>Math.round(px*M_PER_PX);
function snap(p){ let best={d:1e9}; for(const s of segs){ const [a,b]=s,vx=b[0]-a[0],vy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/(vx*vx+vy*vy))),q=[a[0]+vx*t,a[1]+vy*t],d=dist(p,q); if(d<best.d) best={d,q,seg:s}; } return best; }
const legs=STOPS.slice(1).map((s,i)=>route(STOPS[i].at,s.at)), total=m(legs.reduce((a,l)=>a+len(l),0));
$$('[data-total]').forEach(e=>e.textContent=(total/1000).toFixed(1)); $$('[data-min]').forEach(e=>e.textContent=Math.round(total/65/5)*5);

// ---------- แผนที่
const line=l=>'M'+l.map(p=>P(...p)).join('L'), NS='http://www.w3.org/2000/svg', svg=$('#map');
svg.innerHTML=`<rect class="land" x="-200" y="-40" width="1300" height="1100"/>
<path class="water" d="M-200-40H132L150 90 176 250 214 430 262 650 288 735 352 830 392 960 440 1100H-200Z"/>
<g class="ripple"><path d="M20 330q14-9 28 0t28 0M58 560q14-9 28 0t28 0M36 760q14-9 28 0t28 0"/></g>
<g class="road">${STREETS.map(s=>`<path d="${line(s[1])}"/>`).join('')}</g>
<g class="rn"><text x="112" y="430" class="lk">ทะเลสาบสงขลา</text>
<text transform="translate(243 452) rotate(77)">นครนอก</text><text transform="translate(306 480) rotate(77)">นครใน</text><text transform="translate(468 200) rotate(77)">นางงาม</text><text transform="translate(574 300) rotate(74)">ไทรบุรี</text><text transform="translate(610 850) rotate(-9)">พัทลุง</text></g>
<g class="legs">${legs.map((l,i)=>`<path data-i="${i}" d="${line(l)}"/>`).join('')}</g>
<g id="pins">${STOPS.map(s=>`<g class="pin" data-id="${s.id}" role="button" tabindex="0" aria-label="${s.name}"><line x1="${s.at[0]}" y1="${s.at[1]}" x2="${s.pin[0]}" y2="${s.pin[1]}"/><circle class="hit" cx="${s.pin[0]}" cy="${s.pin[1]}" r="32"/><circle class="dot" cx="${s.pin[0]}" cy="${s.pin[1]}" r="18"/><text class="num" x="${s.pin[0]}" y="${s.pin[1]+7}">${s.n}</text><text class="lab" text-anchor="${{s:'start',e:'end',m:'middle'}[s.lab[0]]}" x="${s.pin[0]+s.lab[1]}" y="${s.pin[1]+s.lab[2]}">${s.short}</text></g>`).join('')}</g>
<g id="me"><circle id="acc" r="0"/><path id="dir" d="M0-34L11-16H-11Z" style="display:none"/><circle class="aura" r="42"/><circle class="aura b" r="42"/><circle class="body" r="13"/></g>`;
const me=$('#me');
function place(p){ pos=p; me.setAttribute('transform',`translate(${p[0]} ${p[1]})`); if(!drag&&ready) view(); let s=null,d=1e9; for(const x of STOPS){ const q=dist(p,x.at); if(q<d){ d=q; s=x; } }
  if(drag){ if(d<34&&s!==A.cur) A.focus(s); A.setVol(A.cur?Math.max(.4,Math.exp(-((Math.max(0,dist(p,A.cur.at)-30)/90)**2))):1); } return [s,d]; }
function toMap(e){ const r=svg.createSVGPoint(); r.x=e.clientX;r.y=e.clientY; const q=r.matrixTransform(svg.getScreenCTM().inverse()); return [q.x,q.y]; }
svg.addEventListener('pointerdown',e=>{ const pin=e.target.closest('.pin'); if(pin){ select(by[pin.dataset.id],{walk:true,play:true}); return; } if(e.pointerType==='touch'&&dist(toMap(e),pos)>60) return; drag=true; anim=null; if(GPS.on) stopGPS(); svg.setPointerCapture(e.pointerId); A.play().then(ui); near(place(snap(toMap(e)).q)); });
svg.addEventListener('touchstart',e=>{ if(dist(toMap(e.touches[0]),pos)<=60) e.preventDefault(); },{passive:false}); // ลากตัวเดินได้ แต่ยังเลื่อนหน้าผ่านแผนที่ได้
svg.addEventListener('click',e=>{ if(e.target.closest('.pin')||dist(toMap(e),pos)<40) return; anim=null; if(GPS.on) stopGPS(); A.play().then(ui); drag=true; near(place(snap(toMap(e)).q)); drag=false; });
svg.addEventListener('pointermove',e=>{ if(drag) near(place(snap(toMap(e)).q)); });
for(const k of ['pointerup','pointercancel']) svg.addEventListener(k,()=>{ if(drag){ drag=false; view(); } });
svg.addEventListener('keydown',e=>{ const p=e.target.closest('.pin'); if(p&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); select(by[p.dataset.id],{walk:true,play:true}); } });
function near([s,d]){ if(d<34&&s!==cur){ cur=s; show(); } ui(); }
function walkTo(s){ const r=route(pos,s.at), L=len(r); if(L<2){ anim=null; place([...s.at]); ui(); return; } const T=calm?1:Math.max(700,Math.min(2200,L/260*1000)), t0=performance.now(), my=anim={s};
  const f=now=>{ if(anim!==my) return; let k=Math.min(1,(now-t0)/T), g=(k<.5?2*k*k:1-(2-2*k)**2/2)*L, i=1; while(i<r.length-1&&g>dist(r[i-1],r[i])){ g-=dist(r[i-1],r[i]); i++; } const a=r[i-1],b=r[i],q=Math.min(1,g/(dist(a,b)||1)); place([a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]); if(k<1) requestAnimationFrame(f); else { place([...s.at]); anim=null; } ui(); }; requestAnimationFrame(f); }

// ---------- หน้าสถานที่
$('#strip').innerHTML=STOPS.map(s=>`<button data-id="${s.id}"><img src="img/e${s.id}.webp" alt="" width="198" height="150"><span><b>${s.n}</b>${s.short}</span></button>`).join('');
$('#strip').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) select(by[b.dataset.id],{walk:true,play:true}); });
function show(){ const s=cur; seen.add(s.id); store.set({seen:[...seen]}); stopSay();
  $('#pic').src=img(s); $('#pic').alt='ภาพจำลองสามมิติของ'+s.name; $('#sname').textContent=s.name; $('#sroad').textContent=s.road; $('#snum').textContent=s.n; $('#smove').textContent=s.movement;
  $('#story').innerHTML=s.story.map(p=>`<p>${p}</p>`).join('')+(s.note?`<p class="note">${s.note}</p>`:''); $('#splay').textContent=s.players; $('#scity').textContent=s.city; $('#sroom').textContent=`${s.room.why} · สะท้อน ${s.room.rt} วินาที`; $('#sar').textContent=s.ar; $$('[data-qr]').forEach(e=>e.hidden=!s.qr); $('#walkapp').scrollTop=0; if(ready) warm();
  const i=STOPS.indexOf(s), nx=STOPS[(i+1)%STOPS.length]; $('#nextname').textContent=nx.short; $('#nextd').textContent=i<STOPS.length-1?`อีก ${m(len(legs[i]))} เมตร`:'เริ่มใหม่'; 
  $('#bars').innerHTML=PEAKS[s.id].map(v=>`<i style="height:${12+v*.88}%"></i>`).join('');
  $$('#strip button').forEach(b=>{ const on=b.dataset.id===s.id; b.setAttribute('aria-current',on); if(on){ const c=$('#strip'); c.scrollTo({left:b.offsetLeft-c.clientWidth/2+b.clientWidth/2,behavior:calm?'auto':'smooth'}); } });
  $$('.pin').forEach(p=>{ p.classList.toggle('on',p.dataset.id===s.id); p.classList.toggle('nx',p.dataset.id===nx.id); p.classList.toggle('seen',seen.has(p.dataset.id)); }); $$('.legs path').forEach(p=>p.classList.toggle('on',+p.dataset.i===i)); }
function select(s,{walk,play,push=true}={}){ stopSay(); A.focus(s); A.setVol(1); if(play) A.play().then(ui); cur=s; show(); // กดแล้วเสียงใหม่ดังทันที ส่วนตัวเดินค่อยตามไป
  if(push) try{ history.replaceState(null,'',hash(s)); }catch{} if(GPS.on) ui(); else if(walk) walkTo(s); else { anim=null; place([...s.at]); } ui(); }
const step=d=>select(STOPS[(STOPS.indexOf(cur)+d+STOPS.length)%STOPS.length],{walk:true,play:true});
$('#next').onclick=()=>step(1); $('#pn').onclick=()=>step(1); $('#pp').onclick=()=>step(-1);
$('#ply').onclick=()=>{ check(); stopSay(); A.playing?A.pause():A.play(); ui(); };
A.onstate=A.onload=ui; let slow; var check=()=>{ clearTimeout(slow); slow=setTimeout(()=>{ if(A.playing&&A.ctx.state!=='running') $('#msg').textContent='เบราว์เซอร์ยังไม่เปิดเสียง แตะปุ่มเล่นอีกครั้ง'; ui(); },1500); };
$('#begin').onclick=()=>{ if(GPS.on) stopGPS(); select(STOPS[0],{play:true}); if(small.matches) app(true); else $('#walk').scrollIntoView({behavior:calm?'auto':'smooth'}); };
$('#seek').oninput=e=>A.seek(+e.target.value);
for(const k of ['music','city','echo']) $('#lv-'+k).oninput=e=>A.mix(k,+e.target.value/100);
A.onremote=()=>{ stopSay(); ui(); };
A.onerror=()=>{ $('#msg').textContent='โหลดไฟล์เสียงของจุดนี้ไม่ได้ ตรวจอินเทอร์เน็ตแล้วเลือกจุดนี้อีกครั้ง'; };
function ui(){ const p=A.playing; document.body.classList.toggle('playing',p); $('#ply').setAttribute('aria-label',p?'หยุดเสียง':'เล่นเสียง'); $('#pt').textContent=cur.short; $('#ps').textContent=p&&A.loading&&A.cur?'กำลังโหลดเสียง':GPS.text||cur.movement; }

// ---------- เสียงบรรยาย: ไฟล์เสียงจริง > เสียงของ Claude > เสียงไทยในเครื่อง
let tts=null; const vb=$('#voice'); const thai=()=>window.speechSynthesis?.getVoices().find(v=>v.lang.startsWith('th'));
const voiceOK=()=>{ vb.hidden=!(tts||thai()); }; window.claude?.use?.('tts').then(t=>{ tts=t; voiceOK(); }).catch(()=>{}); window.speechSynthesis?.addEventListener?.('voiceschanged',voiceOK); voiceOK();
function stopSay(){ if(!say) return; const s=say; say=null; s.stop?.(); A.release(); vb.textContent='ฟังคำบรรยาย'; }
vb.onclick=async()=>{ if(say){ stopSay(); return; } const text=cur.story.join('\n'), me={}; say=me; vb.textContent='หยุดคำบรรยาย'; A.hush(); A.hold();
  try{ if(tts){ me.stop=()=>tts.stop(); await tts.speak(cur.story.map(t=>({text:t,language:'th'})),{rate:.95}); } else { const u=new SpeechSynthesisUtterance(text); u.voice=thai(); u.lang='th-TH'; u.rate=.95; me.stop=()=>speechSynthesis.cancel(); await new Promise((r,j)=>{ u.onend=r; u.onerror=r; speechSynthesis.speak(u); }); } }
  catch(e){ if(say===me) $('#msg').textContent='เสียงบรรยายใช้ไม่ได้ในขณะนี้ อ่านเรื่องของจุดนี้ได้ด้านล่าง'; } if(say===me) stopSay(); };

// ---------- ตำแหน่งจริง (GPS)
// พิกัดของจุด: ค่าที่วัดหน้างาน (gps ใน data.js หรือที่บันทึกในเครื่องนี้) ถ้าไม่มีจึงคำนวณจากแผนที่
const saved=(()=>{ try{ return JSON.parse(localStorage.getItem('songkhla-gps'))||{}; }catch{ return {}; } })();
const KX=111320*Math.cos(ANCHOR.lat*Math.PI/180), KY=110574;
const toPx=(lat,lng)=>[ANCHOR.at[0]+(lng-ANCHOR.lng)*KX/M_PER_PX,ANCHOR.at[1]-(lat-ANCHOR.lat)*KY/M_PER_PX], toLL=p=>[ANCHOR.lat-(p[1]-ANCHOR.at[1])*M_PER_PX/KY,ANCHOR.lng+(p[0]-ANCHOR.at[0])*M_PER_PX/KX];
const LL=s=>saved[s.id]||s.gps||toLL(s.at), metres=(a,b)=>Math.hypot((a[0]-b[0])*KY,(a[1]-b[1])*KX);
const tell=(t,...btn)=>{ const e=$('#gmsg'); e.hidden=!t; e.querySelector('p').textContent=t||''; e.querySelector('div').replaceChildren(...btn.map(([n,f,c])=>{ const b=document.createElement('button'); b.textContent=n; b.className=c||'o'; b.onclick=()=>{ tell(); f(); }; return b; })); };
function startGPS(shift){ if(GPS.on) return; Object.assign(GPS,{on:true,zone:undefined,p:null,shift:shift||null,t:0,text:'กำลังหาตำแหน่ง'}); anim=null; A.focus(null); A.play().then(ui); app(true); if(!small.matches) $('#walk').scrollIntoView(); document.body.classList.add('gps'); gb.textContent='หยุดใช้ตำแหน่งจริง'; ui();
  GPS.id=navigator.geolocation.watchPosition(fix,e=>{ if(e.code!==1){ GPS.text='กำลังหาสัญญาณตำแหน่ง'; ui(); return; } // สัญญาณหลุดชั่วคราว: รอต่อ ไม่เลิกเดิน
    stopGPS(); tell('เบราว์เซอร์ยังไม่ได้รับอนุญาตให้ใช้ตำแหน่ง เปิดสิทธิ์ตำแหน่งของเว็บนี้ในการตั้งค่าเบราว์เซอร์ แล้วลองใหม่',['ลองใหม่',()=>startGPS(),'r'],['เดินจำลองแทน',sim]); },{enableHighAccuracy:true,maximumAge:1000,timeout:25000});
  clearTimeout(GPS.wait); GPS.wait=setTimeout(()=>{ if(GPS.on&&!GPS.p) tell('ยังหาตำแหน่งไม่ได้ ลองออกไปที่โล่ง หรือเปิดบริการตำแหน่งของเครื่อง',['รอต่อ',()=>{},'r'],['เดินจำลองแทน',()=>{ stopGPS(); sim(); }]); },20000);
  const lock=()=>navigator.wakeLock?.request('screen').then(w=>{ if(GPS.on) GPS.lock=w; else w.release(); }).catch(()=>{}); lock(); GPS.vis=()=>{ if(!document.hidden) lock(); }; document.addEventListener('visibilitychange',GPS.vis); }
function stopGPS(){ if(!GPS.on) return; navigator.geolocation.clearWatch(GPS.id); GPS.lock?.release().catch(()=>{}); document.removeEventListener('visibilitychange',GPS.vis); Object.assign(GPS,{on:false,text:'',lock:null}); document.body.classList.remove('gps'); gb.textContent='ใช้ตำแหน่งจริง'; A.setVol(1); place([...cur.at]); A.focus(cur); ui(); }
const sim=()=>{ app(true); select(STOPS[0],{play:true}); if(!small.matches) $('#walk').scrollIntoView(); };
function fix(g){ if(!GPS.on) return; if(!GPS.p) tell(); let {latitude:la,longitude:ln,accuracy:ac,heading:hd}=g.coords, me_=[la,ln];
  if(GPS.shift===true){ const b=LL(STOPS[0]); GPS.shift=[b[0]-la,b[1]-ln]; } if(GPS.shift) me_=[la+GPS.shift[0],ln+GPS.shift[1]];
  const far=Math.min(...STOPS.map(s=>metres(me_,LL(s)))); if(far>1200){ stopGPS(); A.pause(); ui(); tell(`ตอนนี้คุณอยู่ห่างจากเมืองเก่าสงขลาราว ${Math.round(far/1000).toLocaleString('th-TH')} กิโลเมตร`,['ทดสอบ GPS จากตรงนี้',()=>startGPS(true),'r'],['เดินจำลอง',sim]); return; }
  // เฉลี่ยตามความแม่นยำ: สัญญาณแม่นขยับเร็ว สัญญาณแกว่งขยับช้า
  const k=GPS.p?Math.max(.18,Math.min(1,12/ac)):1; GPS.p=GPS.p?GPS.p.map((v,i)=>v+(me_[i]-v)*k):me_; const D=STOPS.map(s=>[s,metres(GPS.p,LL(s))]).sort((a,b)=>a[1]-b[1]), [n,d]=D[0], R=(n.radius||22)+Math.min(ac,20)*.4, z=GPS.zone, zd=z?metres(GPS.p,LL(z)):1e9;
  const px=toPx(...GPS.p), q=snap(px); place(q.d*M_PER_PX<14?q.q:px); $('#acc').setAttribute('r',Math.min(160,ac/M_PER_PX)); const ar_=$('#dir'); ar_.style.display=hd>=0&&g.coords.speed>.4?'':'none'; ar_.setAttribute('transform',`rotate(${hd||0})`);
  if(ac<=60&&d<R&&n!==z&&(!z||zd>d+6)){ GPS.zone=n; cur=n; stopSay(); show(); A.focus(n); navigator.vibrate?.([30,60,30]); } // เข้าเขตอาคารใหม่ เสียงเปลี่ยนเอง
  if(A.cur&&A.cur===GPS.zone){ const e=metres(GPS.p,LL(A.cur)); A.setVol(Math.max(.15,Math.exp(-((Math.max(0,e-R)/45)**2)))); }
  const nx=GPS.zone===n&&d<R?null:n; GPS.text=ac>60?`สัญญาณอ่อน ±${Math.round(ac)} ม.`:nx?`${nx.short} อีก ${Math.round(d)} ม.`:`ถึงแล้ว ±${Math.round(ac)} ม.`; if(GPS.shift) GPS.text='ทดสอบ · '+GPS.text; ui(); }
const pol=document.permissionsPolicy||document.featurePolicy, gb=$('#gps'), canGPS=!!navigator.geolocation&&isSecureContext&&(!pol||pol.allowsFeature('geolocation'))&&window.top===window;
const askGPS=()=>{ tell(); canGPS?startGPS():tell('ตำแหน่งจริงใช้ได้เมื่อเปิดเว็บจริงบนมือถือ หน้าตัวอย่างนี้อ่านตำแหน่งไม่ได้: '+(window.SITE||'')); };
gb.onclick=()=>GPS.on?stopGPS():askGPS(); $('#begingps').onclick=askGPS;
// วัดพิกัดหน้างาน: เฉลี่ยหลายค่าขณะยืนนิ่ง แล้วคัดลอกไปใส่ data.js
$('#calib').hidden=!canGPS; const list=()=>{ $('#calout').textContent=STOPS.filter(s=>saved[s.id]).map(s=>`${s.id} ${s.short}  gps:[${saved[s.id].join(', ')}],`).join('\n'); }; list();
$('#calb').onclick=()=>{ const s=cur, v=[]; $('#calb').disabled=true; $('#calout').textContent='ยืนนิ่งที่ '+s.short+' ราว 12 วินาที'; const id=navigator.geolocation.watchPosition(g=>v.push(g.coords),()=>{},{enableHighAccuracy:true,maximumAge:0}); setTimeout(()=>{ navigator.geolocation.clearWatch(id); $('#calb').disabled=false; if(!v.length){ $('#calout').textContent='อ่านตำแหน่งไม่ได้ ลองใหม่ในที่โล่ง'; return; } let W=0,a=0,b=0; for(const c of v){ const w=1/c.accuracy**2; W+=w; a+=c.latitude*w; b+=c.longitude*w; } saved[s.id]=[+(a/W).toFixed(6),+(b/W).toFixed(6)]; try{ localStorage.setItem('songkhla-gps',JSON.stringify(saved)); }catch{} list(); },12000); };
$('#calx').onclick=()=>{ for(const k in saved) delete saved[k]; try{ localStorage.removeItem('songkhla-gps'); }catch{} list(); };

// ---------- โน้ตสี่ตัวในสิบเอ็ดห้อง
const mx=Math.max(...STOPS.map(s=>s.room.rt));
$('#rooms').innerHTML=[...STOPS].sort((a,b)=>a.room.rt-b.room.rt).map(s=>`<button data-id="${s.id}"><b>${s.short}</b><span class="tr"><i style="width:${s.room.rt/mx*100}%"></i></span><em>${s.room.rt.toFixed(1)} วิ</em><small>${s.room.why}</small></button>`).join('');
$('#rooms').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; stopSay(); if(A.playing){ A.pause(); ui(); } A.motif(by[b.dataset.id]); $$('#rooms button').forEach(x=>x.classList.remove('hit')); void b.offsetWidth; b.style.setProperty('--d',1.4+by[b.dataset.id].room.rt+'s'); b.classList.add('hit'); });
$('#motif').addEventListener('click',()=>{ stopSay(); if(A.playing){ A.pause(); ui(); } A.motif(by['01']); });

// ---------- AR และป้าย QR
const AR=makeAR({A,calm,onUI:ui,onStop:s=>{ if(s!==cur) select(s); }});
const openAR=how=>{ stopSay(); document.body.classList.add('busy'); requestAnimationFrame(()=>setTimeout(()=>{ AR.open(cur,how); document.body.classList.remove('busy'); },20)); };
$('#aropen').onclick=()=>openAR(); $$('[data-scan]').forEach(b=>b.onclick=()=>openAR('scan'));
let pre; const warm=()=>{ clearTimeout(pre); const s=cur; pre=setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>{ if(s===cur&&!anim) AR.prepare(s); }),1800); };
$('#sign').onclick=()=>{ $('#qname').textContent=cur.name; $('#qr').innerHTML=qrSVG(siteURL()+arHash(cur)); $('#qdlg').showModal(); }; $('#qx').onclick=()=>$('#qdlg').close();

// ---------- โหมดเดินเต็มจอบนมือถือ และมุมมองแผนที่
const small=matchMedia('(max-width:900px),(max-height:520px)'); let follow=true;
function app(on){ on=on&&small.matches; follow=true; document.body.classList.toggle('app',on); $('#walkapp').scrollTop=0; view(); }
function view(){ if(document.body.classList.contains('app')&&follow){ const b=svg.getBoundingClientRect(), w=430, h=w*b.height/(b.width||1), y=Math.max(-30,Math.min(985-h,pos[1]-h*.55)); svg.setAttribute('viewBox',`${pos[0]-w/2} ${h>945?(945-h)/2:y} ${w} ${h}`); } else svg.setAttribute('viewBox','0 0 800 945'); svg.classList.toggle('near',follow&&document.body.classList.contains('app')); $('#zoom').textContent=follow?'ดูทั้งเส้นทาง':'ตามตัวฉัน'; }
$('#zoom').onclick=()=>{ follow=!follow; view(); }; $('#exit').onclick=()=>{ app(false); $('#walk').scrollIntoView(); }; $('#enter').onclick=()=>app(true); small.addEventListener('change',()=>{ if(!small.matches) app(false); }); addEventListener('resize',view);

// ---------- เริ่ม
setInterval(()=>{ const t=A.time(); $('#seek').value=t; $('#bars').style.setProperty('--p',t/64); $('#tm').textContent=`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`; $('#bars').querySelectorAll('i').forEach((b,i)=>b.classList.toggle('past',i/96<t/64)); },250);
const fromHash=()=>STOPS.find(s=>hash(s)===location.hash);
const scanned=arFrom(location.hash), h0=scanned||fromHash(); cur=h0||STOPS[0]; ready=true; show(); place([...cur.at]); A.focus(cur); ui();
let back=null; try{ back=JSON.parse(sessionStorage.getItem('ar')); sessionStorage.removeItem('ar'); }catch{} // หน้าโหลดใหม่หลังอนุญาตกล้อง
if(back&&by[back[0]]){ select(by[back[0]]); AR.open(cur,back[1]?'ask':'view'); } else if(scanned) AR.open(scanned,'ask'); // มาจากการสแกนป้าย
else if(h0) $('#walk').scrollIntoView();
addEventListener('hashchange',()=>{ const q=arFrom(location.hash), s=q||fromHash(); if(!s) return; if(s!==cur) select(s,{walk:!q,push:false}); if(q) AR.open(q,'ask'); });
}
