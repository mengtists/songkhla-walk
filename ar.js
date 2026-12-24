// AR สามแบบในหน้าจอเดียว
//  view = ฉากจำลอง   cam = กล้อง + วางเอง   scan = เล็งหาป้าย -> lock = ยึดโมเดลกับป้าย QR ในสถานที่จริง
// ป้าย QR ทำสองหน้าที่: เป็นลิงก์เปิดเว็บ (#ar-06) และเป็นหมุดบอกตำแหน่ง มุมเอียง และระยะ
const arHash=s=>'#ar-'+s.id.toLowerCase(), arFrom=t=>{ const k=/#ar-(\w+)$/.exec(t||''); return k&&STOPS.find(s=>s.id===k[1].toUpperCase()); };
const siteURL=()=>window.SITE||(window.top===window&&location.protocol.startsWith('http')?location.href.split('#')[0]:window.PREVIEW);
function qrSVG(text){ const q=qrcode(0,'Q'); q.addData(text); q.make(); const n=q.getModuleCount(); let d=''; for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(q.isDark(y,x)) d+=`M${x} ${y}h1v1h-1z`; return `<svg viewBox="-4 -4 ${n+8} ${n+8}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect x="-4" y="-4" width="${n+8}" height="${n+8}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; }

// ตำแหน่งกล้องจากมุมทั้งสี่ของ QR (homography ของระนาบ) หน่วย = ความกว้าง QR หนึ่งช่วง
function poseFromQR(p,w,h,f){ const M=[[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]], A=[], B=[];
  p.forEach(([x,y],i)=>{ const u=(x-w/2)/f, v=(h/2-y)/f,[X,Y]=M[i]; A.push([X,Y,1,0,0,0,-u*X,-u*Y],[0,0,0,X,Y,1,-v*X,-v*Y]); B.push(u,v); });
  for(let i=0;i<8;i++){ let k=i; for(let r=i+1;r<8;r++) if(Math.abs(A[r][i])>Math.abs(A[k][i])) k=r; if(Math.abs(A[k][i])<1e-9) return null; [A[i],A[k]]=[A[k],A[i]]; [B[i],B[k]]=[B[k],B[i]]; for(let r=0;r<8;r++) if(r!==i){ const m=A[r][i]/A[i][i]; for(let c=i;c<8;c++) A[r][c]-=m*A[i][c]; B[r]-=m*B[i]; } }
  const H=B.map((b,i)=>b/A[i][i]), V=(a,b,c)=>new THREE.Vector3(a,b,-c), r1=V(H[0],H[3],H[6]), r2=V(H[1],H[4],H[7]), t=V(H[2],H[5],1), s=2/(r1.length()+r2.length()); t.multiplyScalar(s); r1.normalize(); r2.normalize();
  const m=r1.clone().add(r2).normalize(), n=r1.clone().sub(r2).normalize(); r1.copy(m).add(n).normalize(); r2.copy(m).sub(n).normalize(); // เฉลี่ยความคลาดของสองแกนให้ตั้งฉาก
  return {t,q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r1,r2,r1.clone().cross(r2)))}; }

function makeAR({A,calm,onStop,onUI,onClose}){
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)], D=$('#ar'), stage=$('#stage'), vid=$('#cam'), hint=t=>$('#arhint').textContent=t;
const ar={on:false,mode:'view',zoom:1,yaw:-.3,pitch:.26,flat:false}; let qd=null, base=null, det=null, busy=false, lastScan=0;
const FOCAL=.80; // ระยะโฟกัสโดยประมาณของกล้องหลังมือถือ เทียบกับด้านยาวของภาพ
const mode=m=>{ ar.mode=m; $('#arname').textContent=m==='scan'||m==='ask'?'สแกนป้าย QR':ar.s?.name||''; D.dataset.mode=m; $('#arcam').textContent=vid.srcObject?'ปิดกล้อง':'เปิดกล้อง'; $('#arflat').hidden=m!=='lock'; $('#arown').hidden=m!=='scan'; $('#aract').hidden=m==='scan'||m==='ask'; $('#arstart').hidden=$('#arno').hidden=m!=='ask'; if(m!=='ask') $('#arerr').textContent=''; $('#arscan').hidden=m==='scan'||m==='lock'||m==='ask'; $('#arcam').hidden=m==='ask'||!navigator.mediaDevices?.getUserMedia; };
const cache=new Map(); // เตรียมโมเดลล่วงหน้าตอนเครื่องว่าง จอจึงไม่ค้างเมื่อกดเปิด
function model(s){ let m=cache.get(s.id); if(!m){ m=SCENES[s.id](); m.ao=sceneAO(s.id,m); cache.set(s.id,m); for(const [k,o] of cache) if(cache.size>3&&o!==m&&o!==ar.m){ cache.delete(k); o.group.traverse(x=>{ x.geometry?.dispose(); x.material?.dispose?.(); }); } } return m; }
function load(s){ A.loadEvent(s); if(ar.m) ar.pivot.remove(ar.m.group); ar.s=s; ar.m=model(s); ar.pivot.add(ar.m.group); if(s.scan) ar.m.onhit=(i,v,x)=>{ A.drop(s.scan.notes[i][1],v,x); $('#arnotes').children[i]?.animate([{background:'#fff',color:'#0c0c0c'},{background:'#0c0c0c',color:'#fff'}],{duration:900,easing:'ease-out'}); }; ar.goal=ar.back=null; $('#arnotes').innerHTML=(s.scan?.notes||[]).map(q=>`<i>${q[0]}</i>`).join(''); Object.assign(ar,{ev:0,o:0,want:0,age:99,hold:0,end:0}); SCENE_U.dim.value=1; SCENE_U.swp.value.w=0; $('#arname').textContent=s.name; label();
  $('#spots').innerHTML=ar.m.spots.map((p,i)=>`<button data-i="${i}" aria-label="${p[3]}"><span>${p[3]}</span></button>`).join(''); }
function renderer(){ if(!ar.r){ ar.r=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'}); const c=ar.r.domElement; c.addEventListener('webglcontextlost',e=>{ e.preventDefault(); ar.lost=true; }); c.addEventListener('webglcontextrestored',()=>{ ar.lost=false; ar.r.userEnv=null; if(ar.sun) relight(); }); } return ar.r; } // หน้านำทางใช้ตัวเดียวกัน ลายผิวจึงโหลดครั้งเดียว
function open(s,how='view'){ if(ar.on) return; renderer();
  ar.on=true; D.showModal(); document.body.style.overflow='hidden'; ar.r.setClearColor(0,0); stage.append(ar.r.domElement);
  ar.scene=new THREE.Scene(); ar.cam=new THREE.PerspectiveCamera(42,1,.05,300); ar.anchor=new THREE.Group(); ar.pivot=new THREE.Group(); ar.anchor.add(ar.pivot); ar.scene.add(ar.anchor);
  ar.rig=new THREE.Group(); ar.anchor.add(ar.rig); relight(); ar.shadow=new THREE.Mesh(new THREE.PlaneGeometry(26,26),new THREE.ShadowMaterial({opacity:.3})); ar.shadow.rotation.x=-Math.PI/2; ar.shadow.receiveShadow=true; ar.pivot.add(ar.shadow);
  ar.m=null; load(s); Object.assign(ar,{sk:0,ms:20,fr:0,n:0,q:ar.q||0,yaw:-.3,pitch:.26,zoom:1,max:.12,slow:.5,pu:0,beat:0,pulse:0,acc:0,t0:performance.now(),last:performance.now(),w:0,flat:false}); SCENE_U.hist.value.fill(0);
  if(how==='ask'){ mode('ask'); hint(''); } else { mode('view'); hint('ลากเพื่อหมุน ใช้สองนิ้วหรือล้อเมาส์เพื่อย่อขยาย'); A.play().then(onUI); if(how==='scan') startCam(true); }
  cancelAnimationFrame(ar.raf); ar.raf=requestAnimationFrame(tick); }
function relight(){ ar.rig.clear(); ar.sun=sceneLight(ar.scene,ar.r,{size:Math.min(innerWidth,innerHeight)<700?1024:2048}); ar.rig.add(ar.sun,ar.sun.target); }
function close(){ if(!ar.on) return; ar.on=false; if(ar.end){ A.cut(); ar.end=0; } SCENE_U.dim.value=1; SCENE_U.swp.value.w=0; D.classList.remove('sing'); stopCam(); document.body.style.overflow=''; ar.r.domElement.remove(); ar.pivot.remove(ar.m.group); ar.shadow.geometry.dispose(); ar.shadow.material.dispose(); ar.sun.shadow.map?.dispose(); ar.m=null; cancelAnimationFrame(ar.raf); if(D.open) D.close(); onClose?.(); }
function stopCam(){ vid.srcObject?.getTracks().forEach(t=>t.stop()); vid.srcObject=null; qd=base=null; removeEventListener('deviceorientation',orient); SCENE_U.cut.value=0; SCENE_U.amb.value=1; ar.anchor?.position.set(0,0,0); ar.anchor?.quaternion.identity(); }
async function startCam(scan){ const wants=ar.s.id;
  try{ await (window.DeviceOrientationEvent?.requestPermission?.()||window.DeviceMotionEvent?.requestPermission?.()); }catch{}
  if(window.claude?.use){ try{ sessionStorage.setItem('ar',JSON.stringify([wants,scan])); const p=await claude.use('permissions'); await p?.request(['camera','motion']); }catch{} try{ sessionStorage.removeItem('ar'); }catch{} if(!ar.on) return; }
  try{ const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}}); if(!ar.on){ st.getTracks().forEach(t=>t.stop()); return; } vid.srcObject=st; await vid.play(); addEventListener('deviceorientation',orient); base=null; if(!scan) ar.zoom=1; mode(scan?'scan':'cam'); ar.since=performance.now(); hint(scan?'เล็งป้าย QR ให้อยู่ในกรอบ ห่างราวหนึ่งช่วงแขน':'หันกล้องไปที่อาคาร แล้วลากหรือใช้สองนิ้ววางโมเดลให้พอดี'); }
  catch(e){ mode('ask'); hint(''); $('#arerr').textContent=e?.name==='NotFoundError'?'ไม่พบกล้องในอุปกรณ์นี้ ดูอาคารโดยไม่ใช้กล้องได้':'ยังไม่ได้รับอนุญาตให้ใช้กล้อง แตะไอคอนหน้าที่อยู่เว็บ › สิทธิ์ › กล้อง › อนุญาต แล้วกดเปิดกล้องอีกครั้ง ถ้าเปิดจากในแอปอื่น ให้เปิดลิงก์นี้ใน Safari หรือ Chrome'; } }
function orient(e){ if(e.alpha===null) return; const r=Math.PI/180, q=new THREE.Quaternion().setFromEuler(new THREE.Euler(e.beta*r,e.alpha*r,-e.gamma*r,'YXZ')); q.multiply(new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2)); q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-(screen.orientation?.angle??window.orientation??0)*r)); qd=q;
  if(!base){ const f=new THREE.Vector3(0,0,-1).applyQuaternion(q); base=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.atan2(-f.x,-f.z)); } }

// ---- อ่านภาพจากกล้องหาป้าย (ทำใน worker ไม่ให้ภาพกระตุก)
const cv=document.createElement('canvas'), cx=cv.getContext('2d',{willReadFrequently:true});
function worker(){ if(det) return; const main=()=>{ const s=document.createElement('script'); s.src='jsqr.js'; s.onload=()=>{ det={send(b,w,h){ setTimeout(()=>{ const r=jsQR(b,w,h,{inversionAttempts:'dontInvert'}),l=r?.location; found(l?{text:r.data,p:[l.topLeftCorner,l.topRightCorner,l.bottomRightCorner,l.bottomLeftCorner].map(c=>[c.x,c.y]),w,h}:null); }); }}; busy=false; }; document.head.append(s); };
  det={send(){ busy=false; }}; try{ const k=new Worker('qr-worker.js'); k.onmessage=e=>found(e.data); k.onerror=()=>{ k.terminate(); main(); }; det={send:(b,w,h)=>k.postMessage({b:b.buffer,w,h},[b.buffer])}; }catch{ main(); } }
function scan(now){ if(busy||now-lastScan<(ar.mode==='lock'?45:80)||vid.readyState<2) return; worker(); lastScan=now; busy=true; const k=Math.min(1,760/Math.max(vid.videoWidth,vid.videoHeight)), w=cv.width=Math.round(vid.videoWidth*k), h=cv.height=Math.round(vid.videoHeight*k); cx.drawImage(vid,0,0,w,h); const d=cx.getImageData(0,0,w,h).data; ar.qshot=qd?.clone();
  let l=0,n=0; for(let i=0;i<d.length;i+=1604){ l+=d[i]*.3+d[i+1]*.59+d[i+2]*.11; n++; } const a=Math.max(.62,Math.min(1.06,.55+l/n/255*.95)); SCENE_U.amb.value+=(a-SCENE_U.amb.value)*.1; // ปรับความสว่างโมเดลให้เข้ากับแสงจริง
  det.send(d,w,h); }
function found(r){ busy=false; if(!ar.on||!vid.srcObject||!['scan','lock'].includes(ar.mode)||!r) return; const s=arFrom(r.text); if(!s){ if(ar.mode==='scan') hint('ป้ายนี้ไม่ใช่ป้ายของเส้นทาง ลองป้ายอื่น'); return; }
  const po=poseFromQR(r.p,r.w,r.h,FOCAL*Math.max(r.w,r.h)); if(!po) return; const q=ar.qshot; if(q){ po.t.applyQuaternion(q); po.q.premultiply(q); }
  const fresh=ar.mode==='scan'||s!==ar.s||performance.now()-ar.seen>1500; if(s!==ar.s) load(s); if(ar.mode==='scan'){ ar.zoom=1; ar.yaw=0; ar.grow=0; mode('lock'); hint('ลากเพื่อหมุน ใช้สองนิ้วเพื่อขยาย'); navigator.vibrate?.(40); onStop(s); A.play().then(onUI); } else if(s.id!==ar.lastId){ onStop(s); ar.grow=0; } ar.lastId=s.id; ar.seen=performance.now();
  if(fresh||!ar.tp){ ar.tp=po.t; ar.tq=po.q; ar.anchor.position.copy(po.t); ar.anchor.quaternion.copy(po.q); } else { ar.tp=po.t; ar.tq=po.q; } }

function tick(now){ if(!ar.on) return; ar.raf=requestAnimationFrame(tick); if(ar.lost) return; // ขอเฟรมถัดไปก่อนเสมอ ข้อผิดพลาดเฟรมเดียวจึงไม่ทำให้ภาพค้าง
  const raw=now-ar.last, dt=Math.min(.05,raw/1000); ar.last=now;
  // เครื่องช้า: ลดความละเอียดและความถี่ของเงาเองทีละขั้น ภาพจึงลื่นต่อเนื่อง
  if(raw<1000){ ar.ms+=(raw-ar.ms)*.06; if(++ar.fr>40&&ar.ms>38&&ar.q<3){ ar.q++; ar.fr=0; ar.ms=20; ar.w=0; } } ar.r.shadowMap.autoUpdate=false; ar.r.shadowMap.needsUpdate=ar.n++%(ar.q<1?1:ar.q<2?2:4)===0;
  const t=(now-ar.t0)/1000*(calm?.35:1), w=D.clientWidth,h=D.clientHeight,dpr=Math.min([2,1.5,1,.75][ar.q],devicePixelRatio), M=ar.mode; if(ar.w!==w*dpr||ar.h!==h*dpr){ ar.w=w*dpr; ar.h=h*dpr; ar.r.setPixelRatio(dpr); ar.r.setSize(w,h); }
  const L=A.level(); ar.max=Math.max(.05,ar.max*.9985,L); const v=L/ar.max; ar.slow+=(v-ar.slow)*dt*2.2; ar.acc+=dt; const H=SCENE_U.hist.value; while(ar.acc>.0165){ ar.acc-=.0165; H.copyWithin(1,0,HIST_N-1); const up=v-ar.slow; if(!calm&&up>.1&&up>ar.pu&&now-ar.beat>1100&&ar.pulse<=0){ ar.beat=now; ar.pulse=PULSE; ar.pw=2; } ar.pu=up; H[0]=ar.pulse>0?Math.sin((ar.pulse--)/PULSE*Math.PI)**2*ar.pw:0; } // จังหวะเสียง = แสงนุ่มหนึ่งระลอก
  ar.ev=Math.max(0,ar.ev-dt/3.2); ar.age+=dt; if(ar.end){ ar.hold=(ar.end-now)/1000; ar.age=ar.len-ar.hold; if(ar.hold<=0){ ar.end=ar.want=0; ar.goal=ar.back; ar.back=null; label(); } } else if(ar.hold>0&&(ar.hold-=dt)<=0) ar.want=0; if(ar.end&&ar.s.wat&&M==='view'&&ar.back){ const q=watScore(), k=ar.age<q.turn?0:ar.age<q.back?1:2; if(k!==ar.wv){ ar.wv=k; ar.goal=k===2?{yaw:.5,pitch:.16,zoom:1}:watView(k); } } $('#aract').style.setProperty('--h',Math.max(0,ar.hold/(ar.len||HOLD))); if(ar.goal&&M==='view'){ const k=1-Math.exp(-dt*2.6), q=ar.goal; let d=0; for(const p in q){ d=Math.max(d,Math.abs(q[p]-ar[p])); ar[p]+=(q[p]-ar[p])*k; } if(d<.002) ar.goal=null; } ar.o+=(ar.want-ar.o)*Math.min(1,dt*1.9); const asp=w/h, C=ar.cam; C.aspect=asp; const live=!!vid.srcObject;
  if(live&&(M==='scan'||M==='lock')) scan(now);
  SCENE_U.cut.value=live&&ar.s.id!=='05'?1:0; ar.shadow.position.y=live?.002:-.158; ar.anchor.visible=M!=='scan';
  if(M==='lock'){ const vw=vid.videoWidth||16,vh=vid.videoHeight||9,s=Math.max(w/vw,h/vh); C.fov=2*Math.atan(h/s/2/(FOCAL*Math.max(vw,vh)))*180/Math.PI; C.position.set(0,0,0); if(qd) C.quaternion.copy(qd); else C.quaternion.identity();
    const e=ar.tp.distanceTo(ar.anchor.position)/Math.max(1,ar.tp.length()), k=1-Math.exp(-dt*(e>.12?22:9)); ar.anchor.position.lerp(ar.tp,k); ar.anchor.quaternion.slerp(ar.tq,k);
    ar.grow=Math.min(1,(ar.grow||0)+dt*1.3); const g=calm?1:1-(1-ar.grow)**3, z=.33*ar.zoom*Math.max(.01,g); ar.pivot.scale.setScalar(z);
    if(ar.flat){ ar.pivot.rotation.set(Math.PI/2,ar.yaw,0,'XYZ'); ar.pivot.position.set(0,0,0); } else { ar.pivot.rotation.set(0,ar.yaw,0); ar.pivot.position.set(0,-.72,.5+z*1.2); }
    const lost=now-ar.seen>900; D.classList.toggle('lost',lost); }
  else { D.classList.remove('lost'); C.fov=42; const dst=(asp<1?15.5/Math.max(.62,asp*1.25)*.72:12.6)/ar.zoom; ar.pivot.scale.setScalar(1); ar.pivot.rotation.set(0,ar.yaw,0);
    if(M==='cam'&&qd){ ar.pivot.position.set(0,-2.4,-dst); C.position.set(0,0,0); C.quaternion.copy(base).multiply(qd); } else { ar.pivot.position.set(0,0,0); C.position.set(0,1.45+Math.sin(ar.pitch)*dst,Math.cos(ar.pitch)*dst); C.lookAt(0,asp<1?1.25:1.5,0); } }
  if(M==='scan'&&now-ar.since>12000){ ar.since=1e15; hint('ยังไม่เจอป้าย ลองเข้าใกล้ขึ้น เลี่ยงแสงสะท้อน หรือวางโมเดลเอง'); }
  { const S=ar.pivot.scale.x, k=ar.sun.shadow.camera; ar.rig.position.copy(ar.pivot.position); ar.rig.scale.setScalar(S); ar.rig.rotation.set(ar.flat&&M==='lock'?Math.PI/2:0,0,0); if(ar.sk!==S){ ar.sk=S; k.left=k.bottom=-4.8*S; k.right=k.top=4.8*S; k.near=1*S; k.far=26*S; k.updateProjectionMatrix(); ar.sun.shadow.normalBias=.012*S; } }
  C.updateProjectionMatrix(); ar.m.update(t,v,ar.ev,ar.o,ar.age); ar.r.render(ar.scene,C);
  const q=new THREE.Vector3(); $$('#spots button').forEach((b,i)=>{ const p=ar.m.spots[i]; q.set(p[0],p[1],p[2]).applyMatrix4(ar.m.group.matrixWorld).project(C); b.style.transform=`translate(${(q.x*.5+.5)*w}px,${(-q.y*.5+.5)*h}px)`; b.style.visibility=ar.anchor.visible&&q.z<1&&Math.abs(q.x)<1?'visible':'hidden'; b.classList.toggle('left',q.x>.1); });
  }

D.addEventListener('close',close); $('#arx').onclick=close; $('#arstart').onclick=()=>{ A.play().then(onUI); startCam(true); }; $('#arscan').onclick=()=>{ if(vid.srcObject){ mode('scan'); ar.since=performance.now(); hint('เล็งป้าย QR ให้อยู่ในกรอบ'); } else startCam(true); };
$('#arno').onclick=()=>{ mode('view'); hint('ลากเพื่อหมุน ใช้สองนิ้วหรือล้อเมาส์เพื่อย่อขยาย'); A.play().then(onUI); };
$('#arown').onclick=()=>{ ar.zoom=1; mode('cam'); hint('หันกล้องไปที่อาคาร แล้วลากหรือใช้สองนิ้ววางโมเดลให้พอดี'); };
$('#arflat').onclick=e=>{ ar.flat=!ar.flat; e.target.textContent=ar.flat?'ป้ายอยู่บนพื้น':'ป้ายอยู่บนผนัง'; };
$('#arcam').onclick=()=>{ if(vid.srcObject){ stopCam(); mode('view'); hint('ลากเพื่อหมุน ใช้สองนิ้วหรือล้อเมาส์เพื่อย่อขยาย'); } else startCam(false); };
$('#spots').onclick=e=>{ const b=e.target.closest('button'); if(b){ const o=b.classList.contains('open'); $$('#spots .open').forEach(x=>x.classList.remove('open')); b.classList.toggle('open',!o); } };
const wrapPi=a=>Math.atan2(Math.sin(a),Math.cos(a)), watView=k=>({yaw:k===1?-Math.PI/2:0,pitch:k===1?.1:.07,zoom:D.clientWidth<D.clientHeight?(k===1?1.02:1.12):1.3});
const HOLD=8, PULSE=26; // เหตุการณ์จบเองใน 8 วินาที แล้วฉากกลับสู่ปกติ
const label=()=>{ const b=$('#aract'), t=ar.wait?'กำลังโหลดเพลง':ar.end?(ar.s.radar||ar.s.scan||ar.s.wat?'หยุดเสียง':'หยุดเพลง'):ar.s.act; if(b.textContent!==t) b.textContent=t; D.classList.toggle('sing',!!(ar.end&&(ar.s.radar||ar.s.scan||ar.s.wat))); if(!ar.end&&/^(แสงผ่าน|หยดน้ำ|เส้นขาว)/.test($('#arhint').textContent)) hint('ลากเพื่อหมุน ใช้สองนิ้วหรือล้อเมาส์เพื่อย่อขยาย'); };
$('#aract').onclick=async()=>{ if(ar.wait) return; if(ar.end){ A.cut(); ar.end=ar.hold=ar.want=0; ar.goal=ar.back; ar.back=null; label(); return; } const s=ar.s; // เหตุการณ์ที่มีเพลงยาว: กดซ้ำ = หยุด
  if(s.event&&!s.evBuf){ A.loadEvent(s); ar.wait=true; label(); await Promise.race([s.evReady,new Promise(r=>setTimeout(r,8000))]); ar.wait=false; label(); if(!ar.on||ar.s!==s) return; }
  ar.ev=1; ar.age=0; ar.want=1; if(!calm){ ar.pulse=PULSE; ar.pw=5.5; ar.beat=performance.now()+900; } const n=A.sfx(s); ar.hold=ar.len=Math.max(HOLD,n); ar.end=n?performance.now()+n*1000:0; label(); if(s.radar) hint('แสงผ่านจุดไหน จุดนั้นดังเป็นโน้ต'); if(s.wat){ hint('เส้นขาวแตะส่วนไหนของวัด ส่วนนั้นดัง'); if(ar.mode==='view'){ ar.back={yaw:wrapPi(ar.yaw),pitch:ar.pitch,zoom:ar.zoom}; ar.yaw=wrapPi(ar.yaw); ar.goal=watView(0); ar.wv=0; } } if(s.scan){ hint('หยดน้ำแตะเส้นขาว ดังเป็นโน้ต ลากเส้นขึ้นลงได้'); if(ar.mode==='view'){ ar.back={yaw:ar.yaw,pitch:ar.pitch,zoom:ar.zoom}; ar.goal={yaw:-.16,pitch:.09,zoom:D.clientWidth<D.clientHeight?1:1.3}; } } };
// เส้นสแกน: หาตำแหน่งเส้นบนจอ เพื่อแยกว่านิ้วจับเส้นหรือหมุนโมเดล
const linePx=(x,dy=0)=>{ const v=new THREE.Vector3(x,ar.m.line+dy,ar.m.z).applyMatrix4(ar.m.group.matrixWorld).project(ar.cam); return [(v.x*.5+.5)*D.clientWidth,(-v.y*.5+.5)*D.clientHeight]; }; let grab=null;
const onLine=e=>{ if(!ar.end||!ar.s.scan) return null; let b=null,m=30; for(let i=-12;i<=12;i++){ const x=i/12*2.9,p=linePx(x),d=Math.hypot(p[0]-e.clientX,p[1]-e.clientY); if(d<m){ m=d; b=x; } } return b; };
const pts=new Map(); let pin0=0; const zoom=k=>ar.zoom=Math.max(.4,Math.min(6,ar.zoom*k));
stage.addEventListener('pointerdown',e=>{ ar.goal=ar.back=null; grab=pts.size?null:onLine(e); pts.set(e.pointerId,[e.clientX,e.clientY]); stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove',e=>{ const p=pts.get(e.pointerId); if(!p) return; if(pts.size===1&&grab!==null){ const u=(linePx(grab,.1)[1]-linePx(grab)[1])/.1; if(Math.abs(u)>8) ar.m.line=Math.max(.2,Math.min(1.05,ar.m.line+(e.clientY-p[1])/u)); } else if(pts.size===1){ ar.yaw+=(e.clientX-p[0])*.008; ar.pitch=Math.max(.02,Math.min(1.2,ar.pitch+(e.clientY-p[1])*.005)); } pts.set(e.pointerId,[e.clientX,e.clientY]); if(pts.size===2){ const [a,b]=[...pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if(pin0) zoom(d/pin0); pin0=d; } });
for(const k of ['pointerup','pointercancel']) stage.addEventListener(k,e=>{ pts.delete(e.pointerId); pin0=0; grab=null; });
stage.addEventListener('wheel',e=>{ e.preventDefault(); zoom(Math.exp(-e.deltaY*.0012)); },{passive:false});
D.addEventListener('keydown',e=>{ const k={ArrowLeft:()=>ar.yaw-=.15,ArrowRight:()=>ar.yaw+=.15,ArrowUp:()=>ar.pitch=Math.min(1.2,ar.pitch+.08),ArrowDown:()=>ar.pitch=Math.max(.02,ar.pitch-.08),'+':()=>zoom(1.1),'-':()=>zoom(.9)}[e.key]; if(k){ e.preventDefault(); k(); } });
return {open,renderer,state:ar,prepare:s=>{ if(window.THREE&&typeof SCENES!=='undefined'&&!ar.on) model(s); }}; }
