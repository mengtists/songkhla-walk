// เครื่องเสียง: เล่น "ทีละจุดเท่านั้น" จุดเก่าต้องจางจนเงียบและถูกหยุดจริงก่อนจุดใหม่จะเริ่ม
// ไฟล์ audio/ID-music.mp3 (ดนตรีแห้ง) และ audio/ID-city.mp3 (เสียงเมือง) เปลี่ยนเป็นงานบันทึกจริงได้โดยใช้ชื่อเดิม
const LOOP=64, PAD=.1, FADE=.45;
class Walk {
  constructor(){ this.ctx=null; this.t={}; this.voice=null; this.cur=null; this.playing=false; this.pos=0; this.t0=0; this.lv={music:.9,city:.4,echo:.55}; this.duck=1; this.vol=1; this.onerror=()=>{}; this.onremote=()=>{};
    try{ this.bc=new BroadcastChannel('songkhla-walk'); this.bc.onmessage=()=>{ if(this.playing){ this.pause(); this.onremote(); } }; }catch{} } // เปิดหลายแท็บก็ดังแท็บเดียว
  init(){ if(this.ctx) return; const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)(); this.master=c.createGain(); this.master.gain.value=0; this.fxd=c.createGain();
    this.an=c.createAnalyser(); this.an.fftSize=1024; this.an.smoothingTimeConstant=.2; this.bus=c.createGain(); this.bus.gain.value=.8;
    const k=c.createDynamicsCompressor(); k.threshold.value=-10; k.ratio.value=4; this.bus.connect(this.fxd); this.fxd.connect(this.master); this.master.connect(this.an); this.an.connect(k); k.connect(c.destination); this.fx=c.createGain(); this.fx.connect(this.an); this.buf=new Float32Array(1024); }
  ir(s){ if(s.ir) return s.ir; // ห้องสะท้อนจำลอง: ลูกสะท้อนแรก (taps) + หางที่ค่อยจาง + ความทุ้มเพิ่มตามเวลา
    const c=this.ctx,r=s.room,n=Math.ceil((r.pre+r.rt*.8+.05)*c.sampleRate),b=c.createBuffer(2,n,c.sampleRate);
    for(let ch=0;ch<2;ch++){ const d=b.getChannelData(ch); let y=0,e=1,a=.5; const p=Math.floor(r.pre*c.sampleRate), q=Math.exp(-6.9/r.rt/c.sampleRate);
      for(let i=p;i<n;i++){ if(!((i-p)&63)) a=1-Math.exp(-6.283*r.lp*(.35+.65*e)/c.sampleRate); y+=a*((Math.random()*2-1)-y); d[i]=y*e*.5; e*=q; }
      for(const [t,g] of r.taps){ const i=Math.floor(t*(1+ch*.03)*c.sampleRate); for(let j=0;j<60&&i+j<n;j++) d[i+j]+=g*.5*(ch?.8:1)*Math.exp(-j/9)*2.2*(j%2?-.4:1); } }
    return s.ir=b; }
  node(s){ let t=this.t[s.id]; if(t) return t; this.init(); const c=this.ctx,G=()=>c.createGain(); t=this.t[s.id]={s,mu:G(),ci:G(),wet:G(),out:G(),conv:c.createConvolver()};
    t.conv.buffer=this.ir(s); t.mu.connect(t.out); t.ci.connect(t.out); t.mu.connect(t.conv); t.conv.connect(t.wet); t.wet.connect(t.out); t.out.connect(this.bus); this.mixOne(t);
    const get=async f=>{ const r=await fetch(`audio/${s.id}-${f}.mp3`); if(!r.ok) throw Error(r.status); const x=await r.arrayBuffer(); return new Promise((a,b)=>c.decodeAudioData(x,a,b)); };
    t.ready=Promise.all([get('music'),get('city')]).then(b=>{ t.b=b; if(this.playing&&this.cur===s&&!this.voice) this.start(t); }).catch(e=>{ if(this.t[s.id]===t) delete this.t[s.id]; this.onerror(e); }); return t; }
  mixOne(t){ const n=this.ctx.currentTime,q=(p,v)=>p.setTargetAtTime(v,n,.08); q(t.mu.gain,this.lv.music); q(t.ci.gain,this.lv.city); q(t.wet.gain,this.lv.echo*t.s.room.wet*2.1); }
  mix(k,v){ this.lv[k]=v; if(this.ctx) Object.values(this.t).forEach(t=>this.mixOne(t)); }
  start(t){ if(!t.b||this.voice) return; const c=this.ctx, at=Math.max(c.currentTime+.02,this.free||0), o=((this.pos+at-this.t0)%LOOP+LOOP)%LOOP, gs=[]; const src=[[t.b[0],t.mu],[t.b[1],t.ci]].map(([b,d])=>{ const s=c.createBufferSource(), g=c.createGain(); g.gain.setValueAtTime(0,at); g.gain.linearRampToValueAtTime(1,at+FADE); s.buffer=b; s.loop=true; s.loopStart=PAD; s.loopEnd=PAD+LOOP; s.connect(g); g.connect(d); s.start(at,PAD+o); gs.push(g); return s; }); this.voice={t,src,gs}; }
  stop(f=FADE){ const v=this.voice; if(!v) return; this.voice=null; const n=this.ctx.currentTime; v.gs.forEach(g=>{ const x=g.gain.value; g.gain.cancelScheduledValues(0); g.gain.setValueAtTime(x,n); g.gain.linearRampToValueAtTime(0,n+f); }); v.src.forEach(s=>s.stop(n+f+.02)); this.free=n+f; } // เสียงถัดไปเริ่มได้หลังเวลานี้
  focus(s){ if(this.cur===s) return; this.cur=s; if(!this.ctx){ this.pos=0; return; } this.stop(this.vol<.12?.03:FADE); this.pos=0; this.t0=Math.max(this.ctx.currentTime,this.free||0); if(!s) return; const t=this.node(s); if(this.playing) this.start(t);
    for(const [k,o] of Object.entries(this.t)) if(o!==t&&Object.keys(this.t).length>3){ setTimeout(()=>o.out.disconnect(),6000); delete this.t[k]; } }
  setVol(v){ this.vol=v; if(this.ctx) this.bus.gain.setTargetAtTime(.8*v,this.ctx.currentTime,.08); }
  time(){ return this.ctx&&this.playing?Math.max(0,this.pos+this.ctx.currentTime-this.t0)%LOOP:this.pos; }
  async play(){ this.init(); this.ctx.resume(); if(this.playing) return; this.playing=true; this.bc?.postMessage(1); this.t0=this.ctx.currentTime; this.master.gain.cancelScheduledValues(0); this.master.gain.setTargetAtTime(this.duck,this.t0,.1); if(this.cur) this.start(this.node(this.cur)); }
  pause(){ if(!this.playing) return; this.pos=this.time(); this.playing=false; this.stop(.12); }
  seek(p){ this.pos=p; if(!this.ctx) return; this.t0=this.ctx.currentTime; if(this.playing&&this.cur){ this.stop(.05); this.t0=this.free; this.start(this.node(this.cur)); } }
  setDuck(v){ this.duck=v; if(this.ctx&&this.playing) this.master.gain.setTargetAtTime(v,this.ctx.currentTime,.2); }
  level(){ if(!this.ctx) return 0; this.an.getFloatTimeDomainData(this.buf); let s=0; for(const v of this.buf) s+=v*v; return Math.sqrt(s/this.buf.length); }
  // ---- เสียงเหตุการณ์และโมทีฟ ผ่านห้องสะท้อนของแต่ละอาคาร กดซ้ำเสียงเก่าจะหยุดก่อน และเพลงหลักหลบให้
  hush(){ const o=this.shot; if(!o) return; this.shot=null; const n=this.ctx.currentTime; o.all.gain.setTargetAtTime(0,n,.04); setTimeout(()=>o.all.disconnect(),400); }
  room(s,g=1){ this.init(); this.ctx.resume(); this.hush(); const c=this.ctx,i=c.createGain(),v=c.createConvolver(),w=c.createGain(),all=c.createGain(); v.buffer=this.ir(s); w.gain.value=s.room.wet*2.4; i.gain.value=g; i.connect(all); i.connect(v); v.connect(w); w.connect(all); all.connect(this.fx); const o=this.shot={all}; setTimeout(()=>{ if(this.shot===o) this.hush(); },12000);
    const n=c.currentTime; this.fxd.gain.cancelScheduledValues(0); this.fxd.gain.setTargetAtTime(.28,n,.08); this.fxd.gain.setTargetAtTime(1,n+2.8,.7); return i; }
  tone(o,t,f,d,g,type='sine',f2){ const c=this.ctx,a=c.createOscillator(),e=c.createGain(); a.type=type; a.frequency.setValueAtTime(f,t); if(f2) a.frequency.exponentialRampToValueAtTime(f2,t+d); e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(g,t+.006); e.gain.exponentialRampToValueAtTime(.0004,t+d); a.connect(e); e.connect(o); a.start(t); a.stop(t+d+.05); }
  noise(o,t,d,g,f,q=1,f2){ const c=this.ctx,b=c.createBuffer(1,Math.ceil(d*c.sampleRate),c.sampleRate),x=b.getChannelData(0); for(let i=0;i<x.length;i++) x[i]=Math.random()*2-1; const s=c.createBufferSource(),l=c.createBiquadFilter(),e=c.createGain(); s.buffer=b; l.type='bandpass'; l.frequency.setValueAtTime(f,t); if(f2) l.frequency.exponentialRampToValueAtTime(f2,t+d); l.Q.value=q; e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(g,t+Math.min(.05,d*.2)); e.gain.exponentialRampToValueAtTime(.0004,t+d); s.connect(l); l.connect(e); e.connect(o); s.start(t); }
  motif(s){ const o=this.room(s,.5),t=this.ctx.currentTime+.05; [[220,0],[293.66,.42],[329.63,.84],[440,1.4]].forEach(([f,b])=>{ for(const [h,g] of [[1,.5],[2,.12],[3.93,.1],[9.2,.03]]) this.tone(o,t+b,f*h,h>3?.18:.75,g); }); }
  sfx(s){ const o=this.room(s,.8),t=this.ctx.currentTime+.03,T=(...a)=>this.tone(o,...a),N=(...a)=>this.noise(o,...a),R=Math.random; ({
    gate(){ N(t,1.5,.5,300,4,520); T(t,92,1.4,.16,'sawtooth',128); T(t+1.45,62,.5,.7); N(t+1.45,.2,.6,240); },
    rain(){ for(let i=0;i<110;i++) T(t+R()*3.4,800+R()*2200,.05,.03+R()*.12); N(t,3.6,.35,4200,.5); },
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
