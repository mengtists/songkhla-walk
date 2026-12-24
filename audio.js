// กติกาเดียวของเครื่องเสียง: มีเสียงเดียวเสมอ กดอะไรใหม่ เสียงเดิม (รวมหางสะท้อน) ถูกตัดก่อน
// เพลง / เสียงเหตุการณ์ / โมทีฟ / คำบรรยาย ไม่เล่นพร้อมกัน
// ไฟล์ audio/ID-music.mp3 (ดนตรีแห้ง) และ audio/ID-city.mp3 (เสียงเมือง) เปลี่ยนเป็นงานบันทึกจริงได้โดยใช้ชื่อเดิม
const LOOP=64, PAD=.1, FADE=.07, DRY={room:{rt:.05,pre:0,lp:9000,taps:[],wet:0}}; // DRY = ไม่มีห้อง ใช้เทียบกับอาคาร
class Walk {
  constructor(){ this.ctx=null; this.t={}; this.voice=null; this.cur=null; this.playing=false; this.pos=0; this.t0=0; this.lv={music:.9,city:.12,echo:.5}; this.duck=1; this.vol=1; this.user=1; this.onerror=()=>{}; this.onremote=()=>{};
    try{ this.bc=new BroadcastChannel('songkhla-walk'); this.bc.onmessage=()=>{ if(this.playing){ this.pause(); this.onremote(); } }; }catch{} } // เปิดหลายแท็บก็ดังแท็บเดียว
  init(){ if(this.ctx) return; const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)(); this.master=c.createGain(); this.master.gain.value=0;
    this.an=c.createAnalyser(); this.an.fftSize=1024; this.an.smoothingTimeConstant=.2; this.bus=c.createGain(); this.bus.gain.value=.8*this.user;
const k=c.createDynamicsCompressor(), up=c.createGain(), lim=c.createDynamicsCompressor(); k.threshold.value=-30; k.knee.value=18; k.ratio.value=3.5; k.attack.value=.02; k.release.value=.3; up.gain.value=1.55; lim.threshold.value=-3; lim.knee.value=0; lim.ratio.value=20; lim.attack.value=.002; lim.release.value=.12; // ดันช่วงเบาให้ได้ยินกลางถนน แล้วกันเสียงแตก
    this.bus.connect(this.master); this.master.connect(this.an); this.an.connect(k); k.connect(up); up.connect(lim); lim.connect(c.destination); this.fx=c.createGain(); this.fx.connect(this.an); this.buf=new Float32Array(1024);
    const wake=()=>{ if(this.playing&&c.state!=='running') c.resume(); }; c.onstatechange=()=>{ wake(); this.onstate?.(); }; for(const e of ['pointerup','touchend','keyup']) addEventListener(e,wake); document.addEventListener('visibilitychange',wake); }
  unlock(){ // iPhone: ให้ดังแม้เปิดสวิตช์เงียบ
    try{ if(navigator.audioSession) navigator.audioSession.type='playback'; }catch{}
    if(!this.el&&/iP(hone|ad|od)|Macintosh.*Mobile/.test(navigator.userAgent+(navigator.maxTouchPoints>1?' Mobile':''))){ const n=8000,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt(0)); w(0,'RIFF'); v.setUint32(4,36+n,true); w(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,8000,true); v.setUint32(28,8000,true); v.setUint16(32,1,true); v.setUint16(34,8,true); w(36,'data'); v.setUint32(40,n,true); b.fill(128,44); const a=this.el=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'}))); a.loop=true; a.setAttribute('playsinline',''); }
    this.el?.play().catch(()=>{}); }
  ir(s){ if(s.ir) return s.ir; // ห้องสะท้อนจำลอง: ลูกสะท้อนแรก (taps) + หางที่ค่อยจาง + ความทุ้มเพิ่มตามเวลา
    const c=this.ctx,r=s.room,n=Math.ceil((r.pre+r.rt*.8+.05)*c.sampleRate),b=c.createBuffer(2,n,c.sampleRate);
    for(let ch=0;ch<2;ch++){ const d=b.getChannelData(ch); let y=0,e=1,a=.5; const p=Math.floor(r.pre*c.sampleRate), q=Math.exp(-6.9/r.rt/c.sampleRate);
      for(let i=p;i<n;i++){ if(!((i-p)&63)) a=1-Math.exp(-6.283*r.lp*(.35+.65*e)/c.sampleRate); y+=a*((Math.random()*2-1)-y); d[i]=y*e*.5; e*=q; }
      for(const [t,g] of r.taps){ const i=Math.floor(t*(1+ch*.03)*c.sampleRate); for(let j=0;j<60&&i+j<n;j++) d[i+j]+=g*.5*(ch?.8:1)*Math.exp(-j/9)*2.2*(j%2?-.4:1); } }
    return s.ir=b; }
  node(s){ let t=this.t[s.id]; if(t) return t; this.init(); const c=this.ctx,G=()=>c.createGain(); t=this.t[s.id]={s,mu:G(),ci:G(),wet:G(),out:G(),conv:c.createConvolver()};
    t.conv.buffer=this.ir(s); t.mu.connect(t.out); t.ci.connect(t.out); t.mu.connect(t.conv); t.conv.connect(t.wet); t.wet.connect(t.out); t.out.connect(this.bus); this.mixOne(t);
    const get=async f=>{ const r=await fetch(`audio/${s.id}-${f}.mp3`); if(!r.ok) throw Error(r.status); const x=await r.arrayBuffer(); return new Promise((a,b)=>c.decodeAudioData(x,a,b)); };
    // ดนตรีมาก่อนก็เริ่มเล่นเลย เสียงเมืองตามมาสมทบทีหลังที่จังหวะเดียวกัน เน็ตช้าจึงไม่ต้องรอสองไฟล์
    t.b=[]; t.ready=get('music').then(b=>{ t.b[0]=b; if(this.err===s.id) this.err=null; this.onload?.(); if(this.playing&&this.cur===s&&!this.voice) this.start(t); get('city').then(c=>{ t.b[1]=c; this.join(t); }).catch(()=>{}); })
      .catch(e=>{ if(this.t[s.id]===t) delete this.t[s.id]; if(this.cur===s){ this.err=s.id; this.pos=this.time(); this.playing=this.held=false; this.onerror(s,e); } }); return t; }
  mixOne(t){ const n=this.ctx.currentTime,q=(p,v)=>p.setTargetAtTime(v,n,.08); q(t.mu.gain,this.lv.music*(t.s.vol||1)); q(t.ci.gain,this.lv.city); q(t.wet.gain,this.lv.echo*t.s.room.wet*2.1); }
  mix(k,v){ this.lv[k]=v; if(this.ctx) Object.values(this.t).forEach(t=>this.mixOne(t)); }
  src(t,k,at,f){ const c=this.ctx,s=c.createBufferSource(),g=c.createGain(); g.gain.setValueAtTime(0,at); g.gain.linearRampToValueAtTime(1,at+f); s.buffer=t.b[k]; s.loop=true; s.loopStart=PAD; s.loopEnd=PAD+LOOP; s.connect(g); g.connect(k?t.ci:t.mu); s.start(at,PAD+((this.pos+at-this.t0)%LOOP+LOOP)%LOOP); this.voice.src.push(s); this.voice.gs.push(g); this.voice['k'+k]=1; }
  start(t){ if(!t.b[0]||this.voice||this.held||!this.playing) return; const at=Math.max(this.ctx.currentTime+.02,this.free||0); if(at>this.t0&&!t.went){ this.t0=at; } t.went=1; t.out.gain.cancelScheduledValues(0); t.out.gain.setValueAtTime(1,at); this.voice={t,src:[],gs:[]}; this.src(t,0,at,.22); if(t.b[1]) this.src(t,1,at,.22); }
  join(t){ if(this.voice?.t===t&&!this.voice.k1) this.src(t,1,this.ctx.currentTime+.05,1.2); }
  stop(f=FADE){ const v=this.voice; if(!v) return; this.voice=null; const n=this.ctx.currentTime; v.gs.forEach(g=>{ const x=g.gain.value; g.gain.cancelScheduledValues(0); g.gain.setValueAtTime(x,n); g.gain.linearRampToValueAtTime(0,n+f); }); v.t.out.gain.cancelScheduledValues(0); v.t.out.gain.setValueAtTime(1,n); v.t.out.gain.linearRampToValueAtTime(0,n+f); v.src.forEach(s=>s.stop(n+f+.02)); this.free=n+f+.03; }
  hold(){ if(!this.playing||this.held) return; this.pos=this.time(); this.held=true; this.stop(); }                 // พักเพลงไว้ที่เดิม
  release(){ clearTimeout(this.ht); if(!this.held) return; this.held=false; this.t0=Math.max(this.ctx.currentTime,this.free||0); if(this.cur) this.start(this.node(this.cur)); } // เสียงถัดไปเริ่มได้หลังเวลานี้
  focus(s,again){ if(this.cur===s&&!again) return; this.cur=s; if(!this.ctx){ this.pos=0; return; } clearTimeout(this.ht); this.held=false; this.hush(); this.stop(.32); this.pos=0; this.t0=Math.max(this.ctx.currentTime,this.free||0); if(!s) return; const t=this.node(s); if(this.playing) this.start(t);
    for(const [k,o] of Object.entries(this.t)) if(o!==t&&Object.keys(this.t).length>3){ setTimeout(()=>o.out.disconnect(),6000); delete this.t[k]; } }
  setVol(v,u){ this.vol=v; if(u!==undefined) this.user=u; if(this.ctx) this.bus.gain.setTargetAtTime(.8*v*this.user,this.ctx.currentTime,.08); }
  time(){ return this.ctx&&this.playing&&!this.held?Math.max(0,this.pos+this.ctx.currentTime-this.t0)%LOOP:this.pos; }
  arm(){ this.init(); this.unlock(); this.ctx.resume(); } // เตรียมเสียงไว้ตอนผู้ใช้แตะ เพื่อให้เพลงเริ่มเองได้เมื่อเดินถึง
  async play(){ this.init(); this.unlock(); this.ctx.resume(); if(this.playing) return; this.playing=true; this.bc?.postMessage(1); this.t0=this.ctx.currentTime; this.master.gain.cancelScheduledValues(0); this.master.gain.setTargetAtTime(this.duck,this.t0,.1); if(this.cur) this.start(this.node(this.cur)); }
  pause(){ this.hush(); clearTimeout(this.ht); if(!this.playing) return; this.pos=this.time(); this.playing=this.held=false; this.stop(.18); if(!document.body.matches('.gps,.naving')) this.el?.pause(); }
  get loading(){ return this.playing&&!!this.cur&&!this.t[this.cur.id]?.b[0]; }
  seek(p){ this.pos=p; if(!this.ctx) return; this.t0=this.ctx.currentTime; if(this.playing&&this.cur){ this.stop(.05); this.t0=this.free; this.start(this.node(this.cur)); } }
  level(){ if(!this.ctx) return 0; this.an.getFloatTimeDomainData(this.buf); let s=0; for(const v of this.buf) s+=v*v; return Math.sqrt(s/this.buf.length); }
  // ---- เสียงเหตุการณ์และโมทีฟ ผ่านห้องสะท้อนของแต่ละอาคาร
  hush(){ const o=this.shot; if(!o) return; this.shot=null; const n=this.ctx.currentTime; o.all.gain.setTargetAtTime(0,n,.02); setTimeout(()=>o.all.disconnect(),250); }
  room(s,g=1){ s=s||DRY; this.init(); this.unlock(); this.ctx.resume(); this.hush(); const c=this.ctx,i=c.createGain(),v=c.createConvolver(),w=c.createGain(),all=c.createGain(); v.buffer=this.ir(s); w.gain.value=s.room.wet*2.4; i.gain.value=g; i.connect(all); i.connect(v); v.connect(w); w.connect(all); all.connect(this.fx); const o=this.shot={all}; setTimeout(()=>{ if(this.shot===o) this.hush(); },12000); o.t=c.currentTime; return i; }
  tone(o,t,f,d,g,type='sine',f2){ const c=this.ctx,a=c.createOscillator(),e=c.createGain(); a.type=type; a.frequency.setValueAtTime(f,t); if(f2) a.frequency.exponentialRampToValueAtTime(f2,t+d); e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(g,t+.006); e.gain.exponentialRampToValueAtTime(.0004,t+d); a.connect(e); e.connect(o); a.start(t); a.stop(t+d+.05); }
  noise(o,t,d,g,f,q=1,f2){ const c=this.ctx,b=c.createBuffer(1,Math.ceil(d*c.sampleRate),c.sampleRate),x=b.getChannelData(0); for(let i=0;i<x.length;i++) x[i]=Math.random()*2-1; const s=c.createBufferSource(),l=c.createBiquadFilter(),e=c.createGain(); s.buffer=b; l.type='bandpass'; l.frequency.setValueAtTime(f,t); if(f2) l.frequency.exponentialRampToValueAtTime(f2,t+d); l.Q.value=q; e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(g,t+Math.min(.05,d*.2)); e.gain.exponentialRampToValueAtTime(.0004,t+d); s.connect(l); l.connect(e); e.connect(o); s.start(t); }
  // คำบรรยาย: ไฟล์ audio/ID-voice.mp3 ออกทางเดียวกับเพลง จึงดังแม้เปิดโหมดเงียบ และไม่ต้องพึ่งเสียงอ่านของเครื่อง
  narrate(s,still,begin){ return this.clip(`audio/${s.id}-voice.mp3`,still,begin); }
  // ไฟล์สั้นเล่นรอบเดียว: คำบรรยาย และคลิปลองฟัง 15 วินาทีบนหน้าแรก
  async clip(url,still,begin,gain=.8){ this.arm(); this.hush(); const c=this.ctx, s=(this.files??={})[url]??={}; if(!s.vo) s.vo=fetch(url).then(r=>{ if(!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(x=>new Promise((a,b)=>c.decodeAudioData(x,a,b))).catch(e=>{ s.vo=null; throw e; });
    const buf=await s.vo; if(!still()) return; if(c.state!=='running') await Promise.race([c.resume(),new Promise(r=>setTimeout(r,800))]); if(!still()) return; const all=c.createGain(), b=c.createBufferSource(); all.gain.value=gain*this.user; b.buffer=buf; b.connect(all); all.connect(this.fx); await new Promise(r=>{ b.onended=r; b.start(); begin(buf.duration); this.shot={all:{gain:all.gain,disconnect(){ try{ b.stop(); }catch{} all.disconnect(); }}}; }); }
  motif(s,i){ const o=this.room(s,.5),t=this.ctx.currentTime+.05,n=[[220,0],[293.66,.42],[329.63,.84],[440,1.4]]; (i===undefined?n:[[n[i][0],0]]).forEach(([f,b])=>{ for(const [h,g] of [[1,.5],[2,.12],[3.93,.1],[9.2,.03]]) this.tone(o,t+b,f*h,h>3?.18:.75,g); }); }
  // เพลงประจำเหตุการณ์ (event ใน data.js): เสียงเหตุการณ์จบก่อน เพลงจึงเริ่ม แล้วเพลงหลักเล่นต่อ
  loadEvent(s){ if(!s.event||s.evReady) return; this.init(); s.evReady=fetch(s.event).then(r=>{ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(b=>new Promise((a,e)=>this.ctx.decodeAudioData(b,a,e))).then(b=>s.evBuf=b).catch(()=>{ s.evReady=null; }); }
  // ดนตรีขึ้นพร้อมกด คำร้องขึ้นที่ s.sing แล้วเสียงเครื่องยนต์หลบให้
  song(s){ const c=this.ctx,p=this.shot.all,g=c.createGain(),b=c.createBufferSource(); b.buffer=s.evBuf; g.gain.value=.68; b.connect(g); g.connect(this.fx); const u=c.currentTime+(s.sing||0); b.start(); p.gain.setValueAtTime(.42,c.currentTime); p.gain.setValueAtTime(.42,u-.25); p.gain.linearRampToValueAtTime(.28,u+.5); this.shot={all:{gain:{setTargetAtTime(...a){ p.gain.setTargetAtTime(...a); g.gain.setTargetAtTime(...a); }},disconnect(){ try{ b.stop(); }catch{} g.disconnect(); p.disconnect(); }}}; }
  cut(){ clearTimeout(this.ht); this.hush(); this.release(); }
  sfx(s){ clearTimeout(this.ht); this.hold(); const n=s.evBuf?s.evBuf.duration:s.radar?s.radar.turn*s.radar.turns+3.5:s.scan?s.scan.len+3:s.wat?watScore().end:{rain:4.2,plane:5.6,stone:4.2,gong:5.2,bell:6.4,light:4.4}[s.sfx]||3.6; this.ht=setTimeout(()=>this.cut(),n*1000); this.sound(s); if(s.evBuf) this.song(s); return s.evBuf||s.radar||s.scan||s.wat?n:0; }
  // โรงสีแดงอ่านตัวเองเป็นเพลง: เสียงเครื่องจักรทุ้มคลอ + โน้ตจากจุดบนอาคาร (radarScore)
  radar(s){ const o=this.room(s,.8),c=this.ctx,t0=c.currentTime+.03,r=s.radar,end=r.turn*r.turns,src=[],p=this.shot.all;
    const env=(g,t,v,a,d)=>{ g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(.0003,t+a+d); }, osc=(to,type,f,t,v,a,d)=>{ const q=c.createOscillator(),g=c.createGain(); q.type=type; q.frequency.value=f; env(g,t,v,a,d); q.connect(g); g.connect(to); q.start(t); q.stop(t+a+d+.05); src.push(q); };
    const nb=c.createBuffer(1,c.sampleRate*3,c.sampleRate),x=nb.getChannelData(0); for(let i=0;i<x.length;i++) x[i]=Math.random()*2-1; // เครื่องจักรไอน้ำ: เสียงทุ้มเต้นช้า ๆ
    const n=c.createBufferSource(),lp=c.createBiquadFilter(),g=c.createGain(),lfo=c.createOscillator(),dep=c.createGain(),am=c.createGain(); n.buffer=nb; n.loop=true; lp.type='lowpass'; lp.frequency.value=170; lp.Q.value=.8; am.gain.value=.7; dep.gain.value=.3; lfo.frequency.value=1.25; lfo.connect(dep); dep.connect(am.gain);
    g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(.78,t0+2.5); g.gain.setValueAtTime(.78,t0+end-1); g.gain.linearRampToValueAtTime(0,t0+end+3); n.connect(lp); lp.connect(am); am.connect(g); g.connect(o); n.start(t0); lfo.start(t0); n.stop(t0+end+3.2); lfo.stop(t0+end+3.2); src.push(n,lfo);
    this.noise(o,t0,1.8,.5,3000,.6,900); // เตาติดไฟ
    for(let k=0;k<r.turns;k++) for(const q of radarScore(r)){ const t=t0+k*r.turn+q.at, to=c.createStereoPanner?c.createStereoPanner():c.createGain(); if(to.pan) to.pan.value=Math.max(-.8,Math.min(.8,q.x/2.8)); to.connect(o); const v=(.2+.08*k)*(q.f>500?.75:1);
      if(q.pipe){ osc(to,'triangle',q.f/2,t,v*1.1,.09,3.4); osc(to,'sine',q.f,t,v*.7,.12,3); osc(to,'sine',q.f*1.5,t,v*.16,.2,2.4); } else { osc(to,'sine',q.f,t,v*1.25,.005,1.9); osc(to,'sine',q.f*2,t,v*.3,.004,.8); osc(to,'triangle',q.f*3.93,t,v*.16,.002,.16); }
      if(k) osc(to,'sine',q.f*2,t+.5,v*.3,.01,1.3); }
    for(const f of [73.42,110,146.83,220,369.99]) osc(o,'triangle',f,t0+end-.1,.16,.5,2.9); // คอร์ดปิดเมื่อครบรอบ
    this.shot={all:{gain:p.gain,disconnect(){ src.forEach(q=>{ try{ q.stop(); }catch{} }); p.disconnect(); }}}; }
  // วัดกลางอ่านตัวเองเป็นเพลง: แนวหลังคาเป็นขลุ่ยเสียงเดียวที่ไถลตามเส้นจริง ส่วนอื่นเป็นเครื่องไทยที่ดังเมื่อเส้นอ่านแตะ (watScore)
  wat(s){ const o=this.room(s,.72),c=this.ctx,t0=c.currentTime+.03,W=watScore(),src=[],p=this.shot.all,pan=x=>{ const q=c.createStereoPanner?c.createStereoPanner():c.createGain(); if(q.pan) q.pan.value=Math.max(-.7,Math.min(.7,x)); q.connect(o); return q; }, px=e=>e.side?-e.z/3.2:e.x/2.4;
    const osc=(to,type,f,t,v,a,d,f2)=>{ const q=c.createOscillator(),g=c.createGain(); q.type=type; q.frequency.setValueAtTime(f,t); if(f2) q.frequency.exponentialRampToValueAtTime(f2,t+d*.5); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(.0003,t+a+d); q.connect(g); g.connect(to); q.start(t); q.stop(t+a+d+.05); src.push(q); };
    // เครื่องเป่าและสี: เสียงต่อเนื่องเส้นเดียว เลื่อนไปหาโน้ตถัดไปเหมือนเลื่อนไปตามแนวหลังคา
    const line=(k,type,h2,vol,vib,lp)=>{ const N=W.ev.filter(e=>e.k===k); if(!N.length) return; const a=c.createOscillator(),b=c.createOscillator(),g2=c.createGain(),e=c.createGain(),f=c.createBiquadFilter(),l=c.createOscillator(),lg=c.createGain(),to=pan(k==='flute'?0:k==='flute1'?-.4:.4); a.type=type; b.type='sine'; g2.gain.value=h2; f.type='lowpass'; f.frequency.value=lp; l.frequency.value=5.1; lg.gain.value=vib; l.connect(lg); lg.connect(a.detune); lg.connect(b.detune); a.connect(e); b.connect(g2); g2.connect(e); e.connect(f); f.connect(to); e.gain.value=0; a.frequency.value=N[0].f; b.frequency.value=N[0].f*2;
      N.forEach((n,i)=>{ const t=t0+n.at, z=N[i+1], tie=z&&z.at-n.at<=n.dur+.02; a.frequency.setTargetAtTime(n.f,t,.035); b.frequency.setTargetAtTime(n.f*2,t,.035); e.gain.setTargetAtTime(vol,t,.045); e.gain.setTargetAtTime(vol*.72,t+n.dur*.5,.12); if(!tie) e.gain.setTargetAtTime(0,t+n.dur*.92,.14); if(k==='flute') this.noise(to,t,.09,vol*.3,n.f*3,2); }); const end=t0+N[N.length-1].at+2.5; for(const q of [a,b,l]){ q.start(t0); q.stop(end); src.push(q); } };
    line('flute','triangle',.16,.2,9,3200); line('flute1','sawtooth',.05,.055,14,1500); line('flute2','triangle',.4,.05,0,4200);
    for(const e of W.ev){ const t=t0+e.at; if(e.k.startsWith('flute')) continue; const to=pan(px(e));
      if(e.k==='ranad'){ osc(to,'sine',e.f,t,.17,.002,.5); osc(to,'sine',e.f*3.98,t,.05,.001,.09); this.noise(to,t,.008,.12,2600,2); }
      else if(e.k==='ching') for(const [f,v,d] of [[3120,.06,1.5],[4710,.045,1.1],[6890,.025,.6]]) osc(to,'sine',f,t,v,.001,d);
      else if(e.k==='taphon'){ osc(to,'sine',e.f*1.7,t,.62,.003,.42,e.f*.92); this.noise(to,t,.03,.3,900,.9); osc(to,'triangle',e.f*3.1,t,.07,.002,.12); }
      else if(e.k==='gong'){ osc(to,'sine',e.f,t,.26,.004,2.4); osc(to,'sine',e.f*2.02,t,.09,.003,1.4); osc(to,'triangle',e.f*2.98,t,.03,.002,.6); }
      else if(e.k==='krap'){ this.noise(to,t,.018,.16,2300,3); this.noise(to,t+.02,.012,.08,3100,3); }
      else for(const [r,v,d] of [[1,.32,5.5],[2,.2,4.4],[2.4,.13,3.4],[3,.1,2.6],[4,.09,2],[5.34,.05,1.2],[8,.03,.7]]) osc(to,'sine',e.f*r,t,v*(e.f>200?.45:1),.004,d*(e.f>200?.6:1)); }
    for(const f of [73.42,146.83]) osc(o,'sine',f,t0+W.bell+.02,.16,.4,5);
    this.shot={all:{gain:p.gain,disconnect(){ src.forEach(q=>{ try{ q.stop(); }catch{} }); p.disconnect(); }}}; }
  // ฝนที่ห้องสมุด: ปูเสียงฝนเบา ๆ ไว้ แล้วรอ drop() จากภาพ หยดน้ำแตะเส้นเมื่อไรจึงดังเมื่อนั้น
  rainbed(s){ const o=this.room(s,.8),c=this.ctx,t=c.currentTime+.03,n=s.scan.len,p=this.shot.all,G=v=>{ const g=c.createGain(); g.gain.value=v; return g; };
    const b=c.createBuffer(2,c.sampleRate*4,c.sampleRate); for(let h=0;h<2;h++){ const x=b.getChannelData(h); let y=0; for(let i=0;i<x.length;i++){ const w=Math.random()*2-1; y+=.12*(w-y); x[i]=y*1.6+w*.16; } }
    const r=c.createBufferSource(),hp=c.createBiquadFilter(),e=G(0); r.buffer=b; r.loop=true; hp.type='highpass'; hp.frequency.value=420; e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(.085,t+4); e.gain.setValueAtTime(.085,t+n-4); e.gain.linearRampToValueAtTime(0,t+n+2.5); r.connect(hp); hp.connect(e); e.connect(p); r.start(t); r.stop(t+n+2.6);
    const i=G(1),d=c.createDelay(1),fb=G(.38),lp=c.createBiquadFilter(),w=G(.34); d.delayTime.value=.37; lp.type='lowpass'; lp.frequency.value=1900; i.connect(o); i.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(w); w.connect(o); // เสียงแก้วสะท้อนซ้อนตัวเองจาง ๆ
    const me=this.shot={all:{gain:p.gain,disconnect(){ try{ r.stop(); }catch{} fb.disconnect(); p.disconnect(); }}}; this.glass={me,i}; }
  // หนึ่งหยด = แก้วหนึ่งใบ: ไซน์คู่แปดล่างให้ความอุ่น ไซน์หลักให้ทำนอง ฮาร์มอนิกบนจาง ๆ ให้ความใส
  drop(f,v,x){ const g=this.glass,c=this.ctx; if(!g||this.shot!==g.me) return; const t=c.currentTime+.005,to=c.createStereoPanner?c.createStereoPanner():c.createGain(); if(to.pan) to.pan.value=Math.max(-.75,Math.min(.75,x)); to.connect(g.i);
    for(const [h,a,at,d] of [[.5,.2,.03,2.3],[1,.24,.018,1.9],[2,.02,.01,1],[4,.022,.003,.35]]){ const q=c.createOscillator(),e=c.createGain(); q.frequency.value=f*h*(1+(Math.random()-.5)*.0016); e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(a*v,t+at); e.gain.exponentialRampToValueAtTime(.0003,t+at+d); q.connect(e); e.connect(to); q.start(t); q.stop(t+at+d+.03); if(h===.5) q.onended=()=>to.disconnect(); } }
  sound(s){ if(s.wat) return this.wat(s); if(s.radar) return this.radar(s); if(s.scan) return this.rainbed(s); const o=this.room(s,.8),t=this.ctx.currentTime+.03,T=(...a)=>this.tone(o,...a),N=(...a)=>this.noise(o,...a),R=Math.random; ({
    gate(){ N(t,1.5,.5,300,4,520); T(t,92,1.4,.16,'sawtooth',128); T(t+1.45,62,.5,.7); N(t+1.45,.2,.6,240); },
    plane(){ for(const f of [82,85,88]) T(t,f,5,.13,'sawtooth',f*.86); N(t,5,.3,260,.8,170); },
    steam(){ N(t,2.2,.7,3200,.6,900); T(t+.3,196,1.8,.12,'triangle'); T(t+.3,293.66,1.8,.1,'triangle'); },
    roar(){ T(t,130,2.2,.3,'sawtooth',55); N(t,2.4,.8,520,1.2,170); T(t,65,2.4,.5); },
    stone(){ const u=t+.42; T(u,300,.45,.7,'sine',720); N(u,.18,.5,900,1); for(let i=0;i<9;i++) T(u+.12+R()*.9,700+R()*900,.1,.1,'sine',1500+R()*900); },
    light(){ [293.66,440,587.33,739.99,880].forEach((f,i)=>T(t+i*.22,f,3,.13,'triangle')); },
    gong(){ [98,146,203,287,391,540].forEach((f,i)=>T(t,f,4.5/(1+i*.3),.34/(1+i*.4),'sine',f*.97)); N(t,1.6,.3,2600,.7,700); },
    projector(){ for(let i=0;i<44;i++) N(t+i/16,.03,i%2?.5:.3,1700,3); },
    cup(){ [0,.18,.62,.8].forEach((d,i)=>{ T(t+d,2350+i*260,.5,.16); T(t+d,6100+i*300,.2,.05); }); N(t+1,1.5,.16,2400,.6,1200); },
    bell(){ [146.8,293.7,352,440,587,784,1174].forEach((f,i)=>T(t,f,6.5/(1+i*.35),.4/(1+i*.45))); }
  })[s.sfx](); }
}
