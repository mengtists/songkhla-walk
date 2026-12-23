{
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)], P=(x,y)=>x+' '+y, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const by=Object.fromEntries(STOPS.map(s=>[s.id,s])), hash=s=>'#stop-'+s.id.toLowerCase();
const store={get(){try{return JSON.parse(localStorage.getItem('songkhla-walk'))||{}}catch{return{}}},set(v){try{localStorage.setItem('songkhla-walk',JSON.stringify(v))}catch{}}};
const A=new Walk(), GPS={on:false,text:''}; let drag=false, ready=false, cur=STOPS[0], heard=new Set(store.get().heard||[]), pos=[...cur.at], anim=null, say=null;
const img=s=>`img/${s.id}.webp?v=28`;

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
// เส้นวงดินสอมือ: วนเกินหนึ่งรอบเล็กน้อย รัศมีแกว่ง
const scrib=(x,y,r,seed,turns=2.15,sq=.86)=>{ const n=Math.round(turns*22), o=[]; for(let i=0;i<=n;i++){ const a=i/22*Math.PI*2+seed, k=1+.055*Math.sin(a*1.7+seed*3)+.04*Math.sin(a*2.9+seed)+(i/n-.5)*.08; o.push((x+Math.cos(a)*r*k).toFixed(1)+' '+(y+Math.sin(a)*r*k*sq).toFixed(1)); } return 'M'+o.join('L'); };
const NOTES=[[24,196,'เรือหางยาว'],[104,452,'คลื่นตบเสาไม้'],[668,478,'เสียงผัดในกระทะ'],[655,250,'นกเขาชวา'],[618,900,'มอเตอร์ไซค์ผ่าน'],[40,820,'ลมทะเลสาบ']];
const YB=k=>MAPB[k][1], XB=k=>MAPB[k][0]; // อาคารอยู่ในภาพ img/map.webp แล้ว (work/mapr.py) ที่นี่วางเฉพาะป้ายและพื้นที่กด
svg.innerHTML=`<rect class="water" x="-1500" y="-1500" width="4000" height="4500"/><path class="land" d="M19.6-80L-300-1500H2500V3000H1200L390 1150H870V-80H22Z"/><image href="img/map.webp?v=28" x="-70" y="-80" width="940" height="1230" preserveAspectRatio="none"/><path class="rul" d="${Array.from({length:62},(_,i)=>'M-600 '+(-300+i*30)+'H1500').join('')}"/>${NOTES.map(([x,y,t],i)=>`<text class="nt" x="${x}" y="${y}">${t}</text>`).join('')}${[[128,520,4],[60,250,3],[150,960,3]].map(([x,y,n])=>Array.from({length:n},(_,i)=>`<path class="wav" d="${scrib(x,y,16+i*13,x+i,1,.7)}"/>`).join('')).join('')}
<g class="legs" aria-hidden="true">${legs.map((l,i)=>`<path data-i="${i}" d="${line(l)}"/>`).join('')}</g><g class="rn"><text transform="translate(56 640) rotate(-90)" class="lk">ทะเลสาบสงขลา</text>${RN.map(([n,x,y,r])=>`<text transform="translate(${x} ${y}) rotate(${r})" dy="5">ถ.${n}</text>`).join('')}<g class="north" transform="translate(70 985)"><path d="M0-34L20 24L0 10Z"/><path d="M0-34L-20 24L0 10Z"/></g></g><path id="go"/>
<g id="pins">${STOPS.map(s=>{ const x=XB(s.id),y=YB(s.id),z=MAPB[s.id][2], bx=x-2.7*z, by=y+(s.id==='03'?-6.3:s.id==='0X'?1.3:s.id==='05'?3.1:.9)*z; return `<g class="pin" data-id="${s.id}" role="button" tabindex="0" aria-label="${s.name}"><path class="scr" d="${scrib(x,y-1.4*z,3.35*z,z+x)}"/><rect class="hit" x="${x-3.6*z}" y="${y-5*z}" width="${7.2*z}" height="${7*z}"/><g transform="translate(${bx} ${by})"><g class="bd"><ellipse class="sd" cx="2" cy="5" rx="16" ry="15"/><circle class="dot" r="15"/><text class="num" y="6">${s.n}</text></g></g><text class="lab" x="${bx+20}" y="${by+6}">${s.short}</text></g>`; }).join('')}</g>
<g id="me"><circle id="acc" r="0"/><path id="dir" d="M0-34L11-16H-11Z" style="display:none"/><circle class="aura" r="42"/><circle class="aura b" r="42"/><circle class="body" r="13"/></g>`;
const me=$('#me');
function place(p){ pos=p; me.setAttribute('transform',`translate(${p[0]} ${p[1]})`); if(!drag&&ready) view(); let s=null,d=1e9; for(const x of STOPS){ const q=dist(p,x.at); if(q<d){ d=q; s=x; } }
  return [s,d]; }
function toMap(e){ const r=svg.createSVGPoint(); r.x=e.clientX;r.y=e.clientY; const q=r.matrixTransform(svg.getScreenCTM().inverse()); return [q.x,q.y]; }
svg.addEventListener('pointerdown',e=>{ const pin=e.target.closest('.pin'); if(pin) return; if(e.pointerType==='touch'&&dist(toMap(e),pos)>60) return; drag=true; anim=null; if(GPS.on) stopGPS(); svg.setPointerCapture(e.pointerId); A.arm(); near(place(snap(toMap(e)).q)); });
svg.addEventListener('touchstart',e=>{ if(dist(toMap(e.touches[0]),pos)<=60) e.preventDefault(); },{passive:false}); // ลากตัวเดินได้ แต่ยังเลื่อนหน้าผ่านแผนที่ได้
svg.addEventListener('click',e=>{ const pin=e.target.closest('.pin'); if(pin){ select(by[pin.dataset.id]); return; } if(dist(toMap(e),pos)<40) return; anim=null; if(GPS.on) stopGPS(); A.arm(); drag=true; near(place(snap(toMap(e)).q)); drag=false; });
svg.addEventListener('pointermove',e=>{ if(drag) near(place(snap(toMap(e)).q)); });
for(const k of ['pointerup','pointercancel']) svg.addEventListener(k,()=>{ if(drag){ drag=false; view(); } });
svg.addEventListener('keydown',e=>{ const p=e.target.closest('.pin'); if(p&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); select(by[p.dataset.id]); } });
function near([s,d]){ if(d<34&&s!==GPS.zone) enter(s); else { if(d>60) leave();  $('#go').setAttribute('d',line([pos,...route(snap(pos).q,cur.at)])); } ui(); }

// ---------- หน้าสถานที่
$('#strip').innerHTML=STOPS.map(s=>`<button data-id="${s.id}"><img src="${img(s)}" alt="" width="198" height="150"><span><b>${s.n}</b>${s.short}</span></button>`).join('');
$('#strip').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) select(by[b.dataset.id]); });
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
  const opt=(s,t)=>`<button data-id="${s.id}"><img src="${img(s)}" alt="" width="99" height="75"><span><small>${t}</small><b>${s.short}</b></span><em>${metre(far(s,cur.at))}</em></button>`; $('#then').innerHTML=opt(g.next,g.done?'ฟังครบแล้ว เดินซ้ำตามเส้นทาง':'แนะนำต่อไป')+(g.near!==g.next?opt(g.near,'ใกล้ที่นี่ที่สุด'):''); rows(); }
// แตะหมุดหรือการ์ด = ดูข้อมูล ยังไม่มีเสียง / play:true = กดฟัง
function select(s,{play,push=true}={}){ stopSay(); cur=s; if(play) listen(s); show(); if(push) try{ history.replaceState(history.state,'',hash(s)); }catch{} view(); ui(); }
let manual=false; function listen(s){ manual=true; A.setVol(1); A.focus(s,true); A.play().then(ui); check(); ui(); }
function quiet(){ stopSay(); A.pause(); A.pos=0; manual=false; ui(); }                    // หยุดสนิทและซ่อนแถบเพลง
$('#then').onclick=e=>{ const b=e.target.closest('button'); if(b) navTo(by[b.dataset.id]); }; $('#gonav').onclick=()=>navTo(cur);
$('#hear').onclick=()=>{ stopSay(); if(A.playing&&A.cur===cur) quiet(); else listen(cur); }; 
$('#ply').onclick=()=>{ check(); stopSay(); A.playing?A.pause():A.play(); ui(); };
$('#mx').onclick=quiet; $('#mt').onclick=()=>{ if(A.cur) openStop(A.cur); };
A.onstate=A.onload=ui; let slow; var check=()=>{ clearTimeout(slow); slow=setTimeout(()=>{ if(A.playing&&A.ctx.state!=='running') $('#msg').textContent='เบราว์เซอร์ยังไม่เปิดเสียง แตะปุ่มเล่นอีกครั้ง'; ui(); },1500); };
$('#begin').onclick=()=>{ if(small.matches) setTab('map'); else $('#walk').scrollIntoView({behavior:calm?'auto':'smooth'}); };
$('#seek').oninput=e=>{ const v=+e.target.value; if(A.cur!==cur||!A.playing) listen(cur); A.seek(v); };
for(const k of ['music','city','echo']) $('#lv-'+k).oninput=e=>A.mix(k,+e.target.value/100);
A.onremote=()=>{ stopSay(); ui(); };
A.onerror=()=>{ $('#msg').textContent='โหลดไฟล์เสียงของจุดนี้ไม่ได้ ตรวจอินเทอร์เน็ตแล้วเลือกจุดนี้อีกครั้ง'; };
function ui(){ const p=A.playing, here=p&&A.cur===cur, L=p&&A.cur&&A.loading, c=document.body.classList; c.toggle('playing',p);
  // แถบเพลงเล็กโผล่เฉพาะตอนมีเพลง และไม่ซ้ำกับปุ่มฟังในหน้าของจุดนั้น
  $('#nmute').hidden=!p; c.toggle('mini',!NAV.on&&!!A.cur&&(p||A.pos>0)&&!(inApp()&&appView==='stop'&&A.cur===cur)); $('#ply').setAttribute('aria-label',p?'พักเพลง':'เล่นต่อ'); if(A.cur){ $('#pt').textContent=A.cur.short; $('#ps').textContent=L?'กำลังโหลดเสียง':'เพลง '+A.cur.movement; }
  $('#hear').classList.toggle('is',here); $('#hear b').textContent=here?(L?'กำลังโหลดเสียง':'หยุดเพลง'):heard.has(cur.id)?'ฟังเพลงอีกครั้ง':'ฟังเพลงของที่นี่'; $('#wave').hidden=!here; status(); }
function status(){ const t=appView==='stop'?'':GPS.on?GPS.text:appView==='list'?`ฟังแล้ว ${heard.size} จาก 11`:'เริ่มที่ไหนก่อนก็ได้'; $('#asub').textContent=t; $('#atitle').textContent=appView==='stop'?cur.short:appView==='list'?'สถานที่':'แผนที่'; $$('.gps_').forEach(b=>{ b.setAttribute('aria-pressed',GPS.on); }); }

// ---------- เสียงบรรยาย: ไฟล์เสียงจริง > เสียงของ Claude > เสียงไทยในเครื่อง
const vb=$('#voice');
function stopSay(){ if(!say) return; const s=say; say=null; s.stop?.(); vb.querySelector('b').textContent='ฟังเรื่องเล่า'; vb.classList.remove('is'); }
vb.onclick=async()=>{ if(say){ stopSay(); return; } const me={stop:()=>A.hush()}, b=vb.querySelector('b'); $('#msg').textContent=''; A.pause(); A.pos=0; say=me; b.textContent='กำลังโหลดเสียง'; vb.classList.add('is'); ui();
  try{ await A.narrate(cur,()=>say===me,()=>b.textContent='หยุดเรื่องเล่า'); }
  catch{ if(say===me) $('#msg').textContent='โหลดเสียงบรรยายไม่ได้ ลองกดอีกครั้ง หรืออ่านเรื่องของจุดนี้ได้ด้านล่าง'; } if(say===me) stopSay(); };

// ---------- ตำแหน่งจริง (GPS)
// พิกัดของจุด: ค่าที่วัดหน้างาน (gps ใน data.js หรือที่บันทึกในเครื่องนี้) ถ้าไม่มีจึงคำนวณจากแผนที่
const saved=(()=>{ try{ return JSON.parse(localStorage.getItem('songkhla-gps'))||{}; }catch{ return {}; } })();
const KX=111320*Math.cos(ANCHOR.lat*Math.PI/180), KY=110574;
const toPx=(lat,lng)=>[ANCHOR.at[0]+(lng-ANCHOR.lng)*KX/M_PER_PX,ANCHOR.at[1]-(lat-ANCHOR.lat)*KY/M_PER_PX], toLL=p=>[ANCHOR.lat-(p[1]-ANCHOR.at[1])*M_PER_PX/KY,ANCHOR.lng+(p[0]-ANCHOR.at[0])*M_PER_PX/KX];
const LL=s=>saved[s.id]||s.gps||toLL(s.at), metres=(a,b)=>Math.hypot((a[0]-b[0])*KY,(a[1]-b[1])*KX);
const tell=(t,...btn)=>{ const e=$('#gmsg'); e.hidden=!t; e.querySelector('p').textContent=t||''; e.querySelector('div').replaceChildren(...btn.map(([n,f,c])=>{ const b=document.createElement('button'); b.textContent=n; b.className=c||'o'; b.onclick=()=>{ tell(); f(); }; return b; })); };
function startGPS(shift){ if(GPS.on) return; Object.assign(GPS,{on:true,zone:undefined,p:null,at:0,seen:0,bad:0,shift:shift||null,t:0,text:'กำลังหาตำแหน่ง'}); anim=null; quiet(); A.arm(); if(!NAV.on){ if(small.matches) setTab('map'); else $('#walk').scrollIntoView(); } document.body.classList.add('gps'); ui();
  GPS.id=navigator.geolocation.watchPosition(fix,e=>{ if(e.code!==1){ GPS.text='กำลังหาสัญญาณตำแหน่ง'; ui(); return; } // สัญญาณหลุดชั่วคราว: รอต่อ ไม่เลิกเดิน
    if(!GPS.p&&!GPS.twice){ GPS.twice=true; const sh=GPS.shift; stopGPS(); setTimeout(()=>startGPS(sh),700); return; } GPS.twice=false; // Safari บางครั้งปฏิเสธครั้งแรกทั้งที่อนุญาตแล้ว
    stopGPS(); tell(safari?'Safari ยังไม่ส่งตำแหน่งให้เว็บนี้\n1. การตั้งค่า iPhone › ความเป็นส่วนตัวและความปลอดภัย › บริการหาที่ตั้ง › เว็บไซต์ Safari › ขณะใช้แอป\n2. กลับมาแตะปุ่มซ้ายของช่องที่อยู่เว็บ › ตั้งค่าเว็บไซต์ › ตำแหน่ง › อนุญาต':'เบราว์เซอร์ยังไม่ได้รับอนุญาตให้ใช้ตำแหน่ง เปิดสิทธิ์ตำแหน่งให้เบราว์เซอร์ในการตั้งค่าเครื่อง แล้วลองใหม่',['ตั้งค่าแล้ว โหลดใหม่',again,'r'],['เดินจำลองแทน',sim]); },{enableHighAccuracy:true,maximumAge:0,timeout:25000});
  clearTimeout(GPS.wait); GPS.wait=setTimeout(()=>{ if(GPS.on&&!GPS.p) tell('ยังหาตำแหน่งไม่ได้ ลองออกไปที่โล่ง หรือเปิดบริการตำแหน่งของเครื่อง',['รอต่อ',()=>{},'r'],['เดินจำลองแทน',()=>{ stopGPS(); sim(); }]); },20000);
  const lock=()=>navigator.wakeLock?.request('screen').then(w=>{ if(GPS.on) GPS.lock=w; else w.release(); }).catch(()=>{}); lock(); GPS.vis=()=>{ if(!document.hidden) lock(); }; document.addEventListener('visibilitychange',GPS.vis); }
function stopGPS(){ if(!GPS.on) return; clearTimeout(GPS.wait); navigator.geolocation.clearWatch(GPS.id); GPS.lock?.release().catch(()=>{}); document.removeEventListener('visibilitychange',GPS.vis); Object.assign(GPS,{on:false,text:'',lock:null}); document.body.classList.remove('gps'); if(!drag) place(snap(pos).q); marks(); ui(); }
const sim=()=>{ if(NAV.want){ const s=NAV.want; NAV.want=null; openNav(s,true); return; } if(small.matches) setTab('map'); else $('#walk').scrollIntoView(); };
function fix(g){ if(!GPS.on) return; if(!GPS.p) tell(); let {latitude:la,longitude:ln,accuracy:ac,heading:hd}=g.coords, me_=[la,ln];
  if(GPS.shift===true){ const b=LL(STOPS[0]); GPS.shift=[b[0]-la,b[1]-ln]; } if(GPS.shift) me_=[la+GPS.shift[0],ln+GPS.shift[1]];
  const far=Math.min(...STOPS.map(s=>metres(me_,LL(s)))); if(far>1200){ stopGPS(); quiet(); tell(`ตอนนี้คุณอยู่ห่างจากเมืองเก่าสงขลาราว ${Math.round(far/1000).toLocaleString('th-TH')} กิโลเมตร`,['ทดสอบ GPS จากตรงนี้',()=>{ startGPS(true); if(NAV.want) openNav(NAV.want); },'r'],['เดินจำลอง',sim]); return; }
  // กรองตำแหน่ง (Kalman): เชื่อค่าใหม่ตามความแม่นยำที่ดาวเทียมบอก ตัดค่าที่กระโดดเกินความเร็วคนเดิน
  const now=performance.now(), sp=g.coords.speed>=0?g.coords.speed:null, gap=Math.min(20,(now-(GPS.at||now))/1000); GPS.ac=ac; GPS.seen=now; if(GPS.p){ const jump=metres(me_,GPS.p); if((ac>90||jump>Math.max(25,ac*1.5,gap*6))&&(GPS.bad=(GPS.bad||0)+1)<4){ gpsUI(); return; } } GPS.bad=0; GPS.at=now;
  const first=!GPS.p, r2=Math.max(3,ac)**2, v2=GPS.p?GPS.v+((sp===null?1.2:Math.max(.25,sp))**2)*Math.max(.2,gap)*1.6+Math.max(0,metres(me_,GPS.p)-ac)**2:1e9, k=v2/(v2+r2); GPS.v=(1-k)*v2; GPS.p=GPS.p?GPS.p.map((v,i)=>v+(me_[i]-v)*k):me_; const D=STOPS.map(s=>[s,metres(GPS.p,LL(s))]).sort((a,b)=>a[1]-b[1]), [n,d]=D[0], R=(n.radius||22)+Math.min(ac,20)*.4, z=GPS.zone, zd=z?metres(GPS.p,LL(z)):1e9;
  const px=toPx(...GPS.p), q=snap(px); place(q.d*M_PER_PX<14?q.q:px); $('#acc').setAttribute('r',Math.min(160,ac/M_PER_PX)); const ar_=$('#dir'); ar_.style.display=hd>=0&&g.coords.speed>.4?'':'none'; ar_.setAttribute('transform',`rotate(${hd||0})`);
  if(ac<=60&&d<R&&n!==z&&(!z||zd>d+6)) enter(n); // เข้าเขตอาคารใหม่ เสียงเปลี่ยนเอง
  if(GPS.zone&&!manual) away(metres(GPS.p,LL(GPS.zone))-R);
  const nx=GPS.zone===n&&d<R?null:n; GPS.text=ac>60?`สัญญาณอ่อน ±${Math.round(ac)} ม.`:nx?`${nx.short} อีก ${Math.round(d)} ม.`:`ถึงแล้ว ±${Math.round(ac)} ม.`; if(GPS.shift) GPS.text='ทดสอบ · '+GPS.text; if(NAV.on) NAV.update(pos,{course:hd>=0?hd*Math.PI/180:null,speed:sp,live:true,radius:R,text:ac>60?GPS.text:null}); else if(first&&NAV.want){ const s=NAV.want; NAV.want=null; openNav(s); } if(performance.now()-(GPS.mk||0)>4000){ GPS.mk=performance.now(); marks(); } gpsUI(); ui(); }
// บรรทัดสถานะในหน้านำทาง: บอกตรง ๆ ว่าใช้ตำแหน่งจริง ทดสอบ หรือกำลังรอสัญญาณ
function gpsUI(){ if(!GPS.on){ NAV.status(''); return; } const old=!GPS.seen||performance.now()-GPS.seen>45000, ac=Math.round(GPS.ac||0); NAV.status(old?'รอสัญญาณ GPS':`${GPS.shift?'ทดสอบ GPS':'GPS'}${ac>30?' สัญญาณอ่อน':''} ±${ac} ม.`,old||ac>30); }
setInterval(()=>{ if(GPS.on&&NAV.on) gpsUI(); },3000);
// iPhone: ขอตำแหน่งอย่างเดียวก่อนเสมอ เข็มทิศขอแยกจากปุ่มในหน้านำทาง (ขอพร้อมกันสองอย่างเสี่ยงถูก Safari ปฏิเสธ)
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent), safari=iOS&&!/CriOS|FxiOS|EdgiOS|GSA|Line|FBA|Instagram/.test(navigator.userAgent);
function again(){ try{ sessionStorage.setItem('songkhla-again',NAV.want?.id||'-'); }catch{} location.reload(); } // Safari จำคำตอบเดิมจนกว่าจะโหลดหน้าใหม่
// เดินถึง: เพลงของที่นั่นเริ่มเองหนึ่งรอบ / เดินจากมา: เบาลงแล้วหยุด
function enter(n){ GPS.zone=n; stopSay(); cur=n; manual=false; A.setVol(1); A.focus(n,true); A.play().then(ui); show(); toCard(n); navigator.vibrate?.([30,60,30]); if(NAV.on&&NAV.to!==n) pass(n); ui(); }
function leave(){ GPS.zone=null; if(!manual&&A.playing) quiet(); }
function away(d){ d=Math.max(0,d); if(d>75){ leave(); return; } A.setVol(Math.max(.1,Math.exp(-((d/42)**2)))); }
let pt; function pass(n){ const e=$('#npass'); e.hidden=false; e.querySelector('span').textContent='กำลังผ่าน '+n.short; clearTimeout(pt); pt=setTimeout(()=>e.hidden=true,9000); }
const pol=document.permissionsPolicy||document.featurePolicy, canGPS=!!navigator.geolocation&&isSecureContext&&(!pol||pol.allowsFeature('geolocation'))&&window.top===window;
const askGPS=()=>{ tell(); canGPS?startGPS():tell('ตำแหน่งจริงใช้ได้เมื่อเปิดเว็บจริงบนมือถือ หน้าตัวอย่างนี้อ่านตำแหน่งไม่ได้: '+(window.SITE||'')); };
$$('.gps_').forEach(b=>b.onclick=()=>GPS.on?stopGPS():askGPS()); $('#begingps').onclick=askGPS;
// ---------- นำทาง
const NAV=makeNav({$,route,snap,calm,renderer:()=>AR.renderer(),onClose:()=>{ stopWalk(); view(); marks(); toCard(cur); ui(); },onSim:()=>{ WALK.run=!WALK.run; WALK.t=performance.now(); simUI(); if(WALK.run) requestAnimationFrame(walk); },
  onArrive:s=>{ if(GPS.zone!==s||!A.playing) enter(s); stopWalk(); $('#npass').hidden=true; }});
NAV.pick=s=>{ if(s!==NAV.to){ NAV.retarget(s); if(!GPS.on&&!WALK.run){ WALK.run=true; WALK.t=performance.now(); requestAnimationFrame(walk); } simUI(); } };
const WALK={run:false,t:0,ff:false}; // เดินจำลอง: ความเร็วคนเดิน 1.1 ม./วินาที หรือเร่ง 8 เท่า
function simUI(){ $('#nsim span').textContent=WALK.run?'หยุดเดิน':'เดินต่อ'; $('#nsim path').setAttribute('d',WALK.run?'M8 5v14M16 5v14':'M8 5l11 7-11 7z'); }
function stopWalk(){ WALK.run=false; simUI(); }
function walk(now){ if(!WALK.run||!NAV.on||GPS.on) return; const dt=Math.min(.1,(now-WALK.t)/1000); WALK.t=now; let g=1.1*8*dt/M_PER_PX; const r=route(snap(pos).q,NAV.to.at); let p=r[0]; for(let i=1;i<r.length;i++){ const l=dist(p,r[i]); if(l>=g){ p=[p[0]+(r[i][0]-p[0])*g/l,p[1]+(r[i][1]-p[1])*g/l]; g=0; break; } g-=l; p=r[i]; }
  const [n,d]=place(p); if(d*M_PER_PX<22&&n!==GPS.zone&&n!==NAV.to) enter(n); if(GPS.zone&&!manual) away(dist(p,GPS.zone.at)*M_PER_PX-22); NAV.update(p); requestAnimationFrame(walk); }
function openNav(s,simulate){ quiet(); A.arm(); tell(); if(!NAV.open(s,pos,{sim:!GPS.on,live:GPS.on})){ $('#msg').textContent='อุปกรณ์นี้แสดงหน้านำทาง 3D ไม่ได้ ใช้แผนที่แทนได้ตามปกติ'; return; } if(!GPS.on){ const [z,zd]=place(snap(pos).q); GPS.zone=zd*M_PER_PX<30?z:null; WALK.run=true; WALK.t=performance.now(); requestAnimationFrame(walk); } gpsUI(); simUI(); ui(); }
// อยู่หน้างาน: ใช้ตำแหน่งจริง / เปิดบนคอมหรือหน้าตัวอย่าง: เดินจำลอง
function navTo(s){ if(GPS.on&&GPS.p){ openNav(s); return; } if(canGPS&&matchMedia('(pointer:coarse)').matches){ NAV.want=s; if(!GPS.on) startGPS(); } else openNav(s,true); }
$('#nmute').onclick=()=>quiet();
$('#nsee').onclick=()=>{ const s=NAV.to; NAV.close(); openStop(s); };
$('#nar').onclick=()=>{ cur=NAV.to; NAV.close(); show(); openAR(NAV.to.qr&&GPS.on?'scan':undefined); };
$('#nnext').onclick=()=>{ const s=suggest(NAV.to).next; NAV.retarget(s); $('#nav').classList.toggle('sim',!GPS.on); if(!GPS.on){ WALK.run=true; WALK.t=performance.now(); requestAnimationFrame(walk); } simUI(); };
$('#npass').onclick=()=>{ $('#npass').hidden=true; const s=GPS.zone||cur; NAV.close(); openStop(s); };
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
const AR=makeAR({A,calm,onUI:ui,onClose:()=>{ if(!arHad) quiet(); ui(); },onStop:s=>{ if(s!==cur||A.cur!==s) select(s,{play:true}); if(!GPS.on) place([...s.at]); marks(); }});
let arHad=false; const openAR=how=>{ stopSay(); arHad=A.playing&&A.cur===cur; if(A.cur!==cur) A.focus(cur); document.body.classList.add('busy'); requestAnimationFrame(()=>setTimeout(()=>{ AR.open(cur,how); document.body.classList.remove('busy'); },20)); };
$('#aropen').onclick=()=>openAR(); $$('[data-scan]').forEach(b=>b.onclick=()=>openAR('scan'));
let pre; const warm=()=>{ clearTimeout(pre); const s=cur; pre=setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>{ if(s===cur&&!NAV.on) AR.prepare(s); }),1800); };
$('#sign').onclick=()=>{ $('#qname').textContent=cur.name; $('#qr').innerHTML=qrSVG(siteURL()+arHash(cur)); $('#qdlg').showModal(); }; $('#qx').onclick=()=>$('#qdlg').close();

// ---------- โหมดเดินเต็มจอบนมือถือ และมุมมองแผนที่
const small=matchMedia('(max-width:900px),(max-height:520px)'); var follow=true;
var appView='map', tab='home'; function inApp(){ return document.body.classList.contains('app'); }
// เมนูล่าง: หน้าแรก แผนที่ สแกน สถานที่ บทเพลง
function setTab(t){ if(t==='scan'){ openAR('scan'); return; } if(manual||t==='home'||t==='score') quiet(); tab=t; if(!small.matches){ const e={home:'.hero',map:'#walk',list:'#walk',score:'#score'}[t]; $(e).scrollIntoView({behavior:calm?'auto':'smooth'}); return; }
  document.body.dataset.tab=t; document.body.classList.toggle('app',t==='map'||t==='list'); follow=true; if(t==='map'||t==='list') setView(t); else scrollTo(0,0); $$('#tabbar [data-t]').forEach(b=>b.dataset.t===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')); view(); ui(); }
$$('#tabbar [data-t]').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
function setView(v){ appView=v; $('#walkapp').dataset.view=v; $('.st').scrollTop=0; if(v==='map'){ view(); toCard(cur); } if(v==='list') rows(); status(); }
function openStop(s){ if(A.playing&&manual&&A.cur!==s) quiet(); cur=s; show(); if(!small.matches){ $('.st').scrollIntoView({block:'start'}); ui(); return; } if(!inApp()) setTab('map'); if(appView!=='stop') try{ history.pushState({v:'stop'},'',hash(s)); }catch{} setView('stop'); ui(); }
function closeStop(){ if(appView!=='stop') return; if(manual) quiet(); stopSay(); setView(tab==='list'?'list':'map'); ui(); }
$('#back').onclick=()=>{ if(history.state?.v==='stop') history.back(); else closeStop(); };
addEventListener('popstate',()=>{ if(NAV.on) NAV.close(); else closeStop(); }); // ปัดกลับของมือถือ = กลับหนึ่งขั้น
// การ์ดเลื่อนด้านล่างแผนที่
$('#cards').innerHTML=STOPS.map(s=>`<article data-id="${s.id}"><button data-see aria-label="รายละเอียด ${s.short}"><img src="${img(s)}" alt="" loading="lazy" width="1200" height="900"><span><small></small><b>${s.n} ${s.short}</b></span></button><button class="r" data-go>นำทาง</button></article>`).join('');
$('#cards').onclick=e=>{ const c=e.target.closest('article'); if(!c) return; const s=by[c.dataset.id]; const go=e.target.closest('[data-go]'); if(go&&far(s)<15){ openStop(s); listen(s); } else go?navTo(s):openStop(s); };
let auto=0,ct; function toCard(s){ if(!inApp()||appView!=='map'||NAV.on) return; const b=$(`#cards [data-id="${s.id}"]`), c=$('#cards'); auto=performance.now(); c.scrollTo({left:b.offsetLeft-(c.clientWidth-b.offsetWidth)/2,behavior:calm?'auto':'smooth'}); }
$('#cards').addEventListener('scroll',()=>{ clearTimeout(ct); ct=setTimeout(()=>{ const c=$('#cards'), x=c.scrollLeft+c.clientWidth/2, b=[...c.children].sort((a,b)=>Math.abs(a.offsetLeft+a.offsetWidth/2-x)-Math.abs(b.offsetLeft+b.offsetWidth/2-x))[0]; if(b&&performance.now()-auto>900) peek(by[b.dataset.id]); },140); });
function peek(s){ if(s===cur) return; stopSay(); cur=s; show(); view(s.at); ui(); }
// รายการ
let sort='route'; function rows(){ if(!$('#rows')) return; const g=suggest(), L=[...STOPS]; if(sort==='near') L.sort((a,b)=>far(a)-far(b)); $('#rows').innerHTML=L.map(s=>`<li><button data-play="${s.id}" aria-label="ฟังเพลง ${s.short}"><img src="${img(s)}" alt="" width="120" height="90"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${A.playing&&A.cur===s?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 4l14 8-14 8z'}"/></svg></i></button><button data-id="${s.id}"><small class="${s===g.next&&!g.done?'rec':''}">${heard.has(s.id)?'ฟังแล้ว':s===g.next?'แนะนำต่อไป':'ยังไม่ได้ฟัง'}</small><b>${s.n} ${s.short}</b><span>${GUIDE[s.id][0]}</span></button><em>${metre(far(s))}</em></li>`).join(''); $$('#cards article').forEach(b=>{ const s=by[b.dataset.id]; b.querySelector('[data-go]').textContent=far(s)<15?'ฟังเพลง':'นำทาง'; b.querySelector('small').textContent=(heard.has(s.id)?'ฟังแล้ว · ':s===g.next&&!g.done?'แนะนำต่อไป · ':'')+metre(far(s)); }); }
$('#rows').onclick=e=>{ const p=e.target.closest('[data-play]'), b=e.target.closest('[data-id]'); if(p){ const s=by[p.dataset.play]; if(A.playing&&A.cur===s) quiet(); else listen(s); rows(); } else if(b) openStop(by[b.dataset.id]); };
$$('#sort button').forEach(b=>b.onclick=()=>{ sort=b.dataset.s; $$('#sort button').forEach(x=>x.setAttribute('aria-pressed',x===b)); rows(); });
$('#reset').onclick=()=>{ heard.clear(); store.set({heard:[]}); marks(); };
function view(c){ const on=inApp()&&follow; if(on){ const b=svg.getBoundingClientRect(); if(!b.width) return; const p=c||(GPS.on||drag?pos:cur.at), w=470, h=w*b.height/b.width, x=Math.max(-40,Math.min(840-w,p[0]-w/2)), y=Math.max(-20,Math.min(1130-h,p[1]-h*.44)); svg.setAttribute('viewBox',`${x} ${y} ${w} ${h}`); } else svg.setAttribute('viewBox',inApp()?'-10 -20 820 1330':'0 0 800 945'); svg.classList.toggle('near',on); $('#zoom').setAttribute('aria-pressed',!follow); }
$('#zoom').onclick=()=>{ follow=!follow; view(); }; small.addEventListener('change',()=>{ document.body.classList.remove('app'); if(small.matches) setTab(tab); }); addEventListener('resize',()=>view());
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&A.playing) quiet(); }); addEventListener('pagehide',()=>quiet()); // ออกจากหน้าเว็บแล้วเพลงไม่ค้าง

// ---------- หน้าปก: แตะคำเพื่อฟังเสียง แล้วพลิกเข้าเล่ม
{ const c=$('#cover'), cv=$('#cvw'), x=cv.getContext('2d'), H=[]; let raf=0, on=null, ot=0, lt=0;
  const draw=t=>{ raf=requestAnimationFrame(draw); if(t-lt<33) return; lt=t; H.unshift(on?A.level():0); H.length=Math.min(H.length,107); x.clearRect(0,0,640,88); x.strokeStyle='#2b2721'; x.lineCap='round'; for(let i=0;i<107;i++){ const j=calm?0:Math.sin(i*2.3+Math.floor(t/260)*1.7)*1.1, h=Math.min(40,1.6+(H[i]||0)*240)+j*.6+(i%9===0?1.5:0); x.lineWidth=1.7+.5*Math.sin(i*1.9); x.globalAlpha=.55+.35*Math.sin(i*.8)**2; x.beginPath(); x.moveTo(637-i*6+j*.4,44-h); x.lineTo(637-i*6-j*.4,44+h); x.stroke(); } };
  const hushW=()=>{ clearTimeout(ot); on?.classList.remove('on'); on=null; };
  const show_=()=>{ if(c.open) return; quiet(); c.classList.remove('turn'); c.showModal(); $('#cvh').focus({preventScroll:true}); c.scrollTop=0; H.length=0; $('#cvm').textContent='แตะคำบนภาพ เพื่อฟังเสียงที่จดไว้'; raf=requestAnimationFrame(draw); };
  const go=()=>{ if(!c.open||c.classList.contains('turn')) return; hushW(); if(A.ctx) A.hush(); const end=()=>{ cancelAnimationFrame(raf); c.close(); c.classList.remove('turn'); }; if(calm){ end(); return; } c.classList.add('turn'); setTimeout(end,960); };
  $('#coverin').onclick=()=>{ A.arm(); go(); }; c.addEventListener('cancel',e=>{ e.preventDefault(); go(); });
  c.querySelector('.art').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const s=by[b.dataset.s], same=b===on; hushW(); A.arm(); A.hush(); if(same){ $('#cvm').textContent='แตะคำบนภาพ เพื่อฟังเสียงที่จดไว้'; return; } on=b; b.classList.add('on'); A.sound(s); $('#cvm').textContent='จดที่ '+s.short+' จุดที่ '+s.n; ot=setTimeout(()=>{ A.hush(); hushW(); },6500); };
  for(const q of ['#tocover','#tocover2']) $(q).onclick=()=>{ scrollTo(0,0); show_(); };
  if(!location.hash&&!sessionStorage.getItem('ar')&&!sessionStorage.getItem('songkhla-again')) show_(); }
$('.pw_').innerHTML='<path d="'+Array.from({length:60},(_,i)=>{ const h=2+22*Math.abs(Math.sin(i*.31)*Math.sin(i*.11+.4))+4*Math.abs(Math.sin(i*1.9)); return `M${5+i*4.9} ${30-h}V${30+h}`; }).join('')+'"/>';

// ---------- เริ่ม
let ht=0; setInterval(()=>{ const t=A.time(); if(A.playing&&!A.held&&A.cur&&!A.loading){ if(ht.s!==A.cur) ht={s:A.cur,n:0}; if(++ht.n===48&&!heard.has(A.cur.id)){ heard.add(A.cur.id); store.set({heard:[...heard]}); marks(); } } // ฟังครบ 12 วินาทีนับว่าฟังแล้ว
  if(A.playing&&!A.held&&!A.loading&&t>=63){ quiet(); if(tab==='list') rows(); return; } // จบเพลงแล้วหยุด ไม่วนซ้ำ
 $('#mp').style.width=t/64*100+'%'; if(A.cur!==cur) return; $('#seek').value=t; $('#tm').textContent=`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`; $('#bars').querySelectorAll('i').forEach((b,i)=>b.classList.toggle('past',i/96<t/64)); },250);
const fromHash=()=>STOPS.find(s=>hash(s)===location.hash);
const scanned=arFrom(location.hash), h0=scanned||fromHash(); cur=h0||STOPS[0]; ready=true; show(); place([...cur.at]); if(small.matches) setTab(h0&&!scanned?'map':'home'); ui();
let back=null; try{ back=JSON.parse(sessionStorage.getItem('ar')); sessionStorage.removeItem('ar'); }catch{} // หน้าโหลดใหม่หลังอนุญาตกล้อง
if(back&&by[back[0]]){ select(by[back[0]]); AR.open(cur,back[1]?'ask':'view'); } else if(scanned) AR.open(scanned,'ask'); // มาจากการสแกนป้าย
else if(h0) small.matches?openStop(h0):$('#walk').scrollIntoView();
marks();
addEventListener('hashchange',()=>{ const q=arFrom(location.hash), s=q||fromHash(); if(!s) return; if(s!==cur) select(s,{push:false}); if(q) AR.open(q,'ask'); });
try{ const w=sessionStorage.getItem('songkhla-again'); if(w){ sessionStorage.removeItem('songkhla-again'); if(canGPS){ if(small.matches) setTab('map'); NAV.want=by[w]||null; startGPS(); } } }catch(e){ console.error(e); }
}
