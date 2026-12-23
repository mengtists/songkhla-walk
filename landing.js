// หน้า landing: ผังเส้นทาง (PLAN) + ภาพตัดเสียงตามระยะเดิน (SECTION) ลากแล้วดังเป็นเสียงสังเคราะห์
// อาคารเป็นโมเดลชุดเดียวกับข้างใน เรนเดอร์ไว้ใน img/town.webp (แถวบน = สว่าง แถวล่าง = มืด) ด้วยกล้อง TOWN.m
const TOWN={"W": 1500, "H": 1300, "dy": 636, "m": [4.077346, 0, 0, 0, 0, 3.511852, -0.687979, -0.665422, 0, -3.130565, -0.771771, -0.746467, -1610.551707, 1565.282657, 2606.342392, 2717.609855], "s": {"02": [0, 0, 238, 370, 421, 779], "0X": [240, 0, 130, 163, 893, 833], "10": [372, 0, 231, 161, 1103, 709], "06": [605, 0, 162, 157, 575, 373], "03": [769, 0, 187, 156, 725, 806], "04": [0, 372, 199, 154, 307, 235], "07": [201, 372, 202, 140, 830, 987], "09": [405, 372, 185, 137, 916, 597], "01": [592, 372, 220, 136, 587, 970], "08": [814, 372, 143, 122, 863, 483], "05": [0, 528, 183, 106, 309, 424]}};
function makeCover({A,legs,calm,quiet}){
const $=q=>document.querySelector(q), D=$('#cover'), cv=$('#cvs'), x=cv.getContext('2d'), hyp=Math.hypot, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), N=STOPS.length;
const im=new Image(); im.src='img/town.webp?v=34'; const rnd=i=>{ const s=Math.sin(i*127.1+11.7)*43758.5453; return s-Math.floor(s); };
// ---- เส้นทางจริงต่อกันเป็นเส้นเดียว
const P=[], Q=[0]; let L=0; legs.forEach((l,i)=>{ l.forEach((p,j)=>{ if(j||!i){ if(P.length) L+=hyp(p[0]-P[P.length-1][0],p[1]-P[P.length-1][1]); P.push([p[0],p[1],L]); } }); Q.push(L); }); const at=Q.map(v=>v/L);
const walk=u=>{ const d=clamp(u)*L; let i=1; while(i<P.length-1&&P[i][2]<d) i++; const a=P[i-1],b=P[i],k=(d-a[2])/((b[2]-a[2])||1); return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]; };
// ---- เส้นชั้นรอบเส้นทาง: ระยะห่างจากถนนเท่ากันทุกเส้น (marching squares)
const LV=[13,27,42,58,76,96,118], ISO=LV.map(()=>[]); { const S=13,X0=-60,Y0=-70,nx=72,ny=86,F=[]; for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){ const px=X0+i*S,py=Y0+j*S; let m=1e9; for(let k=1;k<P.length;k++){ const a=P[k-1],b=P[k],vx=b[0]-a[0],vy=b[1]-a[1],t=clamp(((px-a[0])*vx+(py-a[1])*vy)/(vx*vx+vy*vy||1)); m=Math.min(m,hyp(px-a[0]-vx*t,py-a[1]-vy*t)); } F.push(m); }
  LV.forEach((v,n)=>{ for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const c=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]], f=c.map(([a,b])=>F[b*(nx+1)+a]), o=[]; for(let e=0;e<4;e++){ const g=(e+1)%4; if((f[e]<v)!==(f[g]<v)){ const t=(v-f[e])/(f[g]-f[e]); o.push([X0+(c[e][0]+(c[g][0]-c[e][0])*t)*S,Y0+(c[e][1]+(c[g][1]-c[e][1])*t)*S]); } } for(let e=0;e+1<o.length;e+=2) ISO[n].push(o[e],o[e+1]); } }); }
// ---- ภาพตัด: ความดังจริงของเพลงทั้ง 11 ท่อน เรียงตามระยะเดิน
const SN=330, SEC=[...Array(SN)].map((_,i)=>{ const u=i/(SN-1); let k=0; while(k<N-2&&at[k+1]<u) k++; const t=clamp((u-at[k])/(at[k+1]-at[k])), a=PEAKS[STOPS[k].id], b=PEAKS[STOPS[k+1].id], e=t*t*(3-2*t), v=(p,s)=>{ let r=0; const c=Math.floor(s*95); for(let q=-7;q<=7;q++) r+=p[(c+q+96)%96]; return r/1500; }; return v(a,t)*(1-e)+v(b,t)*e; }); { const lo=Math.min(...SEC),hi=Math.max(...SEC); SEC.forEach((v,i)=>SEC[i]=(v-lo)/(hi-lo)); }
const secAt=u=>{ const i=clamp(u)*(SN-1),a=i|0; return SEC[a]+(SEC[Math.min(SN-1,a+1)]-SEC[a])*(i-a); };

// ---- เสียง: คลิก ไซน์ นอยส์ บนตาราง 16 ช่อง รูปแบบเปลี่ยนตามอาคารที่อยู่ใกล้
const T16=.118, MOT=[220,293.66,329.63,440]; let snd=false, out=null, dr=null, nb=null, nextT=0, step=0, dens=.45; const Ev=[]; // Ev = เหตุการณ์สำหรับวาด
function start(){ A.arm(); A.hush(); const c=A.ctx; if(!out){ out=c.createGain(); out.gain.value=0; out.connect(A.fx); nb=c.createBuffer(1,c.sampleRate,c.sampleRate); const d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    dr=[-1,1].map(s=>{ const o=c.createOscillator(),g=c.createGain(),p=pan(s*.9); g.gain.value=.035; o.frequency.value=110; o.connect(g); g.connect(p); p.connect(out); o.start(); return {o,s}; }); }
  out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(.6,c.currentTime,.03); snd=true; nextT=0; label(); }
function stop(){ if(!snd) return; snd=false; out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(0,A.ctx.currentTime,.03); label(); }
function pan(v){ const c=A.ctx, p=c.createStereoPanner?c.createStereoPanner():c.createGain(); if(p.pan) p.pan.value=v; return p; }
function sine(t,f,d,g,p,f2){ const c=A.ctx,o=c.createOscillator(),e=c.createGain(),q=pan(p); o.frequency.setValueAtTime(f,t); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+d); e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(g,t+.0015); e.gain.setValueAtTime(g,t+d*.6); e.gain.linearRampToValueAtTime(0,t+d); o.connect(e); e.connect(q); q.connect(out); o.start(t); o.stop(t+d+.01); }
function noise(t,d,g,f,p){ const c=A.ctx,s=c.createBufferSource(),h=c.createBiquadFilter(),e=c.createGain(),q=pan(p); s.buffer=nb; h.type='highpass'; h.frequency.value=f; e.gain.setValueAtTime(g,t); e.gain.setValueAtTime(g,t+d*.8); e.gain.linearRampToValueAtTime(0,t+d); s.connect(h); h.connect(e); e.connect(q); q.connect(out); s.start(t,Math.random()*.8,d+.01); }
function beat(n,t,ms){ const i=near, k=n&15, s=STOPS[i], rt=s.room.rt, hits=3+(i*5)%6+Math.round(dens*5), ev=(type,v,p)=>Ev.push({ms:ms,type,v,p,i});
  if((n*hits)%16<hits){ const f=1800+(i*733+((n*7)&3)*910)%4600, p=n&1?.85:-.85; if(snd) sine(t,f,.0035+.004*(k%3),.34,p); ev('click',f/6400,p); }
  if(k===0||k===(i%2?10:7)||(k===14&&i%3===0)){ if(snd){ sine(t,54,.13,.5,0,46); sine(t,162,.05,.2,0,92); } ev('sub',1,0); }
  if(k%8===4||(dens>.55&&k%8===7)){ const f=MOT[(n>>2)&3]*(i&1?4:8)*(dens>.8?2:1), d=.035+Math.min(.3,rt*.075); if(snd) sine(t,Math.min(f,5200),d,.13,k<8?-.6:.6); ev('tone',f/5200,k<8?-.6:.6); }
  if(k===8||(k===13&&(n>>4)%2)){ const d=.01+.05*rnd(i+k); if(snd) noise(t,d,.2,5200-i*260,k===8?.4:-.4); ev('noise',d*18,0); }
  if((n&63)>=60||burst>0){ const b=(Math.round(s.at[0])<<10)|Math.round(s.at[1]); for(let q=0;q<4;q++) if((b>>((q+k*4)%20))&1){ const tt=t+q*T16/4; if(snd) sine(tt,q&1?3300:6100,.0025,.2,q&1?1:-1); Ev.push({ms:ms+q*T16*250,type:'bit',v:q/4,p:q&1?1:-1,i}); } if(burst>0) burst--; }
  if(snd&&k===0){ const f=MOT[(n>>4)&3]/2*(i%3===2?1.5:1); dr.forEach(o=>o.o.frequency.setTargetAtTime(f+o.s*(.35+i*.12),t,.02)); } }
let near=0, burst=0, clock=0; function sched(now){ const c=snd?A.ctx.currentTime:0; if(snd){ if(nextT<c) nextT=c+.03; while(nextT<c+.12){ beat(step++,nextT,now+(nextT-c)*1000); nextT+=T16; } } else { if(clock<now-300) clock=now; while(clock<now+60){ beat(step++,0,clock); clock+=T16*1000; } } }

// ---- วาด
let W=0,H=0,R=1,pl,sc,u=0,hold=false,raf=0,last=0,touch=0,fft=null,band=new Float32Array(8),lit=STOPS.map(()=>0),kick=0,tone=0,bits=[]; const M=TOWN.m;
const proj=(a,b,h=0)=>{ const w=M[3]*a+M[7]*h+M[11]*b+M[15]; return [pl.x+((M[0]*a+M[4]*h+M[8]*b+M[12])/w*.5+.5)*TOWN.W*pl.k, pl.y+(.5-(M[1]*a+M[5]*h+M[9]*b+M[13])/w*.5)*TOWN.H*pl.k]; };
function size(){ if((visualViewport?.scale||1)===1&&D.style.height!==innerHeight+'px') D.style.height=innerHeight+'px'; const w=D.clientWidth,h=D.clientHeight; if(w===W&&h===H) return; W=w; H=h; R=Math.min(2,devicePixelRatio||1); cv.width=W*R; cv.height=H*R; const s=$('#csec').getBoundingClientRect(), p=$('#cplan').getBoundingClientRect(); sc={x:s.left,y:s.top,w:s.width,h:s.height};
  const bx=TOWN.b, k=Math.min(p.width/(bx[2]-bx[0]),p.height/(bx[3]-bx[1])); pl={k,x:p.left+(p.width-(bx[2]-bx[0])*k)/2-bx[0]*k,y:p.top+(p.height-(bx[3]-bx[1])*k)/2-bx[1]*k}; }
TOWN.b=Object.values(TOWN.s).reduce((b,s)=>[Math.min(b[0],s[4]),Math.min(b[1],s[5]),Math.max(b[2],s[4]+s[2]),Math.max(b[3],s[5]+s[3])],[1e9,1e9,0,0]);
// จัดตำแหน่งไม่ให้อาคารทับกัน: หลังที่เลือกขยายแล้วอยู่กับที่ หลังอื่นขยับหลบ ถ้าที่ไม่พอค่อยลดขนาดลง
let lay=null, layKey=''; const pos=STOPS.map(()=>null);
function layout(){ const key=near+'|'+W+'x'+H; if(key===layKey) return lay; layKey=key; const p=$('#cplan').getBoundingClientRect(), B=[p.left-6,p.top,p.right+6,p.bottom], gap=W<700?4:8; let best=null;
  for(let g=W<700?1.7:1.5, o=1; ; ){ const r=STOPS.map((s,k)=>{ const q=TOWN.s[s.id], f=(k===near?g:o)*pl.k, w=q[2]*f, h=q[3]*f; return {w,h,x:pl.x+(q[4]+q[2]/2)*pl.k,y:pl.y+(q[5]+q[3])*pl.k-h/2,f}; }), fit=a=>{ a.x=clamp(a.x,B[0]+a.w/2,B[2]-a.w/2); a.y=clamp(a.y,B[1]+a.h/2,B[3]-a.h/2); }; r.forEach(fit); let bad=1;
    for(let it=0;it<500&&bad;it++){ bad=0; for(let i=0;i<N;i++) for(let j=i+1;j<N;j++){ const a=r[i],b=r[j],ox=(a.w+b.w)/2+gap-Math.abs(a.x-b.x),oy=(a.h+b.h)/2+gap-Math.abs(a.y-b.y); if(ox<=.5||oy<=.5) continue; bad++; const wa=i===near?0:j===near?1:.5, wb=1-wa, ax=ox<oy?'x':'y', m=Math.min(ox,oy)*(it<250?.55:1), d=(b[ax]-a[ax]||(j-i)*.01)>0?1:-1; a[ax]-=d*m*wa; b[ax]+=d*m*wb; } r.forEach(fit); }
    best={r,bad}; if(!bad||o<.55) break; if(g>o*1.35) g-=.08; else { o-=.05; g-=.05; } } lay=best.r; lay.bad=best.bad; return lay; }
const order=STOPS.map((s,i)=>i).sort((a,b)=>{ const f=i=>{ const q=TOWN.s[STOPS[i].id]; return q[5]+q[3]; }; return f(a)-f(b); });
const li=(a,b,c,d)=>{ x.beginPath(); x.moveTo(a,b); x.lineTo(c,d); x.stroke(); }, bone=a=>`rgba(236,231,220,${a})`;
function tick(now){ raf=requestAnimationFrame(tick); const dt=Math.min(.05,(now-last)/1000); last=now; size(); if(!W) return;
  if(!hold&&!calm&&now-touch>1600){ u+=dt/46; if(u>1) u=0; } // ปล่อยมือแล้วเดินต่อเองช้า ๆ
  let i=0; at.forEach((v,k)=>{ if(Math.abs(v-u)<Math.abs(at[i]-u)) i=k; }); if(i!==near){ near=i; burst=8; info(); } sched(now);
  if(snd){ fft??=new Uint8Array(512); A.an.getByteFrequencyData(fft); for(let k=0;k<8;k++){ let m=0; for(let q=1<<k;q<2<<k&&q<512;q++) m=Math.max(m,fft[q]); band[k]+=(m/255-band[k])*.45; } } else for(let k=0;k<8;k++) band[k]+=((calm?.15:.16+.12*Math.sin(now/700+k*1.3))-band[k])*.1;
  kick*=Math.exp(-dt*9); tone*=Math.exp(-dt*7); for(let k=Ev.length-1;k>=0;k--) if(Ev[k].ms<=now){ const e=Ev.splice(k,1)[0]; if(e.type==='sub') kick=1; if(e.type==='tone') tone=1; bits.push({...e,t:now}); } while(bits.length&&now-bits[0].t>520) bits.shift();
  x.setTransform(R,0,0,R,0,0); x.fillStyle='#0c0c0c'; x.fillRect(0,0,W,H); x.lineJoin='round'; const m=Math.min(1,pl.k*1.7);
  // ชั้นความสูงรอบเส้นทาง แต่ละเส้นยุบตัวตามย่านความถี่
  ISO.forEach((s,n)=>{ const h=-(n+1)*(5+band[n]*16); x.strokeStyle=bone(.34-n*.036+band[n]*.22); x.lineWidth=.8; x.beginPath(); for(let q=0;q<s.length;q+=2){ const a=proj(s[q][0],s[q][1],h),b=proj(s[q+1][0],s[q+1][1],h); x.moveTo(a[0],a[1]); x.lineTo(b[0],b[1]); } x.stroke(); });
  const path=(a,b)=>{ x.beginPath(); const s=walk(a); x.moveTo(...proj(...s)); for(const p of P) if(p[2]>a*L&&p[2]<b*L) x.lineTo(...proj(p[0],p[1])); x.lineTo(...proj(...walk(b))); x.stroke(); };
  x.strokeStyle=bone(.5); x.lineWidth=1.3*m+.3; path(0,1); x.strokeStyle='#fff'; x.lineWidth=2.2*m+.6; path(0,Math.max(.0005,u));
  // เส้นโยงจากผังลงภาพตัด
  const SX=v=>sc.x+v*sc.w, SY=v=>sc.y+sc.h*(.60-.52*v); x.lineWidth=1; STOPS.forEach((s,k)=>{ const p=proj(...s.at), on=lit[k]; x.setLineDash([4,5]); x.strokeStyle=k===near?'#c0272d':bone(.17); x.globalAlpha=k===near?.35+.65*on:1; li(p[0],p[1],SX(at[k]),sc.y); x.setLineDash([]); x.strokeStyle=k===near?'#c0272d':bone(.26); li(SX(at[k]),sc.y,SX(at[k]),sc.y+sc.h); x.globalAlpha=1; });
  // อาคาร: มืด แล้วสว่างเมื่อเดินผ่าน
  const G=layout(), e_=1-Math.exp(-dt*(calm?60:9)); if(im.complete&&im.naturalWidth) for(const k of [...order.filter(k=>k!==near),near]){ const s=TOWN.s[STOPS[k].id], tg=k===near?1:0, t=G[k], c=pos[k]??={...t}; lit[k]+=(tg-lit[k])*(1-Math.exp(-dt*(tg?9:5))); for(const q of ['x','y','w','h']) c[q]+=(t[q]-c[q])*e_; const w=c.w,h=c.h,X=c.x-w/2,Y=c.y-h/2; const draw=(sy,a)=>{ x.globalAlpha=a; if(k===near&&tone>.35&&!calm){ const n=9; for(let q=0;q<n;q++) x.drawImage(im,s[0],s[1]+sy+s[3]*q/n,s[2],s[3]/n,X+(rnd(step*13+q)-.5)*tone*tone*(rnd(step+q*7)>.55?14:0)*m,Y+h*q/n,w,h/n+.5); } else x.drawImage(im,s[0],s[1]+sy,s[2],s[3],X,Y,w,h); x.globalAlpha=1; }; if(lit[k]<.98) draw(TOWN.dy,1); if(lit[k]>.02) draw(0,lit[k]); }
  { const p=proj(...walk(u)); x.fillStyle='#c0272d'; const r=3+kick*3; x.fillRect(p[0]-r,p[1]-r,r*2,r*2); x.strokeStyle='#fff'; x.lineWidth=1.5; x.strokeRect(p[0]-r-1.5,p[1]-r-1.5,r*2+3,r*2+3); }
  // ภาพตัด: เส้นหลักหนึ่งเส้นกับเงาสะท้อนเก้าเส้น
  const step_=Math.max(1,Math.floor(SN/sc.w*2.2)); for(let l=9;l>=0;l--){ x.beginPath(); for(let q=0;q<SN;q+=step_){ const v=q/(SN-1), d=Math.exp(-Math.abs(v-u)*9), j=(rnd(q*3+l*97+Math.floor(now/(snd?50:140))*(d>.12?1:0))-.5)*(1.6+d*(band[2+l%5]*sc.h*.34)), y=SY(SEC[q])+l*sc.h*.041*(1-.18*SEC[q])+j; q?x.lineTo(SX(v),y):x.moveTo(SX(v),y); } x.strokeStyle=l?bone(.42-l*.04):'#fff'; x.lineWidth=l?.8:1.8; x.stroke(); }
  for(const b of bits){ const a=1-(now-b.t)/520; if(b.type==='click'){ const X=SX(u)+b.p*(10+b.v*sc.w*.22); x.fillStyle=`rgba(255,255,255,${a})`; x.fillRect(X,sc.y+sc.h*(1-b.v)*.8,1.5,sc.h*.2); } else if(b.type==='bit'){ x.fillStyle=`rgba(255,255,255,${a})`; x.fillRect(sc.x+rnd(b.t)*sc.w,sc.y+sc.h-5,3+b.v*22,5); } else if(b.type==='noise'){ x.fillStyle=`rgba(236,231,220,${a*.5})`; for(let q=0;q<14;q++) x.fillRect(SX(u)+(rnd(b.t+q)-.5)*sc.w*.18,sc.y+rnd(b.t+q*3)*sc.h,5,1); } else if(b.type==='sub'){ const p=proj(...walk(u)), r=(1-a)*90*m+6; x.strokeStyle=`rgba(255,255,255,${a*.55})`; x.lineWidth=1; x.strokeRect(p[0]-r,p[1]-r*.6,r*2,r*1.2); } }
  x.fillStyle='#fff'; x.fillRect(SX(u)-1.5,sc.y-4,3,sc.h+8);
  // แถบข้อมูล: พิกัดจริงของจุดนี้เป็นเลขฐานสอง ไหลตามจังหวะ
  { const y=sc.y+sc.h+8, n=Math.round(sc.w/6), s=STOPS[near], b=(Math.round(s.at[0])<<10)|Math.round(s.at[1]); x.fillStyle=bone(.8); for(let q=0;q<n;q++) if((b>>((q+(calm?0:step))%20))&1) x.fillRect(sc.x+q*sc.w/n,y,sc.w/n*(q%3?.45:.9),6); } }

const label=()=>{ $('#csnd').setAttribute('aria-pressed',snd); $('#csnd span').textContent=snd?'ปิดเสียง':'เปิดเสียง'; $('#chint').textContent=snd?'ลากซ้ายขวาเพื่อเดิน ขึ้นลงเพื่อเปลี่ยนจังหวะ':'แตะหรือลากบนภาพ เพื่อเล่นเสียงของเมือง'; };
const info=()=>{ const s=STOPS[near]; $('#cnum').textContent=s.n==='★'?'★':String(s.n).padStart(2,'0'); $('#cname').textContent=s.short; $('#cdat').textContent=`${Math.round(at[near]*L*M_PER_PX)} ม.  สะท้อน ${s.room.rt.toFixed(1)} วิ`; D.setAttribute('data-n',near); };
const move=e=>{ touch=performance.now(); const X=e.clientX,Y=e.clientY; if(Y>sc.y-24){ u=clamp((X-sc.x)/sc.w); dens=clamp(1-(Y-sc.y)/sc.h); } else { let b=null,bd=1e9; for(let k=0;k<=200;k++){ const p=proj(...walk(k/200)), d=hyp(p[0]-X,p[1]-Y)+Math.abs(k/200-u)*40; if(d<bd){ bd=d; b=k/200; } } STOPS.forEach((s,k)=>{ const q=pos[k]||layout()[k], inn=Math.abs(q.x-X)<q.w/2+3&&Math.abs(q.y-Y)<q.h/2+3, d=inn?-10:hyp(q.x-X,q.y-Y); if(d<bd+(inn?0:4)){ bd=d; b=at[k]; } }); if(b!==null) u=b; dens=clamp(.25+.6*(1-Y/H)); } };
cv.addEventListener('pointerdown',e=>{ hold=true; cv.setPointerCapture(e.pointerId); if(!snd) start(); burst=8; move(e); }); cv.addEventListener('pointermove',e=>{ if(hold) move(e); }); for(const k of ['pointerup','pointercancel']) cv.addEventListener(k,()=>{ hold=false; touch=performance.now(); if(snd) A.arm(); }); // iPhone ยอมเปิดเสียงตอนปล่อยนิ้ว
$('#csnd').onclick=()=>snd?stop():start(); cv.addEventListener('keydown',e=>{ const d={ArrowRight:1,ArrowLeft:-1}[e.key]; if(!d) return; e.preventDefault(); u=at[(near+d+N)%N]; touch=performance.now(); }); document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); }); addEventListener('pagehide',stop);
function show(){ if(D.open) return; quiet(); D.classList.remove('out'); D.showModal(); D.scrollTop=0; W=0; layKey=''; pos.fill(null); u=0; near=0; info(); label(); last=performance.now(); raf=requestAnimationFrame(tick); $('#cvh').focus({preventScroll:true}); }
function hide(){ if(!D.open||D.classList.contains('out')) return; stop(); const end=()=>{ cancelAnimationFrame(raf); D.close(); D.classList.remove('out'); }; if(calm){ end(); return; } D.classList.add('out'); setTimeout(end,720); }
$('#coverin').onclick=()=>{ A.arm(); hide(); }; D.addEventListener('cancel',e=>{ e.preventDefault(); hide(); });
return {show,hide,layout}; }
