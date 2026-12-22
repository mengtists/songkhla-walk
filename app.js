{
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)], P=(x,y)=>x+' '+y, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const by=Object.fromEntries(STOPS.map(s=>[s.id,s])), hash=s=>'#stop-'+s.id.toLowerCase();
const store={get(){try{return JSON.parse(localStorage.getItem('songkhla-walk'))||{}}catch{return{}}},set(v){try{localStorage.setItem('songkhla-walk',JSON.stringify(v))}catch{}}};
const A=new Walk(), GPS={on:false,text:''}; let drag=false, ready=false, cur=STOPS[0], heard=new Set(store.get().heard||[]), pos=[...cur.at], anim=null, say=null;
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
<g class="legs" aria-hidden="true">${legs.map((l,i)=>`<path data-i="${i}" d="${line(l)}"/>`).join('')}</g><path id="go"/>
<g id="pins">${STOPS.map(s=>`<g class="pin" data-id="${s.id}" role="button" tabindex="0" aria-label="${s.name}"><line x1="${s.at[0]}" y1="${s.at[1]}" x2="${s.pin[0]}" y2="${s.pin[1]}"/><circle class="hit" cx="${s.pin[0]}" cy="${s.pin[1]}" r="32"/><circle class="dot" cx="${s.pin[0]}" cy="${s.pin[1]}" r="18"/><text class="num" x="${s.pin[0]}" y="${s.pin[1]+7}">${s.n}</text><text class="lab" text-anchor="${{s:'start',e:'end',m:'middle'}[s.lab[0]]}" x="${s.pin[0]+s.lab[1]}" y="${s.pin[1]+s.lab[2]}">${s.short}</text></g>`).join('')}</g>
<g id="me"><circle id="acc" r="0"/><path id="dir" d="M0-34L11-16H-11Z" style="display:none"/><circle class="aura" r="42"/><circle class="aura b" r="42"/><circle class="body" r="13"/></g>`;
const me=$('#me');
function place(p){ pos=p; me.setAttribute('transform',`translate(${p[0]} ${p[1]})`); if(!drag&&ready) view(); let s=null,d=1e9; for(const x of STOPS){ const q=dist(p,x.at); if(q<d){ d=q; s=x; } }
  if(drag){ if(d<34&&s!==A.cur) A.focus(s); A.setVol(A.cur?Math.max(.4,Math.exp(-((Math.max(0,dist(p,A.cur.at)-30)/90)**2))):1); } return [s,d]; }
function toMap(e){ const r=svg.createSVGPoint(); r.x=e.clientX;r.y=e.clientY; const q=r.matrixTransform(svg.getScreenCTM().inverse()); return [q.x,q.y]; }
svg.addEventListener('pointerdown',e=>{ const pin=e.target.closest('.pin'); if(pin) return; if(e.pointerType==='touch'&&dist(toMap(e),pos)>60) return; drag=true; anim=null; if(GPS.on) stopGPS(); svg.setPointerCapture(e.pointerId); A.play().then(ui); near(place(snap(toMap(e)).q)); });
svg.addEventListener('touchstart',e=>{ if(dist(toMap(e.touches[0]),pos)<=60) e.preventDefault(); },{passive:false}); // ลากตัวเดินได้ แต่ยังเลื่อนหน้าผ่านแผนที่ได้
svg.addEventListener('click',e=>{ const pin=e.target.closest('.pin'); if(pin){ select(by[pin.dataset.id],{play:true}); return; } if(dist(toMap(e),pos)<40) return; anim=null; if(GPS.on) stopGPS(); A.play().then(ui); drag=true; near(place(snap(toMap(e)).q)); drag=false; });
svg.addEventListener('pointermove',e=>{ if(drag) near(place(snap(toMap(e)).q)); });
for(const k of ['pointerup','pointercancel']) svg.addEventListener(k,()=>{ if(drag){ drag=false; view(); } });
svg.addEventListener('keydown',e=>{ const p=e.target.closest('.pin'); if(p&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); select(by[p.dataset.id],{play:true}); } });
function near([s,d]){ if(d<34&&s!==cur){ cur=s; show(); } else $('#go').setAttribute('d',line([pos,...route(snap(pos).q,cur.at)])); ui(); }

// ---------- หน้าสถานที่
$('#strip').innerHTML=STOPS.map(s=>`<button data-id="${s.id}"><img src="img/e${s.id}.webp" alt="" width="198" height="150"><span><b>${s.n}</b>${s.short}</span></button>`).join('');
$('#strip').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) select(by[b.dataset.id],{play:true}); });
const far=(s,p=pos)=>m(len(route(snap(p).q,s.at))+snap(p).d), mins=d=>Math.max(1,Math.ceil(d/65)), metre=d=>d<15?'อยู่ที่นี่':d<1000?`${Math.round(d/5)*5} ม.`:`${(d/1000).toFixed(1)} กม.`;
// เดินจุดไหนก่อนก็ได้: แนะนำจุดถัดไปตามเส้นทางที่ยังไม่ได้ฟัง และจุดที่ใกล้ที่สุดเป็นทางเลือก
function suggest(from=cur){ const i=STOPS.indexOf(from), rest=[...STOPS.slice(i+1),...STOPS.slice(0,i)].filter(s=>!heard.has(s.id)); const all=rest.length?rest:STOPS.filter(s=>s!==from); return {next:all[0],near:[...all].sort((a,b)=>far(a,from.at)-far(b,from.at))[0],done:!rest.length}; }
function show(){ const s=cur, g=GUIDE[s.id]; stopSay();
  $('#pic').src=img(s); $('#pic').alt='ภาพจำลองสามมิติของ'+s.name; $('#sname').textContent=s.name; $('#sroad').textContent=s.road; $('#snum').textContent=s.n; $('#ssum').textContent=g[0]; $('#smove').textContent='เพลง '+s.movement; $('#amove').textContent=`“${s.movement}” ${s.players}`;
  $('#story').innerHTML=s.story.slice(0,2).map(p=>`<p>${p}</p>`).join(''); $('#slook').innerHTML=g[1].map(x=>`<li>${x}</li>`).join(''); $('#shear').textContent=s.story[2]; $('#snote').textContent=s.note||''; $('#splay').textContent=s.players; $('#scity').textContent=s.city; $('#sroom').textContent=`${s.room.why} · สะท้อน ${s.room.rt} วินาที`; $('#sar').textContent=s.ar; $$('[data-qr]').forEach(e=>e.hidden=!s.qr); $('.st').scrollTop=0; if(ready) warm();
  $('#bars').innerHTML=PEAKS[s.id].map(v=>`<i style="height:${12+v*.88}%"></i>`).join('');
  $$('#strip button').forEach(b=>{ const on=b.dataset.id===s.id; b.setAttribute('aria-current',on); if(on){ const c=$('#strip'); c.scrollTo({left:b.offsetLeft-c.clientWidth/2+b.clientWidth/2,behavior:calm?'auto':'smooth'}); } });
  marks(); toCard(s); }
function marks(){ const g=suggest(); $$('.pin').forEach(p=>{ const id=p.dataset.id; p.classList.toggle('on',id===cur.id); p.classList.toggle('seen',heard.has(id)); }); $$('#strip button').forEach(b=>b.classList.toggle('seen',heard.has(b.dataset.id)));
  $('#go').setAttribute('d',line([pos,...route(snap(pos).q,cur.at)])); const d=far(cur); $('#godist').textContent=d<15?'คุณอยู่ที่นี่แล้ว':`${metre(d)} เดินราว ${mins(d)} นาที`; $$('[data-done]').forEach(e=>e.textContent=heard.size);
  const opt=(s,t)=>`<button data-id="${s.id}"><img src="img/e${s.id}.webp" alt="" width="99" height="75"><span><small>${t}</small><b>${s.short}</b></span><em>${metre(far(s,cur.at))}</em></button>`; $('#then').innerHTML=opt(g.next,g.done?'ฟังครบแล้ว เดินซ้ำตามเส้นทาง':'แนะนำต่อไป')+(g.near!==g.next?opt(g.near,'ใกล้ที่นี่ที่สุด'):''); rows(); }
function select(s,{play,push=true,stay}={}){ stopSay(); A.focus(s); A.setVol(1); if(play) A.play().then(ui); cur=s; show(); // กดแล้วเสียงใหม่ดังทันที ตำแหน่งของผู้เดินไม่เปลี่ยน
  if(push) try{ history.replaceState(null,'',hash(s)); }catch{} if(!stay&&inApp()&&appView==='list') setView('stop'); view(); ui(); }
const step=d=>select(STOPS[(STOPS.indexOf(cur)+d+STOPS.length)%STOPS.length],{play:true});
$('#then').onclick=e=>{ const b=e.target.closest('button'); if(b) navTo(by[b.dataset.id]); }; $('#gonav').onclick=()=>navTo(cur);
$('#hear').onclick=()=>{ stopSay(); if(A.playing&&A.cur===cur) A.pause(); else { A.focus(cur); A.play(); check(); } ui(); }; $('#pn').onclick=()=>step(1); $('#pp').onclick=()=>step(-1);
$('#ply').onclick=()=>{ check(); stopSay(); A.playing?A.pause():A.play(); ui(); };
A.onstate=A.onload=ui; let slow; var check=()=>{ clearTimeout(slow); slow=setTimeout(()=>{ if(A.playing&&A.ctx.state!=='running') $('#msg').textContent='เบราว์เซอร์ยังไม่เปิดเสียง แตะปุ่มเล่นอีกครั้ง'; ui(); },1500); };
$('#begin').onclick=()=>{ if(GPS.on) stopGPS(); place([...STOPS[0].at]); select(STOPS[0],{play:true}); if(small.matches) app(true); else $('#walk').scrollIntoView({behavior:calm?'auto':'smooth'}); };
$('#seek').oninput=e=>A.seek(+e.target.value);
for(const k of ['music','city','echo']) $('#lv-'+k).oninput=e=>A.mix(k,+e.target.value/100);
A.onremote=()=>{ stopSay(); ui(); };
A.onerror=()=>{ $('#msg').textContent='โหลดไฟล์เสียงของจุดนี้ไม่ได้ ตรวจอินเทอร์เน็ตแล้วเลือกจุดนี้อีกครั้ง'; };
function ui(){ const p=A.playing; document.body.classList.toggle('playing',p); $('#ply').setAttribute('aria-label',p?'หยุดเสียง':'เล่นเสียง'); $('#pt').textContent=cur.short; const here=p&&A.cur===cur; $('#hear').classList.toggle('is',here); $('#hear b').textContent=here?'หยุดเพลง':'ฟังเพลงของที่นี่'; $('#ps').textContent=p&&A.loading&&A.cur?'กำลังโหลดเสียง':GPS.text||cur.movement; }

// ---------- เสียงบรรยาย: ไฟล์เสียงจริง > เสียงของ Claude > เสียงไทยในเครื่อง
let tts=null; const vb=$('#voice'); const thai=()=>window.speechSynthesis?.getVoices().find(v=>v.lang.startsWith('th'));
const voiceOK=()=>{ vb.hidden=!(tts||thai()); }; window.claude?.use?.('tts').then(t=>{ tts=t; voiceOK(); }).catch(()=>{}); window.speechSynthesis?.addEventListener?.('voiceschanged',voiceOK); voiceOK();
function stopSay(){ if(!say) return; const s=say; say=null; s.stop?.(); A.release(); vb.querySelector('b').textContent='ฟังเรื่องเล่า'; vb.classList.remove('is'); }
vb.onclick=async()=>{ if(say){ stopSay(); return; } const text=cur.story.join('\n'), me={}; say=me; vb.querySelector('b').textContent='หยุดเรื่องเล่า'; vb.classList.add('is'); A.hush(); A.hold();
  try{ if(tts){ me.stop=()=>tts.stop(); await tts.speak(cur.story.map(t=>({text:t,language:'th'})),{rate:.95}); } else { const u=new SpeechSynthesisUtterance(text); u.voice=thai(); u.lang='th-TH'; u.rate=.95; me.stop=()=>speechSynthesis.cancel(); await new Promise((r,j)=>{ u.onend=r; u.onerror=r; speechSynthesis.speak(u); }); } }
  catch(e){ if(say===me) $('#msg').textContent='เสียงบรรยายใช้ไม่ได้ในขณะนี้ อ่านเรื่องของจุดนี้ได้ด้านล่าง'; } if(say===me) stopSay(); };

// ---------- ตำแหน่งจริง (GPS)
// พิกัดของจุด: ค่าที่วัดหน้างาน (gps ใน data.js หรือที่บันทึกในเครื่องนี้) ถ้าไม่มีจึงคำนวณจากแผนที่
const saved=(()=>{ try{ return JSON.parse(localStorage.getItem('songkhla-gps'))||{}; }catch{ return {}; } })();
const KX=111320*Math.cos(ANCHOR.lat*Math.PI/180), KY=110574;
const toPx=(lat,lng)=>[ANCHOR.at[0]+(lng-ANCHOR.lng)*KX/M_PER_PX,ANCHOR.at[1]-(lat-ANCHOR.lat)*KY/M_PER_PX], toLL=p=>[ANCHOR.lat-(p[1]-ANCHOR.at[1])*M_PER_PX/KY,ANCHOR.lng+(p[0]-ANCHOR.at[0])*M_PER_PX/KX];
const LL=s=>saved[s.id]||s.gps||toLL(s.at), metres=(a,b)=>Math.hypot((a[0]-b[0])*KY,(a[1]-b[1])*KX);
const tell=(t,...btn)=>{ const e=$('#gmsg'); e.hidden=!t; e.querySelector('p').textContent=t||''; e.querySelector('div').replaceChildren(...btn.map(([n,f,c])=>{ const b=document.createElement('button'); b.textContent=n; b.className=c||'o'; b.onclick=()=>{ tell(); f(); }; return b; })); };
function startGPS(shift){ if(GPS.on) return; Object.assign(GPS,{on:true,zone:undefined,p:null,shift:shift||null,t:0,text:'กำลังหาตำแหน่ง'}); anim=null; A.focus(null); A.play().then(ui); if(!NAV.on){ app(true); if(!small.matches) $('#walk').scrollIntoView(); } document.body.classList.add('gps'); gb.textContent='หยุดใช้ตำแหน่งจริง'; ui();
  GPS.id=navigator.geolocation.watchPosition(fix,e=>{ if(e.code!==1){ GPS.text='กำลังหาสัญญาณตำแหน่ง'; ui(); return; } // สัญญาณหลุดชั่วคราว: รอต่อ ไม่เลิกเดิน
    stopGPS(); tell('เบราว์เซอร์ยังไม่ได้รับอนุญาตให้ใช้ตำแหน่ง เปิดสิทธิ์ตำแหน่งของเว็บนี้ในการตั้งค่าเบราว์เซอร์ แล้วลองใหม่',['ลองใหม่',()=>startGPS(),'r'],['เดินจำลองแทน',sim]); },{enableHighAccuracy:true,maximumAge:1000,timeout:25000});
  clearTimeout(GPS.wait); GPS.wait=setTimeout(()=>{ if(GPS.on&&!GPS.p) tell('ยังหาตำแหน่งไม่ได้ ลองออกไปที่โล่ง หรือเปิดบริการตำแหน่งของเครื่อง',['รอต่อ',()=>{},'r'],['เดินจำลองแทน',()=>{ stopGPS(); sim(); }]); },20000);
  const lock=()=>navigator.wakeLock?.request('screen').then(w=>{ if(GPS.on) GPS.lock=w; else w.release(); }).catch(()=>{}); lock(); GPS.vis=()=>{ if(!document.hidden) lock(); }; document.addEventListener('visibilitychange',GPS.vis); }
function stopGPS(){ if(!GPS.on) return; clearTimeout(GPS.wait); navigator.geolocation.clearWatch(GPS.id); GPS.lock?.release().catch(()=>{}); document.removeEventListener('visibilitychange',GPS.vis); Object.assign(GPS,{on:false,text:'',lock:null}); document.body.classList.remove('gps'); gb.textContent='ใช้ตำแหน่งจริง'; A.setVol(1); if(!drag) place(snap(pos).q); A.focus(cur); marks(); ui(); }
const sim=()=>{ if(NAV.want){ const s=NAV.want; NAV.want=null; openNav(s,true); return; } app(true); select(STOPS[0],{play:true}); if(!small.matches) $('#walk').scrollIntoView(); };
function fix(g){ if(!GPS.on) return; if(!GPS.p) tell(); let {latitude:la,longitude:ln,accuracy:ac,heading:hd}=g.coords, me_=[la,ln];
  if(GPS.shift===true){ const b=LL(STOPS[0]); GPS.shift=[b[0]-la,b[1]-ln]; } if(GPS.shift) me_=[la+GPS.shift[0],ln+GPS.shift[1]];
  const far=Math.min(...STOPS.map(s=>metres(me_,LL(s)))); if(far>1200){ stopGPS(); A.pause(); ui(); tell(`ตอนนี้คุณอยู่ห่างจากเมืองเก่าสงขลาราว ${Math.round(far/1000).toLocaleString('th-TH')} กิโลเมตร`,['ทดสอบ GPS จากตรงนี้',()=>{ startGPS(true); if(NAV.want) openNav(NAV.want); },'r'],['เดินจำลอง',sim]); return; }
  // เฉลี่ยตามความแม่นยำ: สัญญาณแม่นขยับเร็ว สัญญาณแกว่งขยับช้า
  const first=!GPS.p, k=GPS.p?Math.max(.18,Math.min(1,12/ac)):1; GPS.p=GPS.p?GPS.p.map((v,i)=>v+(me_[i]-v)*k):me_; const D=STOPS.map(s=>[s,metres(GPS.p,LL(s))]).sort((a,b)=>a[1]-b[1]), [n,d]=D[0], R=(n.radius||22)+Math.min(ac,20)*.4, z=GPS.zone, zd=z?metres(GPS.p,LL(z)):1e9;
  const px=toPx(...GPS.p), q=snap(px); place(q.d*M_PER_PX<14?q.q:px); $('#acc').setAttribute('r',Math.min(160,ac/M_PER_PX)); const ar_=$('#dir'); ar_.style.display=hd>=0&&g.coords.speed>.4?'':'none'; ar_.setAttribute('transform',`rotate(${hd||0})`);
  if(ac<=60&&d<R&&n!==z&&(!z||zd>d+6)) enter(n); // เข้าเขตอาคารใหม่ เสียงเปลี่ยนเอง
  if(A.cur&&A.cur===GPS.zone){ const e=metres(GPS.p,LL(A.cur)); A.setVol(fade(e-R)); } else if(NAV.on&&A.cur===NAV.to) A.setVol(fade(metres(GPS.p,LL(A.cur))-R));
  const nx=GPS.zone===n&&d<R?null:n; GPS.text=ac>60?`สัญญาณอ่อน ±${Math.round(ac)} ม.`:nx?`${nx.short} อีก ${Math.round(d)} ม.`:`ถึงแล้ว ±${Math.round(ac)} ม.`; if(GPS.shift) GPS.text='ทดสอบ · '+GPS.text; if(NAV.on) NAV.update(pos,{course:hd>=0?hd*Math.PI/180:null,speed:g.coords.speed,radius:R,text:ac>60?GPS.text:null}); else if(first&&NAV.want){ const s=NAV.want; NAV.want=null; openNav(s); } if(performance.now()-(GPS.mk||0)>4000){ GPS.mk=performance.now(); marks(); } ui(); }
function enter(n){ GPS.zone=n; cur=n; stopSay(); show(); A.focus(n); A.setVol(1); navigator.vibrate?.([30,60,30]); if(NAV.on&&NAV.to!==n) pass(n); }
let pt; function pass(n){ const e=$('#npass'); e.hidden=false; e.querySelector('span').textContent='กำลังผ่าน '+n.short; clearTimeout(pt); pt=setTimeout(()=>e.hidden=true,9000); }
const pol=document.permissionsPolicy||document.featurePolicy, gb=$('#gps'), canGPS=!!navigator.geolocation&&isSecureContext&&(!pol||pol.allowsFeature('geolocation'))&&window.top===window;
const askGPS=()=>{ tell(); canGPS?startGPS():tell('ตำแหน่งจริงใช้ได้เมื่อเปิดเว็บจริงบนมือถือ หน้าตัวอย่างนี้อ่านตำแหน่งไม่ได้: '+(window.SITE||'')); };
gb.onclick=()=>GPS.on?stopGPS():askGPS(); $('#begingps').onclick=askGPS;
// ---------- นำทาง
const NAV=makeNav({$,route,snap,onClose:()=>{ stopWalk(); view(); marks(); },onSim:()=>{ WALK.run=!WALK.run; WALK.t=performance.now(); simUI(); if(WALK.run) requestAnimationFrame(walk); },
  onArrive:s=>{ if(!GPS.on) enter(s); stopWalk(); $('#npass').hidden=true; }});
NAV.pick=s=>{ if(s!==NAV.to){ NAV.retarget(s); if(!GPS.on&&!WALK.run){ WALK.run=true; WALK.t=performance.now(); requestAnimationFrame(walk); } simUI(); } };
// เพลงที่เดินจากมาค่อย ๆ เบา ส่วนเพลงของจุดหมายดังขึ้นเมื่อใกล้ถึง
function fade(d){ d=Math.max(0,d); return A.cur===NAV.to&&NAV.on?Math.max(.4,1-d/220):Math.max(.15,Math.exp(-((d/45)**2))); }
const WALK={run:false,t:0,ff:false}; // เดินจำลอง: ความเร็วคนเดิน 1.1 ม./วินาที หรือเร่ง 8 เท่า
function simUI(){ $('#nsim').textContent=WALK.run?'หยุดเดิน':'เดินจำลองต่อ'; }
function stopWalk(){ WALK.run=false; simUI(); }
function walk(now){ if(!WALK.run||!NAV.on||GPS.on) return; const dt=Math.min(.1,(now-WALK.t)/1000); WALK.t=now; let g=1.1*8*dt/M_PER_PX; const r=route(snap(pos).q,NAV.to.at); let p=r[0]; for(let i=1;i<r.length;i++){ const l=dist(p,r[i]); if(l>=g){ p=[p[0]+(r[i][0]-p[0])*g/l,p[1]+(r[i][1]-p[1])*g/l]; g=0; break; } g-=l; p=r[i]; }
  const [n,d]=place(p); if(d*M_PER_PX<22&&n!==GPS.zone&&n!==NAV.to) enter(n); else if(d*M_PER_PX>30) GPS.zone=null; if(A.cur) A.setVol(fade(dist(p,A.cur.at)*M_PER_PX-22)); NAV.update(p); requestAnimationFrame(walk); }
function openNav(s,simulate){ stopSay(); tell(); if(!NAV.open(s,pos,{sim:!GPS.on})){ $('#msg').textContent='อุปกรณ์นี้แสดงหน้านำทาง 3D ไม่ได้ ใช้แผนที่แทนได้ตามปกติ'; return; } if(!GPS.on){ const [z,zd]=place(snap(pos).q); GPS.zone=zd*M_PER_PX<30?z:null; WALK.run=true; WALK.t=performance.now(); A.play().then(ui); requestAnimationFrame(walk); } simUI(); }
// อยู่หน้างาน: ใช้ตำแหน่งจริง / เปิดบนคอมหรือหน้าตัวอย่าง: เดินจำลอง
function navTo(s){ if(GPS.on&&GPS.p){ openNav(s); return; } if(canGPS&&matchMedia('(pointer:coarse)').matches){ NAV.want=s; if(!GPS.on) startGPS(); } else openNav(s,true); }
$('#nsee').onclick=()=>{ cur=NAV.to; NAV.close(); show(); if(small.matches){ app(true); setView('stop'); } else $('.st').scrollIntoView({block:'start'}); };
$('#nar').onclick=()=>{ cur=NAV.to; NAV.close(); show(); openAR(NAV.to.qr&&GPS.on?'scan':undefined); };
$('#nnext').onclick=()=>{ const s=suggest(NAV.to).next; NAV.retarget(s); $('#nav').classList.toggle('sim',!GPS.on); if(!GPS.on){ WALK.run=true; WALK.t=performance.now(); requestAnimationFrame(walk); } simUI(); };
$('#npass').onclick=()=>{ $('#npass').hidden=true; cur=GPS.zone||cur; NAV.close(); show(); if(small.matches){ app(true); setView('stop'); } };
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
const AR=makeAR({A,calm,onUI:ui,onStop:s=>{ if(s!==cur) select(s); if(!GPS.on) place([...s.at]); marks(); }});
const openAR=how=>{ stopSay(); document.body.classList.add('busy'); requestAnimationFrame(()=>setTimeout(()=>{ AR.open(cur,how); document.body.classList.remove('busy'); },20)); };
$('#aropen').onclick=()=>openAR(); $$('[data-scan]').forEach(b=>b.onclick=()=>openAR('scan'));
let pre; const warm=()=>{ clearTimeout(pre); const s=cur; pre=setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>{ if(s===cur&&!NAV.on) AR.prepare(s); }),1800); };
$('#sign').onclick=()=>{ $('#qname').textContent=cur.name; $('#qr').innerHTML=qrSVG(siteURL()+arHash(cur)); $('#qdlg').showModal(); }; $('#qx').onclick=()=>$('#qdlg').close();

// ---------- โหมดเดินเต็มจอบนมือถือ และมุมมองแผนที่
const small=matchMedia('(max-width:900px),(max-height:520px)'); let follow=true;
let appView='map'; function inApp(){ return document.body.classList.contains('app'); }
function app(on){ on=on&&small.matches; follow=true; document.body.classList.toggle('app',on); if(on) setView('map'); view(); toCard(cur); }
let prev='map'; function setView(v){ if(v==='stop'&&appView!=='stop') prev=appView; appView=v; $('#walkapp').dataset.view=v; $$('#tabs [data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v)); $('.st').scrollTop=0; if(v==='map'){ view(); toCard(cur); } if(v==='list') rows(); }
$$('#tabs [data-v]').forEach(b=>b.onclick=()=>setView(b.dataset.v)); $('#back').onclick=()=>setView(prev);
// การ์ดเลื่อนด้านล่างแผนที่
$('#cards').innerHTML=STOPS.map(s=>`<button data-id="${s.id}"><img src="${img(s)}" alt="" loading="lazy" width="1200" height="900"><span><small></small><b>${s.n} ${s.short}</b><i>${GUIDE[s.id][0]}</i></span></button>`).join('');
$('#cards').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const s=by[b.dataset.id]; if(s!==cur||!A.playing) select(s,{play:true,stay:true}); setView('stop'); };
let auto=0,ct; function toCard(s){ if(!inApp()||appView!=='map') return; const b=$(`#cards [data-id="${s.id}"]`), c=$('#cards'); auto=performance.now(); c.scrollTo({left:b.offsetLeft-(c.clientWidth-b.offsetWidth)/2,behavior:calm?'auto':'smooth'}); }
$('#cards').addEventListener('scroll',()=>{ clearTimeout(ct); ct=setTimeout(()=>{ const c=$('#cards'), x=c.scrollLeft+c.clientWidth/2, b=[...c.children].sort((a,b)=>Math.abs(a.offsetLeft+a.offsetWidth/2-x)-Math.abs(b.offsetLeft+b.offsetWidth/2-x))[0]; if(b&&performance.now()-auto>700) peek(by[b.dataset.id]); },140); });
let peeked=null; function peek(s){ peeked=s; $$('.pin').forEach(p=>p.classList.toggle('pk',p.dataset.id===s.id)); $('#go').setAttribute('d',line([pos,...route(snap(pos).q,s.at)])); if(follow) view(s.at); }
// รายการ
let sort='route'; function rows(){ if(!$('#rows')) return; const g=suggest(), L=[...STOPS]; if(sort==='near') L.sort((a,b)=>far(a)-far(b)); $('#rows').innerHTML=L.map(s=>`<li><button data-play="${s.id}" aria-label="ฟังเพลง ${s.short}"><img src="${img(s)}" alt="" width="120" height="90"><i>${A.playing&&A.cur===s?'❚❚':'▶'}</i></button><button data-id="${s.id}"><small class="${s===g.next&&!g.done?'rec':''}">${heard.has(s.id)?'ฟังแล้ว':s===g.next?'แนะนำต่อไป':'ยังไม่ได้ฟัง'}</small><b>${s.n} ${s.short}</b><span>${GUIDE[s.id][0]}</span></button><em>${metre(far(s))}</em></li>`).join(''); $$('#cards button').forEach(b=>{ const s=by[b.dataset.id]; b.querySelector('small').textContent=(heard.has(s.id)?'ฟังแล้ว · ':s===g.next&&!g.done?'แนะนำต่อไป · ':'')+metre(far(s)); }); }
$('#rows').onclick=e=>{ const p=e.target.closest('[data-play]'), b=e.target.closest('[data-id]'); if(p){ const s=by[p.dataset.play]; if(A.playing&&A.cur===s) A.pause(); else select(s,{play:true,stay:true}); ui(); rows(); } else if(b) select(by[b.dataset.id],{play:true}); };
$$('#sort button').forEach(b=>b.onclick=()=>{ sort=b.dataset.s; $$('#sort button').forEach(x=>x.setAttribute('aria-pressed',x===b)); rows(); });
$('#reset').onclick=()=>{ heard.clear(); store.set({heard:[]}); marks(); };
function view(c){ const on=inApp()&&follow; if(on){ const b=svg.getBoundingClientRect(); if(!b.width) return; const p=c||pos, w=430, h=w*b.height/b.width; svg.setAttribute('viewBox',`${p[0]-w/2} ${p[1]-h*.4} ${w} ${h}`); } else svg.setAttribute('viewBox',inApp()?'-20 -90 840 1300':'0 0 800 945'); svg.classList.toggle('near',on); $('#zoom').textContent=follow?'ทั้งเมือง':'ตามตัวฉัน'; }
$('#zoom').onclick=()=>{ follow=!follow; view(); }; $('#exit').onclick=()=>{ app(false); scrollTo(0,0); }; $('#enter').onclick=()=>app(true); small.addEventListener('change',()=>{ if(!small.matches) app(false); }); addEventListener('resize',()=>view());

// ---------- เริ่ม
let ht=0; setInterval(()=>{ const t=A.time(); if(A.playing&&!A.held&&A.cur&&!A.loading){ if(ht.s!==A.cur) ht={s:A.cur,n:0}; if(++ht.n===48&&!heard.has(A.cur.id)){ heard.add(A.cur.id); store.set({heard:[...heard]}); marks(); } } // ฟังครบ 12 วินาทีนับว่าฟังแล้ว
  $('#seek').value=t; $('#bars').style.setProperty('--p',t/64); $('#tm').textContent=`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`; $('#bars').querySelectorAll('i').forEach((b,i)=>b.classList.toggle('past',i/96<t/64)); },250);
const fromHash=()=>STOPS.find(s=>hash(s)===location.hash);
const scanned=arFrom(location.hash), h0=scanned||fromHash(); cur=h0||STOPS[0]; ready=true; show(); place([...cur.at]); A.focus(cur); ui();
let back=null; try{ back=JSON.parse(sessionStorage.getItem('ar')); sessionStorage.removeItem('ar'); }catch{} // หน้าโหลดใหม่หลังอนุญาตกล้อง
if(back&&by[back[0]]){ select(by[back[0]]); AR.open(cur,back[1]?'ask':'view'); } else if(scanned) AR.open(scanned,'ask'); // มาจากการสแกนป้าย
else if(h0) $('#walk').scrollIntoView();
marks();
addEventListener('hashchange',()=>{ const q=arFrom(location.hash), s=q||fromHash(); if(!s) return; if(s!==cur) select(s,{push:false}); if(q) AR.open(q,'ask'); });
}
