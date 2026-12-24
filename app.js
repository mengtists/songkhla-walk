{
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)], P=(x,y)=>x+' '+y, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const by=Object.fromEntries(STOPS.map(s=>[s.id,s])), hash=s=>'#stop-'+s.id.toLowerCase();
const store={get(){try{return JSON.parse(localStorage.getItem('songkhla-walk'))||{}}catch{return{}}},set(v){try{localStorage.setItem('songkhla-walk',JSON.stringify({...store.get(),...v}))}catch{}}};

// ---------- ส่วนเสริมที่อาจโหลดไม่มา: หน้าเว็บต้องทำงานต่อได้
const part=(name,make,spare)=>{ try{ return make(); }catch(e){ console.error(name,e); return spare; } };
const A=part('audio',()=>new Walk(),null)||new Proxy({t:{},pos:0,playing:false,cur:null,dead:true,time:()=>0,level:()=>0,play:async()=>A.onerror(A.cur||cur),focus(s){ A.cur=s; },clip:async()=>{ throw 0; },narrate:async()=>{ throw 0; }},{get:(t,k)=>k in t?t[k]:()=>{}});
// ค่าที่หลายส่วนใช้ร่วมกันประกาศที่นี่ทั้งหมด ฟังก์ชันด้านล่างจึงไม่มีทางอ่านตัวแปรก่อนถูกสร้าง
const small=matchMedia('(max-width:900px),(max-height:520px)'), wide=()=>!small.matches;
let NAV={on:false,open:()=>false,close(){},update(){},status(){},retarget(){}}, AR=null, COVER=null;
let drag=false, ready=false, cur=STOPS[0], heard=new Set((store.get().heard||[]).filter(id=>by[id])), pos=[...cur.at], say=null, manual=false, ended=null;
let appView='map', tab='home', sort='route', filter='all', lvl='peek', from='peek', turnBack=false;
const GPS={on:false,text:''}, LOC={mode:'explore',base:STOPS[0],qr:null}, WALK={run:false,t:0,to:null};
const TEAM=/[?&]team/.test(location.search)||location.hash==='#team';
const inApp=()=>document.body.classList.contains('app'), wa=$('#walkapp');
const nn=s=>s.n==='★'?'★':String(s.n).padStart(2,'0'), img=s=>`img/${s.id}.webp?v=54`;
// ชื่อยาวตัดบรรทัดตามคำ ไม่ผ่ากลางคำ
const CUT={'ห้องสมุดยับเอี่ยนฉ่อย':['ห้องสมุด','ยับเอี่ยนฉ่อย'],'โรงหนังสหภาพยนตร์':['โรงหนัง','สหภาพยนตร์'],'ศาลเจ้าพ่อหลักเมือง':['ศาลเจ้าพ่อ','หลักเมือง'],'ศาลเจ้าพ่อหลักเมืองสงขลา':['ศาลเจ้าพ่อ','หลักเมือง','สงขลา'],'ประตูเมืองเก่าสงขลา':['ประตูเมืองเก่า','สงขลา'],'ท่าเทียบเรือริมทะเลสาบ':['ท่าเทียบเรือ','ริมทะเลสาบ'],'วัดกลาง (วัดมัชฌิมาวาส)':['วัดกลาง','(วัดมัชฌิมาวาส)']}, nm=t=>(CUT[t]||t.split(' ')).map(x=>`<span class="nw">${x}</span>`).join(CUT[t]?'<wbr>':' ');

// ---------- ข้อความแจ้ง: ขึ้นใกล้ปุ่มที่เพิ่งกด (จอใหญ่) หรือเหนือเมนูล่าง (มือถือ) มีทางไปต่อเสมอ
let hit=null, nt; addEventListener('click',e=>{ hit=e.target.closest('button,a,.pin')||hit; },true);
function note(t,...btn){ const e=$('#note'); clearTimeout(nt); e.hidden=!t; if(!t) return; e.querySelector('p').textContent=t; e.querySelector('div').replaceChildren(...btn.map(([n,f,c])=>{ const b=document.createElement('button'); b.textContent=n; b.className=c||'o'; b.onclick=()=>{ note(); f?.(); }; return b; }));
  e.style.cssText=''; if(wide()&&hit?.isConnected&&!NAV.on){ const r=hit.getBoundingClientRect(), w=e.offsetWidth, h=e.offsetHeight; if(r.width&&r.bottom>0&&r.top<innerHeight){ const y=r.bottom+10+h<innerHeight?r.bottom+10:Math.max(10,r.top-h-10); e.style.cssText=`left:${Math.max(16,Math.min(innerWidth-w-16,r.left))}px;top:${y}px;bottom:auto`; } }
  if(!btn.length) nt=setTimeout(()=>note(),8000); }
$('#notex').onclick=()=>note();
addEventListener('offline',()=>note('ขณะนี้ไม่มีอินเทอร์เน็ต เพลงที่เคยเปิดแล้วยังฟังต่อได้')); addEventListener('online',()=>note('กลับมาออนไลน์แล้ว'));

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
const RN=[['นครนอก',258,452,77],['นครใน',303,512,77],['นางงาม',511,447,78],['นางงาม',447,138,77],['ไทรบุรี',612,470,75],['สายบุรี',340,62,-9],['ยะหริ่ง',398,203,-13],['หนองจิก',420,330,-9],['ปัตตานี',480,602,-13],['ยะลา',610,672,-9],['พัทลุง',742,791,-9]];
const YB=k=>MAPB[k][1], XB=k=>MAPB[k][0]; // อาคารอยู่ในภาพ img/map.webp แล้ว (work/mapr.py) ที่นี่วางเฉพาะป้ายและพื้นที่กด
svg.innerHTML=`<rect class="water" x="-1500" y="-1500" width="4000" height="4500"/><path class="land" d="M19.6-80L-300-1500H2500V3000H1200L390 1150H870V-80H22Z"/><path class="land" d="M40-83H873V1153H425V900H760V20H40Z"/><image href="img/map.webp?v=54" x="-70" y="-80" width="940" height="1230" preserveAspectRatio="none"/>
<g class="legs" aria-hidden="true">${legs.map((l,i)=>`<path data-i="${i}" d="${line(l)}"/>`).join('')}</g><g class="rn"><text transform="translate(70 610) rotate(-90)" class="lk">ทะเลสาบสงขลา</text>${RN.map(([n,x,y,r])=>`<text transform="translate(${x} ${y}) rotate(${r})" dy="5">ถ.${n}</text>`).join('')}<g class="north" transform="translate(70 985)"><path d="M0-34L20 24L0 10Z"/><path d="M0-34L-20 24L0 10Z"/></g></g><path id="go"/>
<g id="pins">${STOPS.map(s=>{ const x=XB(s.id),y=YB(s.id),z=MAPB[s.id][2], bx=x-2.7*z, by=y+(s.id==='03'?-6.3:s.id==='0X'?1.3:s.id==='05'?3.1:.9)*z; return `<g class="pin" data-id="${s.id}" role="button" tabindex="0" aria-label="${s.name}"><rect class="hit" x="${x-3.6*z}" y="${y-5*z}" width="${7.2*z}" height="${7*z}"/><g transform="translate(${bx} ${by})"><g class="bd"><path class="hl_" d="M0-25A25 25 0 1 1-.1-25Z"/><ellipse class="sd" cx="2" cy="5" rx="16" ry="15"/>${s.n==='★'?'<path class="dot" d="M0-19L19 0L0 19L-19 0Z"/>':'<circle class="dot" r="15"/>'}<path class="sq" d="M-17-17H17V17H-17Z"/><text class="num" y="6">${s.n}</text><g class="ck"><circle cx="13" cy="-13" r="9"/><path d="M9-13l3 3 5-6"/></g></g></g><text class="lab" x="${bx+20}" y="${by+6}">${s.short}</text></g>`; }).join('')}</g>
<g id="me"><circle id="acc" r="0"/><path id="dir" d="M0-34L11-16H-11Z" style="display:none"/><circle class="aura" r="42"/><circle class="aura b" r="42"/><circle class="body" r="13"/></g>`;
const me=$('#me');
function place(p){ pos=p; me.setAttribute('transform',`translate(${p[0]} ${p[1]})`); if(!drag&&ready&&follow) view(); let s=null,d=1e9; for(const x of STOPS){ const q=dist(p,x.at); if(q<d){ d=q; s=x; } } return [s,d]; }
function toMap(x,y){ const r=svg.createSVGPoint(); r.x=x; r.y=y; const q=r.matrixTransform(svg.getScreenCTM().inverse()); return [q.x,q.y]; }
// มุมมอง: กึ่งกลางและความกว้างเป็นหน่วยแผนที่ จุดที่มองอยู่กลางพื้นที่ที่แผงด้านล่างไม่บัง
var follow=true; const VB={x:410,y:510,w:0}; let vraf=0;
const box=()=>{ const b=svg.getBoundingClientRect(), sv=inApp()&&lvl!=='full'?sheetPx(lvl):0, top=inApp()?20:96; return b.width?{w:b.width,h:b.height,k:Math.max(.2,(top+b.height-sv)/2/b.height),free:Math.max(120,b.height-sv-top)}:null; };
function draw(){ const b=box(); if(!b) return; const h=VB.w*b.h/b.w; VB.x=Math.max(-20,Math.min(840,VB.x)); VB.y=Math.max(0,Math.min(1120,VB.y)); svg.setAttribute('viewBox',`${(VB.x-VB.w/2).toFixed(1)} ${(VB.y-h*b.k).toFixed(1)} ${VB.w.toFixed(1)} ${h.toFixed(1)}`); const s=b.w/VB.w; svg.classList.toggle('near',s>.62); svg.style.setProperty('--z',Math.max(1,Math.min(2.1,.8/s))); }
function fly(t){ cancelAnimationFrame(vraf); const a={...VB}, t0=performance.now(), go=n=>{ const k=calm||!a.w?1:Math.min(1,(n-t0)/280), e=1-(1-k)**3; for(const q in t) VB[q]=a[q]+(t[q]-a[q])*e; draw(); if(k<1) vraf=requestAnimationFrame(go); }; go(calm||!a.w?1e12:t0); }
const fitW=()=>{ const b=box(); return b?Math.max(790,960*b.w/b.free):800; };
function view(c){ const b=box(); if(!b) return; if(!inApp()&&VB.w>=0&&(!VB.w||VB.w>fitW()*.9)){ whole(); follow=true; return; } const p=c||(here()||WALK.run||drag?pos:cur.at); fly({x:p[0],y:p[1],w:inApp()?Math.min(fitW(),b.w/.72):VB.w}); }
function whole(){ follow=false; fly({x:inApp()?432:405,y:505,w:fitW()*(inApp()?1.06:1)}); }
function zoomBy(k,x,y){ const b=box(); if(!b) return; const w=Math.max(170,Math.min(fitW()*1.15,VB.w/k)); if(x!==undefined){ const p=toMap(x,y), f=w/VB.w; VB.x=p[0]+(VB.x-p[0])*f; VB.y=p[1]+(VB.y-p[1])*f; VB.w=w; draw(); } else fly({w}); }
$('#zin').onclick=()=>zoomBy(1.5); $('#zout').onclick=()=>zoomBy(1/1.5); $('#zoom').onclick=()=>{ if(!inApp()||VB.w<fitW()*.97) whole(); else { follow=true; view(); } }; $('#cen').onclick=()=>{ follow=true; view(); };
let tap2=0; svg.addEventListener('pointerup',e=>{ if(moved||e.target.closest('.pin')||LOC.mode==='sim') return; const n=performance.now(); if(n-tap2<320){ tap2=0; follow=false; zoomBy(1.6,e.clientX,e.clientY); } else tap2=n; });
const pts=new Map(); let gap0=0, moved=false, p0=null;
svg.addEventListener('pointerdown',e=>{ cancelAnimationFrame(vraf); pts.set(e.pointerId,[e.clientX,e.clientY]); p0=[e.clientX,e.clientY]; if(pts.size===1){ moved=false; if(LOC.mode==='sim'&&!e.target.closest('.pin')){ const m=toMap(e.clientX,e.clientY), s=VB.w/svg.clientWidth; drag=dist(m,pos)<34*s; } } else { drag=false; const [a,b]=[...pts.values()]; gap0=Math.hypot(a[0]-b[0],a[1]-b[1]); } });
svg.addEventListener('pointermove',e=>{ const q=pts.get(e.pointerId); if(!q) return; const n=[e.clientX,e.clientY]; if(!moved&&Math.hypot(n[0]-p0[0],n[1]-p0[1])>7){ moved=true; try{ svg.setPointerCapture(e.pointerId); }catch{} } if(!moved) return; pts.set(e.pointerId,n);
  if(pts.size===2){ const [a,b]=[...pts.values()], g=Math.hypot(a[0]-b[0],a[1]-b[1]); if(gap0) zoomBy(g/gap0,(a[0]+b[0])/2,(a[1]+b[1])/2); gap0=g; follow=false; return; }
  if(drag){ stopWalk(); A.arm(); near(place(snap(toMap(...n)).q)); return; } const s=VB.w/svg.clientWidth; follow=false; VB.x-=(n[0]-q[0])*s; VB.y-=(n[1]-q[1])*s; draw(); });
for(const k of ['pointerup','pointercancel']) svg.addEventListener(k,e=>{ pts.delete(e.pointerId); gap0=0; drag=false; });
svg.addEventListener('wheel',e=>{ if(!inApp()&&!e.ctrlKey) return; e.preventDefault(); follow=false; zoomBy(Math.exp(-e.deltaY*.0018),e.clientX,e.clientY); },{passive:false});
svg.addEventListener('click',e=>{ if(moved) return; const pin=e.target.closest('.pin'); if(pin){ select(by[pin.dataset.id]); if(small.matches&&lvl==='peek') sheet('peek'); return; } if(LOC.mode==='sim'){ stopWalk(); A.arm(); near(place(snap(toMap(e.clientX,e.clientY)).q)); } else if(inApp()&&lvl==='half') sheet('peek'); });
svg.addEventListener('keydown',e=>{ const p=e.target.closest('.pin'); if(p&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); select(by[p.dataset.id]); } if(e.key==='+'||e.key==='=') zoomBy(1.4); if(e.key==='-') zoomBy(1/1.4); });
svg.addEventListener('focusin',e=>{ const p=e.target.closest('.pin'); if(p&&p.matches(':focus-visible')){ follow=false; const s=by[p.dataset.id]; fly({x:s.at[0],y:s.at[1]}); } });
function near([s,d]){ if(d<34&&s!==GPS.zone) enter(s); else { if(d>60) leave(); path(); } ui(); }
const path=()=>$('#go').setAttribute('d',far(cur)<15?'':line([pos,...route(snap(pos).q,cur.at),cur.pin]));

// ---------- แยกตำแหน่งจริงออกจากตำแหน่งสมมติ
// explore = ยังไม่ใช้ตำแหน่ง วัดระยะจากจุดอ้างอิง   sim = ตัวเดินจำลอง   ask/live/weak/denied/none/away = ตำแหน่งจริง
const GOAC=60, OKAC=35; // เกิน GOAC ไม่ใช้เลย ระหว่างสองค่านี้เพลงและการนำทางทำงาน แต่บอกว่า "น่าจะ"
// // ความคลาดเคลื่อนสูงสุด (เมตร) ที่ยอมบอกว่า "ถึงแล้ว"
const here=()=>GPS.on&&!!GPS.p, sure=()=>here()&&!GPS.shift&&GPS.ac<=OKAC&&performance.now()-GPS.seen<45000;
const arrived=s=>sure()&&GPS.zone===s&&GPS.inz;
function mode(m){ LOC.mode=m; const c=document.body.classList; c.toggle('sim',m==='sim'); c.toggle('gps',GPS.on); if(m!=='sim'&&!GPS.on){ stopWalk(); place([...LOC.base.at]); } $('#simb')?.setAttribute('aria-pressed',m==='sim'); marks(); if(follow&&ready) view(); ui(); }
let farKey='', farC={}; const far=(s,p=pos)=>{ const k=p.join(); if(p===pos){ if(farKey!==k){ farKey=k; farC={}; } return farC[s.id]??=far_(s,p); } return FC[k+s.id]??=far_(s,p); }, FC={}, far_=(s,p)=>{ const n=snap(p); return m(len(route(n.q,s.at))+n.d); }, mins=d=>Math.max(1,Math.ceil(d/65)), metre=d=>d<1000?`${Math.max(5,Math.round(d/5)*5)} ม.`:`${(d/1000).toFixed(1)} กม.`;
const fromT=()=>here()&&!GPS.shift?'ห่างจากคุณ':GPS.shift?'จากจุดทดลอง':LOC.mode==='sim'?'จากตัวเดินจำลอง':'จาก'+(LOC.base===STOPS[0]?'ประตูเมือง':LOC.base.short);
function where(s){ const d=far(s); if(arrived(s)) return 'คุณอยู่ที่นี่แล้ว'; if(d<15&&!here()) return LOC.mode==='sim'?'ตัวเดินจำลองอยู่ที่นี่ ไม่ใช่ตำแหน่งจริง':LOC.qr===s?'คุณสแกนป้ายของที่นี่':'จุดเริ่มของเส้นทางแนะนำ'; return `${fromT()} ${metre(d)} · เดินประมาณ ${mins(d)} นาที`; }
const short=s=>{ const d=far(s); return arrived(s)?'คุณอยู่ที่นี่':d<15&&!here()?(LOC.mode==='sim'?'ตัวเดินจำลอง':'จุดเริ่ม'):metre(d); };
function locText(){ const m=LOC.mode; if(GPS.on){ if(!GPS.p) return 'กำลังหาตำแหน่งของคุณ'; const a=`±${Math.round(GPS.ac)} ม.`; if(GPS.shift) return `ทดลอง GPS ${a} · จุดเริ่มย้ายมาที่ประตูเมือง`; if(performance.now()-GPS.seen>45000) return 'สัญญาณตำแหน่งขาดไป กำลังรอ'; if(GPS.ac>OKAC) return `สัญญาณตำแหน่งอ่อน ${a}`; return GPS.zone&&arrived(GPS.zone)?`ถึง${GPS.zone.short}แล้ว ${a}`:`ตำแหน่งจริง ${a} · ใกล้${GPS.n?.short||''} ${Math.round(GPS.near)} ม.`; }
  return {sim:'เดินจำลอง · ไม่ใช่ตำแหน่งจริง',denied:'ยังไม่ได้รับอนุญาตให้ใช้ตำแหน่ง · สำรวจต่อได้',none:'อ่านตำแหน่งไม่ได้ · สำรวจต่อได้',away:'คุณอยู่นอกพื้นที่เดิน · สำรวจต่อได้'}[m]||'โหมดสำรวจ · ยังไม่ได้ใช้ตำแหน่งจริง'; }

// ---------- ความคืบหน้า: นับแบบเดียวกันทุกหน้า 10 จุดหลัก และจุดพิเศษแยก
const MAIN=STOPS.filter(s=>s.n!=='★'), STAR=STOPS.filter(s=>s.n==='★'), count=l=>l.filter(s=>heard.has(s.id)).length, prog=()=>`ฟังแล้ว ${count(MAIN)}/${MAIN.length}${count(STAR)?' + ★':''}`;
function suggest(f=cur){ const i=STOPS.indexOf(f), rest=[...STOPS.slice(i+1),...STOPS.slice(0,i)].filter(s=>!heard.has(s.id)); const all=rest.length?rest:STOPS.filter(s=>s!==f); return {next:all[0],near:[...all].sort((a,b)=>far(a,f.at)-far(b,f.at))[0],done:!rest.length}; }

// ---------- หน้าสถานที่
$('#strip').innerHTML=STOPS.map(s=>`<button data-id="${s.id}"><img src="${img(s)}" alt="" width="198" height="150" loading="lazy"><span><b>${nn(s)}</b>${nm(s.short)}</span></button>`).join('');
$('#strip').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) select(by[b.dataset.id]); });
function show(){ const s=cur, g=GUIDE[s.id]; stopSay();
  $('#pic').src=img(s); $('#pic').alt='แบบจำลองสามมิติของ'+s.name; $('#sname').innerHTML=nm(s.name); $('#sroad').textContent=s.road; $('#snum').textContent=nn(s)+(s.n==='★'?' จุดพิเศษ':''); $('#ssum').textContent=g[0]; $('#amove').textContent=s.movement;
  $('#story').innerHTML=s.story.slice(0,2).map(p=>`<p>${p}</p>`).join(''); $('#trt').innerHTML=s.story.map(p=>`<p>${p}</p>`).join(''); $('#tr').open=false; $('#slook').innerHTML=g[1].map(x=>`<li>${x}</li>`).join(''); $('#shear').textContent=s.story[2]; $('#sdesc').textContent=`ลักษณะเสียง: ${s.players} คลอด้วยเสียง${s.city} สะท้อนราว ${s.room.rt} วินาที แบบ${s.room.why}`; $('#snote').textContent=s.note||''; $('#splay').textContent=s.players; $('#scity').textContent=s.city; $('#sroom').textContent=`${s.room.why} · สะท้อน ${s.room.rt} วินาที`; $('#sar').textContent=s.ar; $$('[data-qr]').forEach(e=>e.hidden=!s.qr); $('.st').scrollTop=0; if(ready) warm();
  $('#bars').innerHTML=PEAKS[s.id].map(v=>`<i style="height:${12+v*.88}%"></i>`).join('');
  $$('#strip button').forEach(b=>{ const on=b.dataset.id===s.id; b.setAttribute('aria-current',on); if(on){ const c=$('#strip'); c.scrollTo({left:b.offsetLeft-c.clientWidth/2+b.clientWidth/2,behavior:calm?'auto':'smooth'}); } });
  marks(); }
function marks(){ const g=suggest(); $$('.pin').forEach(p=>{ const s=by[p.dataset.id], on=s===cur; p.classList.toggle('on',on); p.classList.toggle('seen',heard.has(s.id)); p.classList.toggle('nx',!g.done&&s===g.next); p.classList.toggle('off',!pass_(s)); p.setAttribute('aria-label',`${s.name}${heard.has(s.id)?' ฟังแล้ว':' ยังไม่ได้ฟัง'}${on?' กำลังเลือก':''}`); }); $$('#strip button').forEach(b=>b.classList.toggle('seen',heard.has(b.dataset.id)));
  path(); $('#sdist').textContent=where(cur).replace('เดินประมาณ','เดิน'); $('#godist').textContent=where(cur); $$('[data-prog]').forEach(e=>e.textContent=prog());
  const opt=(s,t)=>`<button data-id="${s.id}"><img src="${img(s)}" alt="" width="99" height="75" loading="lazy"><span><small>${t}</small><b>${s.short}</b></span><em>เดิน ${mins(far(s,cur.at))} นาที</em></button>`; $('#then').innerHTML=opt(g.next,g.done?'ฟังครบแล้ว เดินซ้ำตามเส้นทาง':'แนะนำต่อไป')+(g.near!==g.next?opt(g.near,'ใกล้ที่นี่ที่สุด'):''); rows(); }
$('#then').onclick=e=>{ const b=e.target.closest('button'); if(b) goStop(by[b.dataset.id]); };
// เลือก = ดูข้อมูล ยังไม่มีเสียง เพลงที่เล่นอยู่เล่นต่อในแถบล่าง
function select(s,{play,push=true}={}){ stopSay(); if(cur!==s) ended=null; cur=s; if(play) listen(s); show(); if(push) try{ history.replaceState(history.state,'',hash(s)); }catch{} follow=true; view(here()||LOC.mode==='sim'?s.at:0); ui(); }
function goStop(s){ if(small.matches){ select(s); $('.st').scrollTop=0; } else { select(s); $('.st').scrollIntoView({block:'start',behavior:calm?'auto':'smooth'}); } $('#sname').focus({preventScroll:true}); }
$('#pv').onclick=()=>select(STOPS[(STOPS.indexOf(cur)+STOPS.length-1)%STOPS.length]); $('#nx').onclick=()=>select(STOPS[(STOPS.indexOf(cur)+1)%STOPS.length]);

// ---------- เสียง: ฟัง พัก เล่นต่อ
function listen(s){ manual=true; ended=null; note(); A.setVol(1); if(A.cur!==s) A.focus(s,true); if(A.pos>=62) A.pos=0; A.play().then(ui); check(); ui(); }
function rest(){ stopSay(); A.pause(); ui(); }                                            // พัก: จำเวลาไว้
function quiet(){ stopSay(); A.pause(); A.pos=0; manual=false; ui(); }                    // หยุดและปิดแถบเพลง
const toggle=()=>{ if(A.playing&&A.cur===cur) rest(); else { stopSay(); listen(cur); } };
$('#hear').onclick=toggle;
$('#ply').onclick=()=>{ if(A.playing) rest(); else { stopSay(); check(); A.play(); ui(); } };
$('#mx').onclick=quiet; $('#mt').onclick=()=>{ if(A.cur) openStop(A.cur); };
let slow; const check=()=>{ clearTimeout(slow); slow=setTimeout(()=>{ if(A.playing&&A.ctx&&A.ctx.state!=='running') note('เบราว์เซอร์ยังไม่เปิดเสียง',['แตะเพื่อเปิดเสียง',()=>{ A.arm(); ui(); },'r']); ui(); },1500); };
$('#seek').oninput=e=>{ const v=+e.target.value; stopSay(); if(A.cur!==cur){ listen(cur); } else if(!A.playing){ A.pos=v; listen(cur); return; } A.seek(v); ui(); };
$('#uvol').oninput=e=>{ A.setVol(A.vol,+e.target.value/100); };
for(const k of ['music','city','echo']) $('#lv-'+k).oninput=e=>A.mix(k,+e.target.value/100);
A.onstate=A.onload=()=>ui(); A.onremote=()=>{ stopSay(); ui(); };
A.onerror=s=>{ ui(); note('โหลดเสียงไม่สำเร็จ กรุณาลองอีกครั้ง',['ลองอีกครั้ง',()=>{ if(A.dead) location.reload(); else { A.err=null; listen(s||cur); } },'r'],['อ่านเรื่องแทน',()=>{ goStop(s||cur); if(small.matches) openStop(s||cur); $('#tr').open=true; $('#tr').scrollIntoView({block:'center'}); }]); };
const seen=new Set(); if('IntersectionObserver' in window){ const io=new IntersectionObserver(l=>{ for(const e of l) e.isIntersecting?seen.add(e.target.id):seen.delete(e.target.id); ui(); },{threshold:.6}); io.observe($('#hear')); io.observe($('#prime')); }
const clock=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const PLAY='M7 4l14 8-14 8z', STOP='M6 4h4v16H6zM14 4h4v16h-4z', GO='M12 2l8 19-8-5-8 5z';
// ปุ่มหลักมีหนึ่งปุ่ม เปลี่ยนตามสถานการณ์
function primary(){ const on=A.cur===cur, g=suggest(); if(A.err===cur.id&&!A.playing) return ['ลองโหลดเพลงอีกครั้ง',PLAY,()=>{ A.err=null; listen(cur); }]; if(on&&A.playing) return A.loading?['กำลังโหลดเสียง',STOP,rest]:['พักเพลง',STOP,rest]; if(on&&A.pos>0) return [`เล่นต่อจาก ${clock(A.pos)}`,PLAY,toggle]; if(ended===cur.id) return [g.done?'ฟังครบทุกจุดแล้ว ฟังอีกครั้ง':'ไป'+g.next.short,g.done?PLAY:GO,()=>g.done?listen(cur):(here()?navTo(g.next):goStop(g.next))]; if(here()&&!GPS.shift&&!arrived(cur)) return ['เริ่มนำทาง',GO,()=>navTo(cur)]; return [heard.has(cur.id)?'ฟังเพลงอีกครั้ง':'ฟังเพลงของที่นี่',PLAY,toggle]; }
$('#prime').onclick=()=>primary()[2]();
function ui(){ const p=A.playing, on=A.cur===cur, here_=p&&on, L=p&&A.loading, c=document.body.classList; c.toggle('playing',!!p&&!L);
  $('#nmute').hidden=!A.cur||!(p||A.pos>0); $('#nmute').classList.toggle('off',!p); $('#nmute span').textContent=p?'พักเพลง':'เล่นต่อ'; $('#nmute').setAttribute('aria-label',p?'พักเพลง':'เล่นเพลงต่อ');
  const see=on&&(seen.has('hear')||seen.has('prime'))&&(wide()||inApp()); c.toggle('mini',!NAV.on&&!!A.cur&&(p||A.pos>0)&&!see); $('#ply').setAttribute('aria-label',p?'พักเพลง':'เล่นเพลงต่อ'); if(A.cur){ $('#pt').textContent=A.cur.short; $('#ps').textContent=(L?'กำลังโหลดเสียง':p?'กำลังเล่น':'พักไว้')+' · '+A.cur.movement; }
  const [t,d]=primary(); $('#prime span').textContent=t; $('#prime').setAttribute('aria-label',t); $('#prime path').setAttribute('d',d); $('#hear').classList.toggle('is',here_); $('#hear').setAttribute('aria-label',here_?'พักเพลง':on&&A.pos>0?'เล่นเพลงต่อ':'เล่นเพลง');
  $('#pst').textContent=A.err===cur.id&&!p?'โหลดเสียงไม่สำเร็จ':here_?(L?'กำลังโหลดเสียง':'กำลังเล่น'):on&&A.pos>0?'พักเพลงไว้':heard.has(cur.id)?'ฟังแล้ว':'ยังไม่ได้ฟัง'; time(); status(); media(); }
function time(){ const t=A.time(); $('#mp').style.width=t/64*100+'%'; const v=A.cur===cur?t:0; if(document.activeElement!==$('#seek')||A.playing) $('#seek').value=v; $('#seek').setAttribute('aria-valuetext',clock(v)+' จาก 1:04'); $('#tm').textContent=clock(v)+' / 1:04'; const n=v/64*96; $('#bars').querySelectorAll('i').forEach((b,i)=>b.classList.toggle('past',i<n)); }
function status(){ const t=locText(); $$('[data-loc]').forEach(e=>{ if(e.textContent!==t) e.textContent=t; }); $('#atitle').textContent=appView==='stop'?cur.short:appView==='list'?'สถานที่':'แผนที่'; $$('.gps_').forEach(b=>{ b.setAttribute('aria-pressed',GPS.on); b.querySelector('span').textContent=GPS.on?'เลิกใช้':'ใช้ตำแหน่ง'; }); }
// ปุ่มเล่นบนหน้าจอล็อก/หูฟัง (เบราว์เซอร์บางตัวไม่แสดงเมื่อเสียงมาจาก Web Audio)
function media(){ const M=navigator.mediaSession; if(!M||!window.MediaMetadata) return; const s=A.cur; if(s&&media.s!==s&&(A.playing||A.pos>0)){ media.s=s; M.metadata=new MediaMetadata({title:s.movement,artist:s.short,album:'สงขลาก้องเมือง',artwork:[{src:new URL(img(s),location.href).href,sizes:'1200x900',type:'image/webp'}]}); } M.playbackState=A.playing?'playing':s&&A.pos>0?'paused':'none'; }
part('media',()=>{ const M=navigator.mediaSession; if(!M) return; for(const [k,f] of [['play',()=>{ if(A.cur){ A.play(); ui(); } }],['pause',rest],['stop',quiet],['seekto',d=>{ A.seek(d.seekTime); ui(); }]]) try{ M.setActionHandler(k,f); }catch{} });

// ---------- เสียงอื่นที่ไม่ใช่เพลง: คำบรรยาย และคลิปลองฟัง (มีได้ทีละเสียง)
const vb=$('#voice');
function stopSay(){ if(!say) return; const s=say; say=null; A.hush(); s.off?.(); }
vb.onclick=async()=>{ if(say?.voice){ const back=say.back; stopSay(); if(back){ A.play(); ui(); } return; } const back=A.playing&&A.cur===cur; stopSay(); const b=vb.querySelector('b'), me={voice:true,back,off(){ b.textContent='ฟังเรื่องเล่า'; vb.classList.remove('is'); }}; note(); A.pause(); say=me; b.textContent='กำลังโหลดเสียง'; vb.classList.add('is'); ui(); let ok=true;
  try{ await A.narrate(cur,()=>say===me,()=>b.textContent=back?'หยุดเล่า แล้วเล่นเพลงต่อ':'หยุดเรื่องเล่า'); }
  catch{ ok=false; if(say===me) note('โหลดเสียงไม่สำเร็จ กรุณาลองอีกครั้ง',['ลองอีกครั้ง',()=>vb.click(),'r'],['อ่านข้อความแทน',()=>{ $('#tr').open=true; $('#tr').scrollIntoView({block:'center'}); }]); }
  if(say===me){ stopSay(); if(back&&ok){ A.play(); } ui(); } };
const TRY=['02','04','05'], tb=$('#try');
$('#trl').innerHTML=TRY.map(id=>{ const s=by[id]; return `<li><button data-t="${id}" aria-pressed="false"><img src="${img(s)}" alt="" width="160" height="120" loading="lazy"><span><b>${nm(s.short)}</b><small>${s.players.split(' ').slice(0,3).join(' ')} · สะท้อน ${s.room.rt} วิ</small><span class="tb" aria-hidden="true">${PEAKS[id].filter((v,i)=>i%2).map(v=>`<i style="height:${14+v*.86}%"></i>`).join('')}</span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PLAY}"/></svg></button></li>`; }).join('');
async function tryout(key){ if(say?.key===key){ stopSay(); return; } stopSay(); if(A.playing) A.pause(); const el=key?$(`#trl [data-t="${key}"]`):tb, lab=key?null:tb.querySelector('b'), ic=el.querySelector('svg path'); let t0=0, iv;
  const me={key,off(){ clearInterval(iv); el.classList.remove('is'); el.setAttribute('aria-pressed',false); el.style.removeProperty('--p'); ic.setAttribute('d',PLAY); el.querySelectorAll('.past').forEach(x=>x.classList.remove('past')); if(lab) lab.textContent='ลองฟัง 15 วินาที'; }}; say=me; el.classList.add('is'); el.setAttribute('aria-pressed',true); if(lab) lab.textContent='กำลังโหลดเสียง'; ui();
  try{ await A.clip(`audio/try${key?'-'+key:''}.mp3`,()=>say===me,()=>{ ic.setAttribute('d',STOP); t0=A.ctx.currentTime; const step=()=>{ const t=Math.min(15,A.ctx.currentTime-t0); el.style.setProperty('--p',t/15); if(lab) lab.textContent=by[TRY[Math.min(2,Math.floor(t/5))]].short; else el.querySelectorAll('.tb i').forEach((x,i)=>x.classList.toggle('past',i/48<t/15)); }; step(); iv=setInterval(step,200); },1.15); if(say===me){ stopSay(); if(!key) note('เพลงเดียวกัน เปลี่ยนไปตามอาคาร',['สำรวจแผนที่',()=>$('#begin').click(),'r'],['เทียบทีละอาคาร',()=>$('#trys').scrollIntoView({behavior:calm?'auto':'smooth'})]); } }
  catch(e){ if(say===me){ stopSay(); note('โหลดเสียงไม่สำเร็จ กรุณาลองอีกครั้ง',['ลองอีกครั้ง',()=>tryout(key),'r'],['สำรวจแผนที่',()=>$('#begin').click()]); } } }
tb.onclick=()=>tryout(''); $('#trl').onclick=e=>{ const b=e.target.closest('button'); if(b) tryout(b.dataset.t); };
$('#begin').onclick=()=>{ stopSay(); if(small.matches) soon(()=>flip(false,()=>setTab('map'))); else $('#walk').scrollIntoView({behavior:calm?'auto':'smooth'}); };

// ---------- ตำแหน่งจริง (GPS)
const saved=(()=>{ try{ return JSON.parse(localStorage.getItem('songkhla-gps'))||{}; }catch{ return {}; } })();
const KX=111320*Math.cos(ANCHOR.lat*Math.PI/180), KY=110574;
const toPx=(lat,lng)=>[ANCHOR.at[0]+(lng-ANCHOR.lng)*KX/M_PER_PX,ANCHOR.at[1]-(lat-ANCHOR.lat)*KY/M_PER_PX], toLL=p=>[ANCHOR.lat-(p[1]-ANCHOR.at[1])*M_PER_PX/KY,ANCHOR.lng+(p[0]-ANCHOR.at[0])*M_PER_PX/KX];
const LL=s=>saved[s.id]||s.gps||toLL(s.at), metres=(a,b)=>Math.hypot((a[0]-b[0])*KY,(a[1]-b[1])*KX);
const pol=document.permissionsPolicy||document.featurePolicy, canGPS=!!navigator.geolocation&&isSecureContext&&(!pol||pol.allowsFeature('geolocation'))&&window.top===window;
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent), safari=iOS&&!/CriOS|FxiOS|EdgiOS|GSA|Line|FBA|Instagram/.test(navigator.userAgent);
const explore=()=>{ NAV.want=null; if(small.matches){ if(!inApp()) setTab('map'); } else $('#walk').scrollIntoView(); };
// บอกเหตุผลก่อนเบราว์เซอร์ถามสิทธิ์ (ครั้งแรกครั้งเดียว)
function askGPS(){ note(); if(!canGPS){ LOC.mode='none'; status(); note('หน้านี้อ่านตำแหน่งไม่ได้ เปิดเว็บจริงบนมือถือเพื่อใช้ตำแหน่ง หรือสำรวจแผนที่ต่อได้',['เดินจำลอง',sim,'r'],['สำรวจแผนที่ต่อ',explore]); return; } if(store.get().loc){ startGPS(); return; }
  note('ขอใช้ตำแหน่ง เพื่อบอกทางและเริ่มเพลงเมื่อคุณเดินถึงอาคาร ตำแหน่งใช้ในเครื่องนี้เท่านั้น ไม่ได้ส่งออก\nใส่หูฟัง แต่เปิดให้ยังได้ยินเสียงรถ',['ใช้ตำแหน่งของฉัน',()=>startGPS(),'r'],['เดินจำลองแทน',sim],['สำรวจแผนที่ต่อ',explore]); }
const how=()=>note(safari?'1. การตั้งค่า iPhone › ความเป็นส่วนตัวและความปลอดภัย › บริการหาที่ตั้ง › เว็บไซต์ Safari › ขณะใช้แอป\n2. กลับมาแตะปุ่มซ้ายของช่องที่อยู่เว็บ › ตั้งค่าเว็บไซต์ › ตำแหน่ง › อนุญาต':'แตะไอคอนหน้าที่อยู่เว็บ › สิทธิ์ › ตำแหน่ง › อนุญาต แล้วตรวจว่าเปิดบริการตำแหน่งของเครื่องอยู่',['ตั้งค่าแล้ว โหลดใหม่',again,'r'],['สำรวจแผนที่ต่อ',explore]);
function denied(){ mode('denied'); note('ยังไม่ได้รับอนุญาตให้ใช้ตำแหน่ง สำรวจแผนที่ต่อได้',['ลองอีกครั้ง',()=>startGPS(),'r'],['วิธีเปิดสิทธิ์',how],['สำรวจแผนที่ต่อ',explore],['เดินจำลอง',sim]); }
function startGPS(shift){ if(GPS.on) return; LOC.qr=null; Object.assign(GPS,{on:true,zone:undefined,p:null,at:0,seen:0,bad:0,near:1e9,shift:shift||null}); stopSay(); A.arm(); if(!NAV.on){ if(small.matches){ if(!inApp()||appView!=='map') setTab('map'); } else $('#walk').scrollIntoView(); } mode('live');
  GPS.id=navigator.geolocation.watchPosition(fix,e=>{ if(e.code!==1){ status(); return; } // สัญญาณหลุดชั่วคราว: รอต่อ ไม่เลิกเดิน
    if(!GPS.p&&!GPS.twice){ GPS.twice=true; const sh=GPS.shift; stopGPS(); setTimeout(()=>startGPS(sh),700); return; } GPS.twice=false; // Safari บางครั้งปฏิเสธครั้งแรกทั้งที่อนุญาตแล้ว
    stopGPS(); denied(); },{enableHighAccuracy:true,maximumAge:0,timeout:25000});
  clearTimeout(GPS.wait); GPS.wait=setTimeout(()=>{ if(GPS.on&&!GPS.p) note('ยังไม่พบตำแหน่งของคุณ สำรวจแผนที่ต่อได้ ถ้าอยู่ในอาคารลองออกไปที่โล่ง',['รอต่อ',null,'r'],['สำรวจแผนที่ต่อ',()=>{ stopGPS(); explore(); }],['เดินจำลอง',()=>{ stopGPS(); sim(); }]); },20000);
  const lock=()=>navigator.wakeLock?.request('screen').then(w=>{ if(GPS.on) GPS.lock=w; else w.release(); }).catch(()=>{}); lock(); GPS.vis=()=>{ if(!document.hidden) lock(); }; document.addEventListener('visibilitychange',GPS.vis); }
function stopGPS(m='explore'){ if(!GPS.on) return; clearTimeout(GPS.wait); navigator.geolocation.clearWatch(GPS.id); GPS.lock?.release().catch(()=>{}); document.removeEventListener('visibilitychange',GPS.vis); Object.assign(GPS,{on:false,p:null,zone:null,shift:null,lock:null}); mode(m); }
function fix(g){ if(!GPS.on) return; if(!GPS.p){ note(); store.set({loc:1}); } let {latitude:la,longitude:ln,accuracy:ac,heading:hd}=g.coords, me_=[la,ln];
  if(GPS.shift===true){ const b=LL(STOPS[0]); GPS.shift=[b[0]-la,b[1]-ln]; } if(GPS.shift) me_=[la+GPS.shift[0],ln+GPS.shift[1]];
  const off=Math.min(...STOPS.map(s=>metres(me_,LL(s)))); if(off>1200){ stopGPS('away'); note(`คุณอยู่ห่างจากเมืองเก่าสงขลาราว ${Math.round(off/1000).toLocaleString('th-TH')} กิโลเมตร ลองเดินจริงได้โดยย้ายจุดเริ่มมาไว้ที่ประตูเมือง`,['ลองเดินด้วย GPS จากตรงนี้',()=>startGPS(true),'r'],['เดินจำลอง',sim],['สำรวจแผนที่ต่อ',explore]); return; }
  // กรองตำแหน่ง (Kalman): เชื่อค่าใหม่ตามความแม่นยำที่ดาวเทียมบอก ตัดค่าที่กระโดดเกินความเร็วคนเดิน
  const now=performance.now(), sp=g.coords.speed>=0?g.coords.speed:null, gap=Math.min(20,(now-(GPS.at||now))/1000); GPS.ac=ac; GPS.seen=now; if(GPS.p){ const jump=metres(me_,GPS.p); if((ac>90||jump>Math.max(25,ac*1.5,gap*6))&&(GPS.bad=(GPS.bad||0)+1)<4){ gpsUI(); return; } } GPS.bad=0; GPS.at=now;
  const first=!GPS.p, r2=Math.max(3,ac)**2, v2=GPS.p?GPS.v+((sp===null?1.2:Math.max(.25,sp))**2)*Math.max(.2,gap)*1.6+Math.max(0,metres(me_,GPS.p)-ac)**2:1e9, k=v2/(v2+r2); GPS.v=(1-k)*v2; GPS.p=GPS.p?GPS.p.map((v,i)=>v+(me_[i]-v)*k):me_; const D=STOPS.map(s=>[s,metres(GPS.p,LL(s))]).sort((a,b)=>a[1]-b[1]), [n,d]=D[0], R=(n.radius||22)+Math.min(ac,20)*.4, z=GPS.zone, zd=z?metres(GPS.p,LL(z)):1e9;
  const px=toPx(...GPS.p), q=snap(px); place(q.d*M_PER_PX<14?q.q:px); $('#acc').setAttribute('r',Math.min(160,ac/M_PER_PX)); const ar_=$('#dir'); ar_.style.display=hd>=0&&g.coords.speed>.4?'':'none'; ar_.setAttribute('transform',`rotate(${hd||0})`);
  const ok=ac<=GOAC; GPS.n=n; GPS.near=d; GPS.R=R;
  if(ok&&d<R&&n!==z&&(!z||zd>d+6)) enter(n); // เข้าเขตอาคารใหม่ เสียงเปลี่ยนเอง เฉพาะเมื่อตำแหน่งแม่นพอ
  { const zd2=GPS.zone?metres(GPS.p,LL(GPS.zone)):1e9; GPS.inz=zd2<R+6; if(GPS.zone&&!manual) away(zd2-R); }
  $('#godist').textContent=where(cur); $('#sdist').textContent=where(cur).replace('เดินประมาณ','เดิน'); if(NAV.on) NAV.update(pos,{course:hd>=0?hd*Math.PI/180:null,speed:sp,live:true,test:!!GPS.shift,radius:ok?R:0,rough:ac>OKAC,text:ok?null:'สัญญาณตำแหน่งอ่อน รอให้แม่นขึ้นก่อนบอกว่าถึง'}); else if(first&&NAV.want){ const s=NAV.want; NAV.want=null; openNav(s); } if(performance.now()-(GPS.mk||0)>4000||first){ GPS.mk=performance.now(); marks(); } gpsUI(); ui(); }
function gpsUI(){ if(!GPS.on){ NAV.status(LOC.mode==='sim'?'เดินจำลอง':''); return; } const old=!GPS.seen||performance.now()-GPS.seen>45000, ac=Math.round(GPS.ac||0); NAV.status(old?'รอสัญญาณ GPS':`${GPS.shift?'ทดลอง GPS':'GPS'}${ac>OKAC?' อ่อน':''} ±${ac} ม.`,old||ac>OKAC); }
setInterval(()=>{ if(GPS.on){ status(); if(NAV.on) gpsUI(); } },3000);
function again(){ try{ sessionStorage.setItem('songkhla-again',NAV.want?.id||'-'); }catch{} location.reload(); } // Safari จำคำตอบเดิมจนกว่าจะโหลดหน้าใหม่
// เดินถึง: เพลงของที่นั่นเริ่มเอง / เดินจากมา: เบาลงแล้วพัก
function enter(n){ GPS.zone=n; stopSay(); cur=n; manual=false; ended=null; A.setVol(1); if(A.cur!==n||!A.playing) A.focus(n,true); A.play().then(ui); show(); navigator.vibrate?.([30,60,30]); if(NAV.on&&NAV.to!==n) pass(n); ui(); }
function leave(){ GPS.zone=null; if(!manual&&A.playing) quiet(); }
function away(d){ d=Math.max(0,d); if(d>75){ leave(); return; } A.setVol(Math.max(.1,Math.exp(-((d/42)**2)))); }
let pt; function pass(n){ const e=$('#npass'); e.hidden=false; e.querySelector('span').textContent=(LOC.mode==='sim'?'จำลอง · ผ่าน ':'กำลังผ่าน ')+n.short; clearTimeout(pt); pt=setTimeout(()=>e.hidden=true,9000); }
$$('.gps_').forEach(b=>b.onclick=()=>GPS.on?stopGPS():askGPS()); $('#begingps').onclick=()=>{ stopSay(); askGPS(); };
// ---------- เดินจำลอง
function sim(){ const s=NAV.want; NAV.want=null; if(s){ openNav(s,true); return; } if(small.matches){ if(!inApp()||appView!=='map') setTab('map'); sheet('peek'); } else $('#walk').scrollIntoView(); if(GPS.on) stopGPS(); follow=true; mode('sim'); note('เดินจำลอง: ลากหมุดสีขาว หรือแตะบนถนน เพลงจะเปลี่ยนเมื่อเข้าใกล้อาคาร',['เลิกจำลอง',unsim]); }
function unsim(){ if(LOC.mode!=='sim') return; if(!manual&&A.playing) rest(); GPS.zone=null; mode('explore'); }
function stopWalk(){ WALK.run=false; simUI(); }
function simUI(){ $('#nsim span').textContent=WALK.run?'หยุดเดิน':'เดินต่อ'; $('#nsim path').setAttribute('d',WALK.run?'M8 5v14M16 5v14':'M8 5l11 7-11 7z'); }
function goWalk(s){ WALK.to=s; WALK.run=true; WALK.t=performance.now(); simUI(); requestAnimationFrame(walk); }
function walk(now){ if(!WALK.run||GPS.on||LOC.mode!=='sim') return; const dt=Math.min(.1,(now-WALK.t)/1000); WALK.t=now; const to=NAV.on?NAV.to:WALK.to; let g=1.1*8*dt/M_PER_PX; const r=route(snap(pos).q,to.at); let p=r[0]; for(let i=1;i<r.length;i++){ const l=dist(p,r[i]); if(l>=g){ p=[p[0]+(r[i][0]-p[0])*g/l,p[1]+(r[i][1]-p[1])*g/l]; g=0; break; } g-=l; p=r[i]; }
  const [n,d]=place(p); if(d*M_PER_PX<22&&n!==GPS.zone&&n!==to) enter(n); if(GPS.zone&&!manual) away(dist(p,GPS.zone.at)*M_PER_PX-22); if(NAV.on) NAV.update(p); else { path(); if(dist(p,to.at)*M_PER_PX<3){ stopWalk(); if(GPS.zone!==to) enter(to); note('ตัวเดินจำลองถึง'+to.short+'แล้ว',['ดูเรื่องของที่นี่',()=>openStop(to),'r'],['เลิกจำลอง',unsim]); return; } } requestAnimationFrame(walk); }
// ---------- ภาพ 3 มิติ: ตรวจเครื่องก่อน แล้วค่อยโหลด
let gl_; const gl=()=>gl_??=(()=>{ try{ const g=document.createElement('canvas').getContext('webgl2')||document.createElement('canvas').getContext('webgl'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; }catch{ return false; } })();
let p3; const need3D=()=>p3??=Promise.race([(window.THREE?Promise.resolve():LOAD('https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js')).then(()=>Promise.all([LOAD('scenes.js'),LOAD('blocks.js')])),new Promise((a,b)=>setTimeout(()=>b(Error('ช้าเกินไป')),25000))]).catch(e=>{ p3=null; throw e; });
const busy=v=>document.body.classList.toggle('busy',v);
NAV=part('nav',()=>makeNav({$,route,snap,calm,renderer:()=>AR.renderer(),onClose:()=>{ stopWalk(); if(LOC.mode==='sim'&&!WALK.keep){ GPS.zone=null; mode('explore'); } view(); marks(); ui(); },onSim:()=>{ if(WALK.run) stopWalk(); else goWalk(NAV.to); },
  onArrive:s=>{ if(GPS.zone!==s||!A.playing) enter(s); stopWalk(); $('#npass').hidden=true; }}),NAV);
NAV.pick=s=>{ if(s!==NAV.to){ NAV.retarget(s); if(!GPS.on) goWalk(s); } };
let opening=false;
async function openNav(s,simulate){ if(opening) return; stopSay(); A.arm(); note(); WALK.keep=LOC.mode==='sim'; const flat=(t,retry)=>{ // เปิด 3 มิติไม่ได้: นำทางบนแผนที่ 2 มิติทันที
    cur=s; show(); if(small.matches){ if(!inApp()||appView!=='map') setTab('map'); sheet('peek'); } else $('.mp').scrollIntoView(); if(!GPS.on) mode('sim'); follow=true; if(!GPS.on){ const [z,zd]=place(snap(pos).q); GPS.zone=zd*M_PER_PX<30?z:null; goWalk(s); } view(); ui(); note(t+' ใช้เส้นทาง 2D บนแผนที่นี้แทน',...(retry?[['ลอง 3D อีกครั้ง',()=>{ stopWalk(); openNav(s,simulate); }]]:[]),[GPS.on?'เข้าใจแล้ว':'เลิกจำลอง',GPS.on?null:unsim]); };
  if(!gl()||!AR){ flat('เครื่องนี้เปิดแผนที่ 3D ไม่ได้'); return; } opening=true; busy(true); if(!window.THREE) note('กำลังเปิดแผนที่ 3D'); try{ await need3D(); }catch{ flat('โหลดแผนที่ 3D ไม่สำเร็จ',true); return; }finally{ opening=false; busy(false); } note();
  if(!GPS.on&&LOC.mode!=='sim') mode('sim'); if(!NAV.open(s,pos,{sim:!GPS.on,live:GPS.on,test:!!GPS.shift})){ flat('เครื่องนี้เปิดแผนที่ 3D ไม่ได้'); return; } if(!GPS.on){ const [z,zd]=place(snap(pos).q); GPS.zone=zd*M_PER_PX<30?z:null; goWalk(s); } gpsUI(); simUI(); ui(); }
// อยู่หน้างาน: ใช้ตำแหน่งจริง / เปิดบนคอม: เดินจำลอง
function navTo(s){ if(here()){ openNav(s); return; } if(canGPS&&matchMedia('(pointer:coarse)').matches){ NAV.want=s; if(!GPS.on) askGPS(); } else openNav(s,true); }
$('#gonav').onclick=$('#pnav').onclick=()=>navTo(cur);
$('#nmute').onclick=()=>{ if(A.playing) rest(); else { A.play(); ui(); } };
$('#nsee').onclick=()=>{ const s=NAV.to; NAV.close(); openStop(s); };
$('#nar').onclick=()=>{ cur=NAV.to; NAV.close(); show(); openAR(cur.qr&&GPS.on?'scan':undefined); };
$('#nnext').onclick=()=>{ const s=suggest(NAV.to).next; NAV.retarget(s); if(!GPS.on) goWalk(s); };
$('#npass').onclick=()=>{ $('#npass').hidden=true; const s=GPS.zone||cur; NAV.close(); openStop(s); };
// วัดพิกัดหน้างาน (เฉพาะทีมผลิต): เฉลี่ยหลายค่าขณะยืนนิ่ง แล้วคัดลอกไปใส่ data.js
$('#calib').hidden=!canGPS; const list=()=>{ $('#calout').textContent=STOPS.filter(s=>saved[s.id]).map(s=>`${s.id} ${s.short}  gps:[${saved[s.id].join(', ')}],`).join('\n'); }; list();
$('#calb').onclick=()=>{ const s=cur, v=[]; $('#calb').disabled=true; $('#calout').textContent='ยืนนิ่งที่ '+s.short+' ราว 12 วินาที'; const id=navigator.geolocation.watchPosition(g=>v.push(g.coords),()=>{},{enableHighAccuracy:true,maximumAge:0}); setTimeout(()=>{ navigator.geolocation.clearWatch(id); $('#calb').disabled=false; if(!v.length){ $('#calout').textContent='อ่านตำแหน่งไม่ได้ ลองใหม่ในที่โล่ง'; return; } let W=0,a=0,b=0; for(const c of v){ const w=1/c.accuracy**2; W+=w; a+=c.latitude*w; b+=c.longitude*w; } saved[s.id]=[+(a/W).toFixed(6),+(b/W).toFixed(6)]; try{ localStorage.setItem('songkhla-gps',JSON.stringify(saved)); }catch{} list(); },12000); };
$('#calx').onclick=()=>{ for(const k in saved) delete saved[k]; try{ localStorage.removeItem('songkhla-gps'); }catch{} list(); };


// ---------- โน้ตสี่ตัวในสิบเอ็ดห้อง
const mx=Math.max(...STOPS.map(s=>s.room.rt)); let room=null, before=null, nts=[];
$('#rooms').innerHTML=`<button data-id="" aria-pressed="true" class="on"><b>ไม่มีห้อง</b><span class="tr"><i style="width:1%"></i></span><em>0 วิ</em><small>เสียงแห้ง ใช้เทียบกับอาคาร</small></button>`+[...STOPS].sort((a,b)=>a.room.rt-b.room.rt).map(s=>`<button data-id="${s.id}" aria-pressed="false"><b>${s.short}</b><span class="tr"><i style="width:${s.room.rt/mx*100}%"></i></span><em>${s.room.rt.toFixed(1)} วิ</em><small>${s.room.why}</small></button>`).join('');
function ring(i){ stopSay(); if(A.playing) A.pause(); A.motif(room,i); ui(); nts.forEach(clearTimeout); const N=$$('#stave .nt'); N.forEach(n=>n.classList.remove('is')); nts=[]; (i===undefined?[[0,0],[1,420],[2,840],[3,1400]]:[[i,0]]).forEach(([k,t])=>nts.push(setTimeout(()=>{ N.forEach((n,j)=>n.classList.toggle('is',j===k)); },t),setTimeout(()=>N[k].classList.remove('is'),t+(k===3?900:560))));
  const b=$(`#rooms [data-id="${room?.id||''}"]`); $$('#rooms button').forEach(x=>x.classList.remove('hit')); void b.offsetWidth; b.style.setProperty('--d',(i===undefined?1.4:.3)+(room?.room.rt||.2)+'s'); b.classList.add('hit'); }
function setRoom(s,play=true){ if(s!==room) before=room; room=s; $$('#rooms button').forEach(x=>{ const on=x.dataset.id===(s?.id||''); x.classList.toggle('on',on); x.setAttribute('aria-pressed',on); }); $('#rnow b').textContent=s?s.short:'ไม่มีห้อง'; $('#rnow span').textContent=s?`เสียงค้าง ${s.room.rt} วินาที · ${s.room.why}`:'เสียงแห้ง ไม่มีการสะท้อน'; const w=$('#rswap'); w.hidden=before===room; w.textContent='สลับเทียบกับ '+(before?before.short:'ไม่มีห้อง'); if(play) ring(); }
$('#rooms').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setRoom(by[b.dataset.id]||null); }); $('#rswap').onclick=()=>setRoom(before); $('#motif').onclick=()=>ring(); $$('[data-note]').forEach(b=>b.onclick=()=>ring(+b.dataset.note)); setRoom(null,false);

// ---------- AR และป้าย QR
let arHad=false; AR=part('ar',()=>makeAR({A,calm,onUI:ui,onClose:()=>{ if(!arHad&&A.playing) A.pause(); ui(); },onStop:s=>{ if(s!==cur||A.cur!==s) select(s,{play:true}); if(!GPS.on){ LOC.base=LOC.qr=s; mode('explore'); } marks(); }}),null);
const flatAR=t=>note(t,['ดูภาพอาคาร',()=>{ openStop(cur); $('.pw').scrollIntoView({block:'center'}); },'r'],['เปิดแผนที่ 2D',()=>{ small.matches?setTab('map'):$('#walk').scrollIntoView(); }],['ฟังเพลง',()=>{ openStop(cur); listen(cur); }]);
async function openAR(how){ if(opening) return; stopSay(); note(); if(!gl()||!AR){ flatAR('เครื่องนี้เปิดภาพ 3 มิติไม่ได้ ป้าย QR ยังสแกนด้วยแอปกล้องของเครื่องได้'); return; } arHad=A.playing&&A.cur===cur; A.arm(); opening=true; busy(true); if(!window.THREE) note('กำลังเปิดภาพ 3 มิติ');
  try{ await need3D(); note(); if(A.cur!==cur) A.focus(cur); await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,20))); AR.open(cur,how==='scan'?'ask':how); }catch(e){ console.error(e); note('โหลดภาพ 3 มิติไม่สำเร็จ',['ลองอีกครั้ง',()=>openAR(how),'r'],['ดูภาพอาคารแทน',()=>openStop(cur)]); }finally{ opening=false; busy(false); } }
$('#aropen').onclick=()=>openAR(); $$('[data-scan]').forEach(b=>b.onclick=()=>openAR('scan'));
// เตรียมโมเดลล่วงหน้าเมื่อเปิดหน้าสถานที่ค้างไว้ และผู้ใช้ไม่ได้เปิดโหมดประหยัดเน็ต
let pre; function warm(){ clearTimeout(pre); if(navigator.connection?.saveData||!AR||!(inApp()||scrollY>innerHeight*.8)) return; const s=cur; pre=setTimeout(()=>{ if(gl()) need3D().then(()=>(window.requestIdleCallback||setTimeout)(()=>{ if(s===cur&&!NAV.on) AR.prepare(s); })).catch(()=>{}); },2600); }
$('#sign').onclick=async()=>{ try{ if(!window.qrcode) await LOAD('qrcode.js'); $('#qname').textContent=cur.name; $('#qr').innerHTML=qrSVG(siteURL()+arHash(cur)); $('#qdlg').showModal(); }catch{ note('โหลดป้าย QR ไม่สำเร็จ',['ลองอีกครั้ง',()=>$('#sign').click(),'r']); } }; $('#qx').onclick=()=>$('#qdlg').close();

// ---------- หน้าจอมือถือ: เมนูล่าง และแผงเลื่อนสามระดับ
const turn=(k,b,f)=>window.TURN?TURN(k,b,f):f();
function setTab(t){ if(t==='scan'){ openAR('scan'); return; } tab=t; if(!small.matches){ const e={home:'.hero',map:'#walk',list:'#walk',score:'#score'}[t]; $(e).scrollIntoView({behavior:calm?'auto':'smooth'}); return; }
  document.body.dataset.tab=t; document.body.classList.toggle('app',t==='map'||t==='list'); if(t==='map'||t==='list') setView(t); else scrollTo(0,0); tabOn(t); ui(); }
const tabOn=t=>$$('#tabbar [data-t]').forEach(b=>b.dataset.t===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')), soon=f=>requestAnimationFrame(()=>setTimeout(f)); // ให้ปุ่มตอบสนองก่อน แล้วค่อยวาดหน้าใหม่
const TABS=['home','map','list','score'], flip=(back,fn)=>small.matches&&!NAV.on?turn('page',back,fn):fn();
$$('#tabbar [data-t]').forEach(b=>b.onclick=()=>{ const t=b.dataset.t; stopSay(); if(t==='scan'||(t===tab&&appView!=='stop')) setTab(t); else { tabOn(t); soon(()=>flip(t===tab||TABS.indexOf(t)<TABS.indexOf(tab),()=>setTab(t))); } });
function setView(v){ appView=v; wa.dataset.view=v; if(v==='map'){ sheet(lvl==='full'?'peek':lvl,false); follow=true; VB.w=0; view(); } if(v==='stop') sheet('full',false); if(v==='list'){ rows(); $('#list').scrollTop=0; } if(v!=='list') warm(); status(); }
const LV=['peek','half','full']; const side=()=>innerHeight<=520&&innerWidth>innerHeight; // มือถือแนวนอน: แผนที่ซ้าย รายละเอียดขวา
function sheetPx(l){ if(side()) return 0; const H=$('.mp').offsetHeight||innerHeight; return l==='full'?H:l==='half'?Math.round(H*.58):Math.min(H*.7,$('.sh').offsetTop+$('.sh').offsetHeight); }
function sheet(l,anim=true){ lvl=l; if(!small.matches||side()){ $('.sb').inert=false; return; } wa.dataset.sheet=l; const st=$('.st'); st.classList.toggle('still',!anim); wa.style.setProperty('--sv',sheetPx(l)+'px'); $('.sb').inert=l==='peek'; if(l!=='full') st.scrollTop=0; $('#grip').setAttribute('aria-expanded',l!=='peek'); $('#grip span').textContent={peek:'ขยายรายละเอียด',half:'ดูเต็มจอ',full:'ย่อกลับไปที่แผนที่'}[l]; if(appView==='map'&&follow&&ready) view(); }
function level(l){ if(l==='full'){ if(appView!=='stop'){ from=lvl; pushStop(); setView('stop'); sheet('full'); ui(); } else sheet('full'); } else if(appView==='stop'){ from=l; back(); } else { sheet(l); ui(); } }
const pushStop=()=>{ try{ history.pushState({v:'stop'},'',hash(cur)); }catch{} };
function openStop(s){ if(cur!==s){ cur=s; ended=null; } show(); if(!small.matches){ $('.st').scrollIntoView({block:'start'}); ui(); return; } if(!inApp()) setTab('map'); if(appView!=='stop'){ from=appView==='list'?'peek':lvl; pushStop(); } setView('stop'); ui(); $('#sname').focus({preventScroll:true}); }
function closeStop(){ if(appView!=='stop') return; if(tab==='list') setView('list'); else { appView='map'; wa.dataset.view='map'; sheet(from==='full'?'peek':from); follow=true; view(); } ui(); }
function back(){ if(history.state?.v==='stop'){ turnBack=true; history.back(); } else closing(); }
const closing=()=>tab==='list'?flip(true,closeStop):closeStop();
$('#back').onclick=()=>{ from='peek'; back(); };
addEventListener('popstate',()=>{ turnBack=false; if(NAV.on) NAV.close(); else closing(); }); // ปัดกลับของมือถือ = กลับหนึ่งขั้น
$('#grip').onclick=()=>{ if(sh.dragged) return; level(lvl==='peek'?'half':lvl==='half'?'full':'peek'); };
// ลากแผง: จากหัวแผงได้ทุกระดับ จากเนื้อหาได้เมื่อยังไม่เต็มจอ
const sh={id:null,y:0,h:0,v:0,dragged:false}; { const st=$('.st'); st.addEventListener('pointerdown',e=>{ if(!small.matches||side()||e.target.closest('input')||(lvl==='full'&&!e.target.closest('#grip'))) return; Object.assign(sh,{id:e.pointerId,y:e.clientY,x:e.clientX,h:sheetPx(lvl),t:performance.now(),dragged:false}); });
  addEventListener('pointermove',e=>{ if(sh.id!==e.pointerId) return; const d=sh.y-e.clientY; if(!sh.dragged){ if(Math.abs(d)<8||Math.abs(e.clientX-sh.x)>Math.abs(d)) return; sh.dragged=true; st.setPointerCapture(e.pointerId); st.classList.add('still'); } wa.style.setProperty('--sv',Math.max(80,Math.min(sheetPx('full'),sh.h+d))+'px'); });
  const up=e=>{ if(sh.id!==e.pointerId) return; sh.id=null; if(!sh.dragged) return; const d=sh.y-e.clientY, v=d/(performance.now()-sh.t), now=sh.h+d; st.classList.remove('still'); let i=LV.indexOf(lvl); if(Math.abs(v)>.45) i+=Math.sign(v); else i=LV.map((l,k)=>[Math.abs(sheetPx(l)-now),k]).sort((a,b)=>a[0]-b[0])[0][1]; i=Math.max(0,Math.min(2,i)); if(LV[i]==='full'&&lvl==='full') sheet('full'); else level(LV[i]); setTimeout(()=>sh.dragged=false,60); }; addEventListener('pointerup',up); addEventListener('pointercancel',up); st.addEventListener('click',e=>{ if(sh.dragged){ e.stopPropagation(); e.preventDefault(); } },true); }
// ปัดซ้ายขวาที่หัวแผง = เปลี่ยนสถานที่
{ let x0=null,y0; const h=$('.sh'); h.addEventListener('pointerdown',e=>{ x0=e.clientX; y0=e.clientY; }); h.addEventListener('pointerup',e=>{ if(x0===null||!small.matches||sh.dragged) return; const d=e.clientX-x0; if(Math.abs(d)>56&&Math.abs(d)>2*Math.abs(e.clientY-y0)) (d<0?$('#nx'):$('#pv')).onclick(); x0=null; }); }
new ResizeObserver(()=>{ if(small.matches&&inApp()&&!sh.dragged) sheet(lvl,false); VB.w?draw():view(); }).observe($('.mp'));

// ---------- ตัวกรองและรายการ
const FL=[['all','ทั้งหมด'],['new','ยังไม่ฟัง'],['seen','ฟังแล้ว'],['qr','ป้าย QR']], pass_=s=>filter==='all'||(filter==='qr'?s.qr:heard.has(s.id)===(filter==='seen'));
$('#filt').innerHTML=FL.map(([k,t])=>`<button data-f="${k}" aria-pressed="${k==='all'}">${t}</button>`).join('')+'<button id="simb" aria-pressed="false">เดินจำลอง</button>'; $('#sort').innerHTML='<button data-s="route" aria-pressed="true">ตามเส้นทาง</button><button data-s="near" aria-pressed="false">ใกล้ก่อน</button>'+FL.slice(1).map(([k,t])=>`<button data-f="${k}" aria-pressed="false">${t}</button>`).join('');
const setF=k=>{ filter=k===filter?'all':k; $$('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===filter)); marks(); }; $$('[data-f]').forEach(b=>b.onclick=()=>setF(b.dataset.f)); $('#simb').onclick=()=>LOC.mode==='sim'?unsim():sim();
$$('#sort [data-s]').forEach(b=>b.onclick=()=>{ sort=b.dataset.s; $$('#sort [data-s]').forEach(x=>x.setAttribute('aria-pressed',x===b)); rows(); });
function rows(){ if(small.matches&&appView!=='list') return; const g=suggest(), L=STOPS.filter(pass_); if(sort==='near') L.sort((a,b)=>far(a)-far(b)); $('#ref').textContent=here()&&!GPS.shift?'ระยะเดินจากตำแหน่งของคุณ':LOC.mode==='sim'||GPS.shift?'ระยะเดินจากตัวเดินจำลอง':`ระยะเดินจาก${LOC.base.short} ยังไม่ได้ใช้ตำแหน่งจริง`;
  $('#rows').innerHTML=L.map(s=>`<li><button data-id="${s.id}"><img src="${img(s)}" alt="" width="76" height="84" loading="lazy"><div><small class="${s===g.next&&!g.done?'rec':''}">${heard.has(s.id)?'✓ ฟังแล้ว':s===g.next?'แนะนำต่อไป':'ยังไม่ได้ฟัง'}</small><b>${nn(s)} ${nm(s.short)}</b><span>${GUIDE[s.id][0]}</span></div><em>${short(s)}</em></button></li>`).join('')||`<li class="none">${filter==='seen'?'ยังไม่มีที่ที่ฟังแล้ว ฟังเพลงครบ 12 วินาทีจะนับให้เอง':'ฟังครบทุกจุดในกลุ่มนี้แล้ว'}</li>`;
  $('[data-prog2]').innerHTML=`<b>${count(MAIN)}</b> จาก ${MAIN.length} จุดหลัก<span>★ จุดพิเศษ ${count(STAR)} จาก ${STAR.length}</span>`; $('#tick').innerHTML=STOPS.map(s=>`<i class="${heard.has(s.id)?'y':''}${s.n==='★'?' s':''}"></i>`).join(''); const jn=heard.size?g.next:STOPS[0]; $('#jn').innerHTML=g.done?'<p>ฟังครบทุกจุดแล้ว</p>':`<button class="tx" data-id="${jn.id}">${heard.size?'ต่อที่':'เริ่มที่'} ${jn.short}<span aria-hidden="true">→</span></button>`; $('#reset').hidden=!heard.size; }
$('#rows').onclick=$('#jn').onclick=e=>{ const b=e.target.closest('[data-id]'); if(b) flip(false,()=>openStop(by[b.dataset.id])); };
$('#reset').onclick=()=>note(`ล้างความคืบหน้าทั้ง ${heard.size} จุดไหม ย้อนกลับไม่ได้`,['ล้างทั้งหมด',()=>{ heard.clear(); store.set({heard:[]}); marks(); ui(); note('ล้างความคืบหน้าแล้ว'); },'r'],['เก็บไว้',null]);
$('#tolist').onclick=()=>{ if(small.matches) flip(false,()=>setTab('list')); else $('#walk').scrollIntoView({behavior:calm?'auto':'smooth'}); }; $('#gohome').onclick=()=>small.matches?flip(true,()=>setTab('home')):scrollTo({top:0,behavior:calm?'auto':'smooth'});
small.addEventListener('change',()=>{ document.body.classList.remove('app'); $('.sb').inert=false; wa.style.removeProperty('--sv'); if(small.matches) setTab(tab); VB.w=0; view(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&!GPS.on){ stopSay(); if(A.playing) rest(); } }); addEventListener('pagehide',()=>{ stopSay(); A.pause(); }); // ออกจากหน้าเว็บ: พักไว้ กลับมาเล่นต่อได้

// ---------- ผังเสียงของเมือง (landing.js) และภาพหน้าแรก โหลดเมื่อใช้
const cover=async()=>{ if(!COVER){ if(!window.makeCover) await LOAD('landing.js'); COVER=window.COVER=makeCover({A,legs,calm,quiet:()=>{}}); } };
if($('#cover').open) cover().then(()=>$('#cover').open&&COVER.show()).catch(()=>$('#cover').close());
$$('[data-cover]').forEach(b=>b.onclick=async()=>{ stopSay(); if(A.playing) rest(); try{ await cover(); turn('pad',true,()=>COVER.show()); }catch(e){ console.error(e); note('โหลดผังเสียงไม่สำเร็จ',['ลองอีกครั้ง',()=>b.click(),'r']); } });
Promise.all([LOAD('hudart.js'),LOAD('hud.js')]).then(()=>{ const b=$('#hudbox'), k=$('#still'); makeHUD(b,{calm}); b.append(k); k.hidden=calm; k.onclick=()=>{ const on=b.classList.toggle('hold'); k.setAttribute('aria-pressed',on); k.setAttribute('aria-label',on?'เล่นภาพเคลื่อนไหว':'หยุดภาพเคลื่อนไหว'); k.querySelector('path').setAttribute('d',on?'M8 5l11 7-11 7z':'M8 5v14M16 5v14'); }; new IntersectionObserver(l=>b.classList.toggle('away',!l[0].isIntersecting)).observe(b); }).catch(()=>{ $('#hudbox').innerHTML=`<img src="${img(STOPS[0])}" alt="แบบจำลองประตูเมืองเก่าสงขลา">`; });
if(TEAM){ $('#team').hidden=false; $('#team').open=true; }

// ---------- เริ่ม
let ht=0; setInterval(()=>{ if(!A.playing) return; const t=A.time(); if(!A.held&&A.cur&&!A.loading){ if(ht.s!==A.cur) ht={s:A.cur,n:0}; if(++ht.n===48&&!heard.has(A.cur.id)){ heard.add(A.cur.id); store.set({heard:[...heard]}); marks(); ui(); if(heard.size===STOPS.length) note('ฟังครบทั้ง 10 จุดหลักและจุดพิเศษแล้ว'); } // ฟังครบ 12 วินาทีนับว่าฟังแล้ว
    if(t>=63){ ended=A.cur.id; quiet(); return; } } // จบเพลงแล้วหยุด ไม่วนซ้ำ
  time(); },250);
const fromHash=()=>STOPS.find(s=>hash(s)===location.hash), QR=typeof arFrom==='function'?arFrom:()=>null;
const scanned=QR(location.hash), h0=scanned||fromHash(); cur=h0||STOPS[0]; const viaQR=s=>{ LOC.base=LOC.qr=s; pos=[...s.at]; }; if(scanned) viaQR(scanned); place([...LOC.base.at]); show(); ready=true; if(small.matches) setTab(h0?'map':'home'); view(); mode('explore');
let ret=null; try{ ret=JSON.parse(sessionStorage.getItem('ar')); sessionStorage.removeItem('ar'); }catch{} // หน้าโหลดใหม่หลังอนุญาตกล้อง
if(ret&&by[ret[0]]){ select(by[ret[0]]); openAR('scan'); } else if(h0) small.matches?openStop(h0):$('#strip').scrollIntoView(); // มาจากป้าย QR: เปิดหน้าของที่นั่นทันที
else if(location.hash&&location.hash.length>1&&small.matches===false) document.getElementById(location.hash.slice(1))?.scrollIntoView();
addEventListener('hashchange',()=>{ const q=QR(location.hash), s=q||fromHash(); if(!s) return; if(q&&!GPS.on){ viaQR(q); mode('explore'); } if(s!==cur) select(s,{push:false}); if(q) openStop(q); });
try{ const w=sessionStorage.getItem('songkhla-again'); if(w){ sessionStorage.removeItem('songkhla-again'); if(canGPS){ if(small.matches) setTab('map'); NAV.want=by[w]||null; startGPS(); } } }catch(e){ console.error(e); }
if(A.dead) note('ระบบเสียงโหลดไม่สำเร็จ แผนที่และเรื่องเล่ายังอ่านได้',['โหลดใหม่',()=>location.reload(),'r'],['อ่านต่อ',null]); // ส่วน 3 มิติที่หายไปจะบอกตอนกดใช้ ไม่ขวางหน้าแรก
(window.requestIdleCallback||setTimeout)(()=>{ const i=new Image(); i.src='img/map.webp?v=54'; i.decode?.().catch(()=>{}); });
document.documentElement.classList.add('ok');
}
