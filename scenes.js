// โมเดลอาคาร 11 จุด สร้างด้วยโค้ด (three.js) วัสดุ PBR + เงาจริง + AO ที่คำนวณไว้ล่วงหน้า (ao/ID.bin)
// แต่ละฉาก: { group, update(t, amp, ev, o, age), spots:[[x,y,z,ข้อความ]] }
(() => {
const T = THREE;
// 'วัสดุ#สี'
const C = {plaster:'plaster#ebe6d6', white:'plaster#f6f2e6', red:'plaster#a42a2c', deep:'plain#6d1d22', tile:'tile#a83238', tile2:'tile#8d272d', wood:'wood#7a5a38', dark:'glass#40332b', teal:'wood#3c5a7d', lake:'water#35597f',
  gold:'gold#e0a63c', brick:'brick#b8623a', stone:'stone#d9cdb2', grey:'metal#9a9b97', green:'leaf#8a9464', cream:'plaster#e6d9b8', ochre:'plaster#cda565', shade:'stone#e3dac6', cloth:'plain#c0272d', lantern:'lantern#c9302c', fig:'plain#2b2422', bronze:'bronze#8c6a38'};
// ชุดสีงานกระดาษ: ทราย งาช้าง แดงอิฐ กรมท่า พลัม น้ำตาล ส้มดินเผา (สีเฉพาะจุดในแต่ละฉากถูกจับคู่เข้าชุดนี้)
const PAL={'54392a':'6d5030','2c2316':'5b4526','d4c6a6':'e6d9b8','8b4529':'b8623a','94755a':'a98757','6b1a18':'8d272d','566b62':'3c5a7d','46554a':'3c5a7d','2f5a50':'3c5a7d','27514a':'33507a','9a2420':'a42a2c','96211d':'a42a2c','8f1a19':'98262a','8e1512':'8d272d','8d8a86':'b9b4a6','5f100e':'6d1d22',
 '7d5a41':'7a5a38','7c6048':'8a6a42','6a4a35':'6d5030','4a1a16':'6d1d22','3b6078':'3c5a7d','1a2c2d':'2d4d72','e2ded4':'f1ecdf','cdbd9b':'e0d2ae','bda173':'cda565','a9b8ab':'ebe6d6','8fa6ac':'7f9ab5','7c2a22':'98262a','a39a8c':'cfc2a4','3c4a49':'33507a','26302f':'40332b','777777':'8a9bb0','5a7040':'8a9464','4b6237':'788455','6d8048':'9ca573','66734f':'8a9464','b24a56':'9c3c5c','565c58':'6b6d6c'};
const HN = 64;
const U = {hist:{value:new Float32Array(HN)}, cut:{value:0}, amb:{value:1}, dim:{value:1}, swp:{value:new T.Vector4()}, hit:{value:new T.Vector4()}};
const TEX={}, L=typeof document!=='undefined'?new T.TextureLoader():null;
function tex(n,t){ const k=n+'_'+t; if(TEX[k]) return TEX[k]; const x=TEX[k]=L.load('tex/'+k+'.webp'); x.wrapS=x.wrapT=T.RepeatWrapping; x.anisotropy=4; if(t==='a') x.encoding=T.sRGBEncoding; return x; }
const K={ // ขนาดลายซ้ำ(หน่วยโมเดล), ลายที่ใช้, ค่าวัสดุ
 plaster:[2.4,null,{roughness:.96}], brick:[.8,null,{roughness:.96}], wood:[.85,null,{roughness:.92}], tile:[.95,null,{roughness:.9}], zinc:[1.1,null,{roughness:.85}], stone:[1.5,null,{roughness:.97}],
 leaf:[.8,null,{roughness:.97}], plain:[.7,null,{roughness:.93}], glass:[1,null,{roughness:.55}], metal:[1,null,{roughness:.7}], gold:[.6,null,{roughness:.55}],
 bronze:[.7,null,{roughness:.6}], water:[1.6,null,{roughness:.35}], lantern:[.4,null,{roughness:.8,emissive:'#b31608',emissiveIntensity:.18}]};
// เสียงเดินทางบนผิวอาคารเป็นแสงอุ่นจากต้นเสียง: คิดเป็นแสงที่ตกบนวัสดุ (ลายผิว มุมผนัง และเงาซอกยังอยู่) ไม่ทาสีทับ จุดไกลสว่างทีหลัง
function mat(kind,src,base,wave){ const [,t,o]=K[kind], m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide,roughness:o.rough??o.roughness??1,metalness:o.metalness??0,envMapIntensity:o.envMapIntensity??.72});
  if(o.emissive){ m.emissive.set(o.emissive); m.emissiveIntensity=o.emissiveIntensity; }
  if(t&&L){ if(!o.nomap) m.map=tex(t,'a'); m.normalMap=tex(t,'n'); m.normalScale.setScalar(o.normalScale); if(o.rough===undefined) m.roughnessMap=tex(t,'r'); }
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{hist:U.hist,cut:U.cut,amb:U.amb,dim:U.dim,swp:U.swp,hit:U.hit,src:{value:src},base:{value:base?1:0},wave:{value:new T.Color(wave)}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ao; varying float vAO; varying vec3 vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAO=ao; vL=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform float hist[${HN}],cut,amb,base,dim; uniform vec4 swp,hit; uniform vec3 src,wave; varying float vAO; varying vec3 vL;`)
      .replace('void main() {','void main() {\nif(base*cut>.5&&(vL.y<.006||vL.y<.12&&(abs(vL.x)>3.24||abs(vL.z)>2.74))) discard;')
      .replace('#include <aomap_fragment>',`reflectedLight.indirectDiffuse*=vAO*vAO; reflectedLight.indirectSpecular*=vAO*vAO; reflectedLight.directDiffuse*=mix(1.,vAO,.45);
 { float wd=distance(vL,src)/7.*${HN-1}.; if(wd<${HN-1}.){ int wi=int(wd); float wa=mix(hist[wi],hist[wi+1],fract(wd)), fall=1.-wd/${HN}.; vec3 fn=normalize(cross(dFdx(vL),dFdy(vL)));
   float hitk=.3+.7*max(0.,dot(fn,normalize(src-vL+vec3(0.,.35,0.)))); reflectedLight.directDiffuse+=diffuseColor.rgb*wave*(wa*fall*hitk*vAO*.42); } }
 if(dim<.999){ reflectedLight.directDiffuse*=dim; reflectedLight.directSpecular*=dim; reflectedLight.indirectDiffuse*=dim; reflectedLight.indirectSpecular*=dim; }
 if(swp.w>.001){ vec2 q=vL.xy-swp.xy; float a=atan(q.y,q.x)-swp.z, b=mod(a,6.28318), l=length(q), face=.3+.7*max(0.,normalize(cross(dFdx(vL),dFdy(vL))).z);
   float ray=cos(a)>0.?1.-smoothstep(.012,.05,abs(l*sin(a))):0.; vec3 e=vL-hit.xyz;
   reflectedLight.directDiffuse+=(diffuseColor.rgb+.03)*vAO*swp.w*.5*(vec3(1.,.86,.68)*face*(exp(-b*1.7)*3.6+ray*10.)+vec3(1.,.5,.18)*hit.w*7./(1.+14.*dot(e,e))); }`)
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.rgb*=amb;'); };
  m.customProgramCacheKey=()=>'echo'; return m; }

class B {
  constructor(){ this.k={}; }
  get(k){ return this.k[k]??={p:[],n:[],c:[],u:[]}; }
  // smooth: ใช้ normal ของรูปทรงเดิม / uv: ใช้ uv ที่ให้มา ไม่งั้นฉายลายตามแกนของชิ้นงาน
  add(g,col,x=0,y=0,z=0,ry=0,rx=0,rz=0,smooth=0,uv=0){ let [kind,hex]=col.split('#'); hex=PAL[hex]||hex; kind=K[kind]?kind:'plain'; const S=K[kind][0], o=this.get(kind), q=g.index?g.toNonIndexed():g; if(!smooth) q.computeVertexNormals();
    const P=q.attributes.position, N=q.attributes.normal, W=q.attributes.uv, M=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(1,1,1)), R=new T.Matrix3().getNormalMatrix(M);
    const c=new T.Color('#'+hex).convertSRGBToLinear(), a=[0,1,2].map(()=>[new T.Vector3(),new T.Vector3(),new T.Vector2()]), off=(x*3.17+z*1.73+y*.61)%1;
    const emit=(A,B_,D,d)=>{ if(d<5){ const l=[A[0].distanceTo(B_[0]),B_[0].distanceTo(D[0]),D[0].distanceTo(A[0])], m=Math.max(...l); if(m>.42){ const i=l.indexOf(m), V=[A,B_,D], s=V[i], e=V[(i+1)%3], f=V[(i+2)%3], h=[s[0].clone().lerp(e[0],.5),s[1].clone().lerp(e[1],.5).normalize(),s[2].clone().lerp(e[2],.5)]; emit(s,h,f,d+1); emit(h,e,f,d+1); return; } }
      for(const v of [A,B_,D]){ o.p.push(v[0].x,v[0].y,v[0].z); o.n.push(v[1].x,v[1].y,v[1].z); o.u.push(v[2].x,v[2].y); o.c.push(c.r,c.g,c.b); } };
    for(let i=0;i<P.count;i+=3){ const v=[0,1,2].map(j=>[new T.Vector3().fromBufferAttribute(P,i+j),new T.Vector3().fromBufferAttribute(N,i+j),new T.Vector2()]);
      if(uv) v.forEach((w,j)=>w[2].fromBufferAttribute(W,i+j).divideScalar(S)); else { const f=v[1][0].clone().sub(v[0][0]).cross(v[2][0].clone().sub(v[0][0])), ax=Math.abs(f.x),ay=Math.abs(f.y),az=Math.abs(f.z); for(const w of v){ const e=w[0]; ay>ax&&ay>az?w[2].set(e.x,e.z):ax>az?w[2].set(e.z,e.y):w[2].set(e.x,e.y); w[2].divideScalar(S); w[2].x+=off; w[2].y+=off*.7; } }
      for(const w of v){ w[0].applyMatrix4(M); w[1].applyMatrix3(R).normalize(); } emit(v[0],v[1],v[2],0); }
    return this; }
  box(x,y,z,w,h,d,c,ry=0,rx=0,rz=0){ const b=Math.min(.014,Math.min(w,h,d)*.18); if(Math.min(w,h,d)<.05) return this.add(new T.BoxGeometry(w,h,d),c,x,y+h/2,z,ry,rx,rz);
    const g=new T.BoxGeometry(w,h,d,3,3,3), p=g.attributes.position, sz=[w/2,h/2,d/2]; for(let i=0;i<p.count;i++){ const v=[p.getX(i),p.getY(i),p.getZ(i)]; for(let a=0;a<3;a++) if(Math.abs(Math.abs(v[a])-sz[a])>1e-5) v[a]=Math.sign(v[a])*(sz[a]-b); const e=v.map((q,a)=>Math.abs(Math.abs(q)-sz[a])<1e-5); if(e.filter(Boolean).length>1) for(let a=0;a<3;a++) if(e[a]) v[a]=Math.sign(v[a])*(sz[a]-b*.5); p.setXYZ(i,...v); }
    return this.add(g,c,x,y+h/2,z,ry,rx,rz); }                                 // ขอบลบเหลี่ยมเล็กน้อยให้รับแสง
  cyl(x,y,z,r0,r1,h,c,s=16,ry=0){ const g=new T.CylinderGeometry(r1,r0,h,s>8?Math.max(s,24):s); return this.add(g,c,x,y+h/2,z,ry,0,0,s>8); }
  ball(x,y,z,r,c,sy=1){ const g=new T.SphereGeometry(r,r>.12?28:14,r>.12?20:10); g.scale(1,sy,1); g.computeVertexNormals(); return this.add(g,c,x,y,z,0,0,0,1); }
  gable(x,y,z,w,h,d,c,ry=0){ const s=new T.Shape(); s.moveTo(-d/2,0);s.lineTo(d/2,0);s.lineTo(0,h);s.closePath(); const g=new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:false}); g.translate(0,0,-w/2); return this.add(g,c,x,y,z,ry+Math.PI/2); }
  roof(x,y,z,w,h,d,c,c2,{up=0,hip=0,ry=0,curve=1.35,wall=C.plaster}={}){ // หลังคากระเบื้องแอ่นโค้ง มีความหนา ครอบสัน ลอนชายคา และหน้าจั่ว
    const nu=Math.max(10,Math.round(w/.2)), nv=8, f=(u,v)=>{ const a=Math.abs(v); return new T.Vector3((u*w/2)*(1-hip*(1-a)), h*Math.pow(1-a,curve)+up*Math.pow(Math.abs(u),4)*(.35+.65*(1-a)), v*d/2); };
    for(const sd of [-1,1]) for(const lay of [0,1]){ const P=[],W=[],I=[]; let len=0,pv=f(0,0); for(let j=0;j<=nv;j++){ const m=f(0,sd*j/nv); len+=m.distanceTo(pv); pv=m; for(let i=0;i<=nu;i++){ const q=f(i/nu*2-1,sd*j/nv); P.push(q.x,q.y-lay*.05,q.z); W.push(q.x,-len); } } for(let j=0;j<nv;j++) for(let i=0;i<nu;i++){ const a=j*(nu+1)+i,b=a+1,e=a+nu+1,g=e+1; (sd>0)!==!!lay?I.push(a,e,b,b,e,g):I.push(a,b,e,b,g,e); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T.Float32BufferAttribute(W,2)); g.setIndex(I); g.computeVertexNormals(); this.add(g,lay?C.wood:c,x,y,z,ry,0,0,1,1); }
    const cr=Math.cos(ry),sr=Math.sin(ry),W=(q,fn)=>fn(x+q.x*cr+q.z*sr,y+q.y,z-q.x*sr+q.z*cr);
    for(const sd of [-1,1]) for(let i=0;i<nu*2;i++){ const q=f((i+.5)/nu-1,sd); W(q,(a,b,e)=>this.add(new T.CylinderGeometry(.036,.036,.12,7,1,false),c2,a,b-.012,e,ry,Math.PI/2*.92,0,1)); }
    for(let i=0;i<nu;i++){ const a=f(i/nu*2-1,0),b=f((i+1)/nu*2-1,0),m=a.clone().lerp(b,.5),l=a.distanceTo(b); W(m,(p,q,r)=>this.add(new T.CylinderGeometry(.05,.05,l*1.06,8),c2,p,q+.02,r,ry,0,Math.PI/2+Math.atan2(b.y-a.y,b.x-a.x),1)); }
    if(!hip) for(const sd of [-1,1]){ const s=new T.Shape(), at=v=>{ const q=f(sd*.93,v); return [q.z,q.y-.05]; }; s.moveTo(-d/2*.86,-.02); for(let j=-7;j<=7;j++){ const v=j/8*.98; s.lineTo(...at(v)); } s.lineTo(d/2*.86,-.02); s.closePath(); const g=new T.ShapeGeometry(s); W({x:sd*w/2*.93,y:0,z:0},(p,q,r)=>this.add(g,wall,p,q,r,ry-Math.PI/2)); 
      for(const e of [-1,1]) for(let j=0;j<nv;j++){ const a=f(sd,e*j/nv),b=f(sd,e*(j+1)/nv),m=a.clone().lerp(b,.5),l=a.distanceTo(b); W(m,(p,q,r)=>this.add(new T.BoxGeometry(.05,.1,l*1.03),C.wood,p,q-.02,r,ry,Math.atan2(a.y-b.y,(b.z-a.z)*1)||0)); } }
    return this; }
  loc(x,y,z,ry){ const c=Math.cos(ry),s=Math.sin(ry); return (lx,ly,lz)=>[x+lx*c+lz*s,y+ly,z-lx*s+lz*c]; }
  archG(w,h,d){ const s=new T.Shape(),r=w/2; s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI);s.closePath(); const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:14}); g.translate(0,0,-d/2); return g; }
  arch(x,y,z,w,h,c,ry=0){ const p=this.loc(x,y,z,ry), t=Math.min(.05,w*.12), r=w/2; // กรอบโค้ง + ช่องลึก
    const s=new T.Shape(),o=r+t; s.moveTo(-o,0);s.lineTo(o,0);s.lineTo(o,h-r);s.absarc(0,h-r,o,0,Math.PI);s.closePath(); const q=new T.Path(); q.moveTo(-r,0);q.lineTo(-r,h-r);q.absarc(0,h-r,r,Math.PI,0,true);q.lineTo(r,0);q.closePath(); s.holes.push(q); const g=new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false,curveSegments:14}); g.translate(0,0,-.02); this.add(g,C.white,x,y,z,ry);
    this.add(this.archG(w,h,.02),c,x,y,z,ry); const lv=!c.startsWith('glass'); if(lv){ for(let i=0;i<Math.floor((h-r*.6)/.055);i++) this.add(new T.BoxGeometry(w*.42,.03,.02),c,...p(-w*.235,.05+i*.055,.018),ry,-.5).add(new T.BoxGeometry(w*.42,.03,.02),c,...p(w*.235,.05+i*.055,.018),ry,-.5); }
    this.add(new T.BoxGeometry(.018,h*.98,.03),lv?c:C.white,...p(0,h/2,.02),ry); if(!lv) for(const k of [.33,.66]) this.add(new T.BoxGeometry(w,.016,.03),C.white,...p(0,h*k,.02),ry); return this.add(new T.BoxGeometry(w+t*3,.045,.12),C.stone,...p(0,-.02,.03),ry); }
  win(x,y,z,w,h,c,frame=C.white,ry=0){ const p=this.loc(x,y+.05,z,ry), A=(lx,ly,lz,a,b,d,k,rx=0)=>this.add(new T.BoxGeometry(a,b,d),k,...p(lx,ly,lz),ry,rx), t=.045;
    for(const s of [-1,1]) A(s*(w/2+t/2),h/2,.02,t,h+t*2,.09,frame); A(0,h+t/2,.02,w+t*2,t,.09,frame); A(0,-t/2,.045,w+t*3.4,t,.15,frame); A(0,h+t*1.5,.05,w+t*3.4,.03,.14,frame); A(0,h/2,.0,w,h,.015,c);
    const lv=!c.startsWith('glass'); if(lv) for(let i=0;i<Math.floor(h/.05)-1;i++) for(const s of [-1,1]) A(s*w*.25,.05+i*.05,.018,w*.4,.028,.018,c,-.5); A(0,h/2,.02,.022,h,.03,lv?c:frame); if(!lv) A(0,h*.6,.02,w,.018,.03,frame); return this; }
  pers(x,z,c,h=.42,y=0){ if(h<.1) return this; const s=h/.42*.86, a=(x*7.3+z*3.1)%6.28, st=.035*s*(((x*10|0)%2)||1), p=this.loc(x,y,z,a), k=C.fig; // หุ่นสเกลแบบโมเดลสถาปัตย์
    for(const e of [-1,1]) this.add(new T.CylinderGeometry(.02*s,.013*s,.21*s,8),k,...p(e*.02*s,.105*s,e*st*.6),a,e*.16,0,1).add(new T.CylinderGeometry(.012*s,.01*s,.17*s,6),k,...p(e*.052*s,.285*s,-e*st*.5),a,-e*.2,e*.12,1);
    const g=new T.SphereGeometry(.05*s,14,10); g.scale(.86,1.9,.6); this.add(g,k,...p(0,.285*s,0),a,0,0,1); return this.ball(...p(0,.415*s,.004),.027*s,k,1.2); }
  tree(x,z,s=1,y=0){ const r=rnd(Math.abs(x*991+z*77|0)+5); this.cyl(x,y,z,.055*s,.03*s,.75*s,C.wood,9); for(let i=0;i<5;i++) this.add(new T.CylinderGeometry(.01*s,.022*s,.42*s,6),C.wood,x+Math.cos(i*1.26)*.1*s,y+.78*s,z+Math.sin(i*1.26)*.1*s,-i*1.26,0,-.55,1);
    for(let i=0;i<26;i++){ const a=r()*6.28,b=Math.acos(2*r()-1),d=.36*s*Math.cbrt(r()), g=new T.IcosahedronGeometry((.12+.1*r())*s,2), p=g.attributes.position; for(let j=0;j<p.count;j++){ const X=p.getX(j),Y=p.getY(j),Z=p.getZ(j),n=1+.26*Math.sin(X*41/s+i)*Math.sin(Y*47/s+i*2)*Math.sin(Z*39/s); p.setXYZ(j,X*n,Y*n*.82,Z*n); } this.add(g,['leaf#5a7040','leaf#4b6237','leaf#6d8048'][i%3],x+d*Math.sin(b)*Math.cos(a)*1.15,y+1.02*s+d*Math.cos(b)*.85,z+d*Math.sin(b)*Math.sin(a)*1.15,a); } return this; }
  mesh(src=new T.Vector3(0,.6,0),wave){ const G=new T.Group(); for(const [k,o] of Object.entries(this.k)){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(o.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(o.n,3)); g.setAttribute('color',new T.Float32BufferAttribute(o.c,3)); g.setAttribute('uv',new T.Float32BufferAttribute(o.u,2)); g.setAttribute('ao',new T.BufferAttribute(new Uint8Array(o.p.length/3).fill(255),1,true));
      const m=new T.Mesh(g,mat(k,src,this.base,wave)); m.castShadow=m.receiveShadow=true; m.userData.kind=k; G.add(m); } G.userData.base=!!this.base; return G; }
}
const ground=(b,c=C.shade)=>{ b.base=1; b.box(0,-.16,.1,6.7,.16,5.7,c); return b; };
const WAVE='#ff7a24';
const part=(root,f,src)=>{ const b=new B(); f(b); const m=b.mesh(src,WAVE); root.add(m); return m; };
let PUFF; const puff=()=>{ if(!PUFF){ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'); for(let i=0;i<26;i++){ const a=i*2.4,r=Math.sqrt(i/26)*30,g=x.createRadialGradient(64+Math.cos(a)*r,64+Math.sin(a)*r,0,64+Math.cos(a)*r,64+Math.sin(a)*r,30); g.addColorStop(0,'rgba(255,255,255,.16)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,128,128); } PUFF=new T.CanvasTexture(c); } return PUFF; };
const smoke=(g,n,col='#c9c6c2')=>[...Array(n)].map((_,i)=>{ const m=new T.Sprite(new T.SpriteMaterial({map:L?puff():null,color:col,transparent:true,depthWrite:false,rotation:i})); g.add(m); return m; });
const ring=(g,n,p)=>[...Array(n)].map(()=>{ const m=new T.Mesh(new T.TorusGeometry(1,.03,6,48),new T.MeshStandardMaterial({color:'#9fb9b6',roughness:.12,transparent:true})); m.rotation.x=Math.PI/2; m.position.set(...p); g.add(m); return m; }); // วงกระเพื่อมบนผิวน้ำ
const V=(x,y,z)=>new T.Vector3(x,y,z);
const rnd=s=>{ let a=s; return ()=>(a=(a*16807)%2147483647)/2147483647; };

const S={
'01'(){ const g=new T.Group(), src=V(0,.9,.2);
  part(g,b=>{ ground(b); b.box(0,0,0,6.2,.05,2.2,'stone#a39a8c'); for(const s of[-1,1]) b.box(s*2.15,1.36,0,1.56,.06,.5,C.stone);
    for(const s of[-1,1]){ b.box(s*2.15,.05,0,1.5,1.35,.42,C.plaster); for(let i=0;i<4;i++) b.box(s*(1.6+i*.38),1.4,0,.22,.2,.42,C.plaster); b.box(s*.98,.05,0,.62,2.35,.72,C.white); b.box(s*.98,2.4,0,.74,.12,.84,C.stone); b.box(s*.98,.05,.38,.12,1.9,.05,C.red);} 
    b.box(0,1.95,0,1.36,.5,.6,C.white); b.box(0,2.02,.31,1.05,.34,.05,C.red); for(let i=0;i<4;i++) b.box(-.36+i*.24,2.1,.35,.12,.18,.03,C.gold);
    b.box(0,2.52,0,2.75,.14,.95,C.stone); b.box(0,2.66,0,1.5,.55,.6,C.white); for(let i=-1;i<2;i++) b.arch(i*.42,2.72,.31,.24,.36,C.dark);
    b.roof(0,3.2,0,2.1,.42,1.05,C.tile,C.tile2,{up:.28}); b.roof(-.98,2.52,0,.95,.28,1.05,C.tile,C.tile2,{up:.16}); b.roof(.98,2.52,0,.95,.28,1.05,C.tile,C.tile2,{up:.16});
    b.pers(-1.5,1.3,C.teal); b.pers(-1.2,1.5,C.ochre); b.pers(1.6,1.5,C.red); b.box(1.6,.26,1.05,.7,.04,.4,C.wood); for(const e of[-1,1]) for(const f of[-1,1]) b.box(1.6+e*.3,0,1.05+f*.15,.03,.27,.03,C.wood); for(let i=0;i<9;i++) b.ball(1.34+i*.065,.33,1.0+(i%3)*.05,.035,['leaf#6d8048',C.ochre,C.cloth][i%3]); b.tree(-2.6,-1,.9); b.tree(2.7,.9,.7);
  },src);
  const L=part(g,b=>b.box(.34,0,0,.68,1.9,.07,'wood#6b1a18').ball(.6,.95,.05,.035,C.gold),src), R=part(g,b=>b.box(-.34,0,0,.68,1.9,.07,'wood#6b1a18').ball(-.6,.95,.05,.035,C.gold),src); L.position.set(-.68,.05,0); R.position.set(.68,.05,0);
  return {group:g,src,update(t,a,ev,o){ const k=.25+1.35*o; L.rotation.y=-k; R.rotation.y=k; },spots:[[0,2.2,.4,'ชื่อเมืองบนซุ้มประตู'],[2.15,1.6,.2,'แนวกำแพงเมือง']]}; },

'02'(){ const g=new T.Group(), src=V(0,1.6,.4);
  // ตามภาพถ่ายจริง: เรือนไม้แบบไทยภาคใต้ หลังคาแอ่นลาดยาว ช่วงบนชัน ช่วงล่างผ่อน ไหลต่อเข้ากันสาดสังกะสีที่ยื่นต่ำ ให้น้ำฝนไหลลงพ้นตัวเรือน
  const zr=-.85, yr=2.8, ye=1.64, D=1.75, yw=u=>ye+(yr-ye)*(.84*(1-u)+.16*(1-u)*(1-u)), eave=[1.98,1.27];
  part(g,b=>{ ground(b); const DK='wood#33353a', DK2='wood#3d3f45', IN='wood#26262a', CE='stone#a8a190', PL='plaster#cfc6b0', W=4.9, RW=5.6, r=rnd(11), zf=.55, zb=-2.2;
    const beam=(x,z1,y1,z2,y2,w,h,c)=>{ const l=Math.hypot(z2-z1,y2-y1); b.add(new T.BoxGeometry(w,h,l),c,x,(y1+y2)/2,(z1+z2)/2,0,Math.atan2(y1-y2,z2-z1)); };
    b.box(0,0,-.55,W+.3,.08,3.5,'stone#aaa495'); b.box(0,0,1.45,6.7,.1,.95,'stone#c3bcab'); b.box(0,0,1.96,6.7,.075,.06,'stone#8d8778');                             // ทางเท้าและขอบทาง
    for(let x=0;x<16;x++) for(let z=0;z<8;z++) b.box(-2.25+x*.3,.08,-2.0+z*.33,.285,.012,.315,'brick#'+['a5674c','8f5a45','b0795a','7f5846','9b7c66'][(r()*5)|0]);              // พื้นดินเผา
    // ผนังปูนข้างและหลัง
    for(const e of[-1,1]){ const h=new T.Shape(); h.moveTo(zf-zr,0); for(let k=0;k<=8;k++){ const q=1-k/8; h.lineTo((zf-zr)*q,yw((zf-zr)*q/D)-.1); } for(let k=1;k<=8;k++){ const q=k/8; h.lineTo((zb-zr)*q,yw((zr-zb)*q/D)-.1); } h.lineTo(zb-zr,0); h.closePath(); const x=new T.ExtrudeGeometry(h,{depth:.09,bevelEnabled:false}); x.translate(0,0,-.045); b.add(x,PL,e*(W/2-.05),.06,zr,-Math.PI/2); }
    b.box(-1.45,.08,zb,2.0,1.6,.08,PL); b.box(1.45,.08,zb,2.0,1.6,.08,PL); b.box(0,1.1,zb,.95,.58,.08,PL); b.box(0,.08,zb-.03,.9,1.02,.02,'plain#dfe3b4'); for(let k=0;k<9;k++) b.box(-1.9+k*.13,1.2,zb+.045,.06,.1,.01,'plain#efe9c9');
    // ตู้หนังสือไม้ โต๊ะกลม เสาอิฐ
    for(const [x,z,q] of[[1.75,-1.95,1],[.95,-1.95,2],[-1.75,-1.95,3]]){ b.box(x,.09,z,.72,1.0,.2,'wood#5e3b2a'); for(let y=0;y<4;y++){ b.box(x,.14+y*.235,z+.1,.64,.2,.02,'wood#33221a'); for(let k=0;k<9;k++) b.box(x-.28+k*.07,.145+y*.235,z+.115,.052,.13+((k*7+y*3)%4)*.015,.03,['plain#a42a2c','plain#d9cdb2','plain#3c5a7d','plain#c9a35c','plain#7a8f6a'][(k*q+y*2+9)%5]); } }
    for(let k=0;k<17;k++) b.box(1.05+((k%2)-.5)*.02,.09+k*.082,-.75,.22,.07,.2,'brick#'+['a8694c','b98666','946048'][k%3]); b.cyl(-.95,.09,-.2,.03,.03,.36,DK,8); b.cyl(-.95,.45,-.2,.27,.27,.03,'wood#55555a',20); for(const a of[.6,2.7,4.8]) b.cyl(-.95+Math.cos(a)*.4,.09,-.2+Math.sin(a)*.4,.06,.07,.2,'wood#6b3f2a',10);
    for(const x of[-1.5,-.5,.6,1.6]) b.box(x,1.12,-.1,.01,.5,.01,DK).ball(x,1.1,-.1,.034,'lantern#ffd27a');
    // หน้าเรือน: เสาปูน แผงไม้นอนเหนือช่องเปิด บานเฟี้ยมไม้ดำพับสองข้าง
    for(const x of[-2.36,.55,2.36]) b.box(x,.08,zf,.17,1.6,.16,CE);
    for(let k=0;k<4;k++) b.box(0,1.25+k*.105,zf-.02+k*.004,W-.1,.1,.05,k%2?DK:DK2); b.box(0,1.2,zf+.02,W-.1,.05,.1,IN);
    for(const [x,e] of[[-2.2,1],[.4,-1],[.7,1],[2.2,-1]]) for(let k=0;k<4;k++) b.box(x+e*k*.082,.08,zf+(k%2?.05:-.05),.02,1.13,.2,k%2?DK:DK2,(k%2?1:-1)*.55); for(const x of[1.72,-1.72]) for(let k=0;k<2;k++) b.box(x+(k-.5)*.17,.08,zf,.16,1.13,.03,k?DK:DK2);
    b.box(1.0,1.1,zf+.1,.36,.24,.015,'plain#e6d15a',0,0,-.12); ['c0272d','f3efe6','2c3a66','f3efe6','c0272d'].reduce((x,c,i)=>{ const w=i===2?.06:.03; b.box(x+w/2,.6,zf+.09,w,.17,.012,'plain#'+c); return x+w; },.46);   // ธงชาติบนเสากลางตามภาพ
   
    // กระเบื้องดินเผาปลายแหลม เรียงตามเส้นลาด
    // กระเบื้องแต่ละแผ่น = ขอบเข้ม + หน้ากระเบื้องคล้ำ + รอยสีหลุดเห็นเนื้อดินสีครีม/ส้มบางแผ่น เกาะกลุ่มตามรอยฝนแบบในภาพ
    const nr=30, nc=70, tw=(RW-.12)/nc, quad=(p,c,x,y,z,ry,rx)=>{ const t=new T.BufferGeometry(); t.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>[p[i][0],p[i][1],0]),3)); b.add(t,'tile#'+c,x,y,z,ry,rx); };
    for(const sd of[-1,1]){ const ry=sd>0?0:Math.PI; for(let k=0;k<10;k++){ const u=k/10,v=(k+1)/10; beam(0,zr+sd*u*D,yw(u)-.03,zr+sd*v*D,yw(v)-.03,RW-.04,.03,'tile#241c19'); }
      for(let j=0;j<nr;j++){ const u=j/nr, u2=Math.min(1.045,(j+2)/nr), z1=u*D,z2=u2*D,y1=yw(u),y2=yw(u2), l=Math.hypot(z2-z1,y2-y1), a=Math.atan2(y1-y2,z2-z1), rx=a-Math.PI/2-.05; for(let c=-1;c<nc;c++){ const x=-RW/2+.06+(c+.5+(j%2)*.5)*tw; if(x<-RW/2+.09||x>RW/2-.09) continue;
        const h=tw*.5, w=(Math.sin(x*1.7+j*.23+sd)+Math.sin(x*4.1-j*.41)*.7+Math.sin(x*.8-j*.16+2)*.8)/2.5, q=r(), X=sd*x, Z=zr+sd*z1, dy=y1+.008, N_=[Math.sin(ry)*Math.sin(a),Math.cos(a),Math.cos(ry)*Math.sin(a)], at=(p,cc,o)=>quad(p,cc,X+N_[0]*o,dy+N_[1]*o,Z+N_[2]*o,ry,rx);
        const worn=q<.2+w*.2, base=['4a3a30','43342b','523f34','3c2f28','5b4638'][(r()*5)|0], g_=.86, s_=l*.045;
        at([[0,-s_],[-h*g_,-l*.5],[0,-l*.93],[h*g_,-l*.5]],base,.002);
        if(worn){ const e=.6+r()*.4, m=(r()-.5)*h*.5, cc=r()<.16?['a8573f','b4664a'][(r()*2)|0]:['d3c19c','bda684','a58c70','c7b28c'][(r()*4)|0]; at([[m*.5,-l*(.95-e*.8)],[-h*g_*(.45+e*.45),-l*.52],[m,-l*.9],[h*g_*(.35+e*.5),-l*(.5+m)]],cc,.0045); } } } }
    for(let k=0;k<14;k++) b.add(new T.CylinderGeometry(.05,.05,RW/14*1.04,8),'tile#57453a',-RW/2+(k+.5)*RW/14,yr+.015,zr,0,0,Math.PI/2,1);                                      // ครอบสันเตี้ย
    for(const e of[-1,1]) for(const sd of[-1,1]) for(let k=0;k<9;k++){ const u=k/9,v=(k+1.08)/9; beam(e*RW/2,zr+sd*u*D,yw(u)+.02,zr+sd*v*D,yw(v)+.02,.085,.05,'stone#8f897c'); beam(e*(RW/2-.02),zr+sd*u*D,yw(u)-.055,zr+sd*v*D,yw(v)-.055,.035,.09,DK); }   // ปูนทับชายบางและปั้นลมไม้
    for(const e of[-1,1]) for(const z of[-1.9,-.85,.2]) b.box(e*(RW/2-.17),yw(Math.abs(z-zr)/D)-.17,z,.34,.05,.05,DK);                                                                  // แปยื่นรับชายคา
    // กันสาดสังกะสีลอน ลาดต่อจากหลังคา
    const za=.72, ya=1.685, len=Math.hypot(eave[0]-za,ya-eave[1]), aa=Math.atan2(ya-eave[1],eave[0]-za), AW=6.1, ZC=['6f4036','683a31','784739','6d3f35','633830','74443a','6b3c32','7c4c3e','673a31','714238','693d33','774639']; for(let k=0;k<12;k++){ const pw=AW/12, z=new T.PlaneGeometry(pw+.02,len,24,1), p=z.attributes.position; for(let m=0;m<p.count;m++) p.setZ(m,Math.sin((p.getX(m)+k*pw)*Math.PI*2/(pw/6))*.012+(k%2)*.006); z.computeVertexNormals(); b.add(z,'zinc#'+ZC[k],-AW/2+pw/2+k*pw,(ya+eave[1])/2,(za+eave[0])/2,0,aa-Math.PI/2,0,1); }
    for(const x of[1.02,2.03]) b.add(new T.BoxGeometry(.028,.01,len),'zinc#d8cdbd',x,(ya+eave[1])/2+.016,(za+eave[0])/2,0,aa); b.box(0,eave[1]-.12,eave[0]-.05,AW-.06,.1,.035,'wood#454850');
    for(const x of[-2.36,.55,2.36]) beam(x,zf+.05,.93,eave[0]-.1,eave[1]-.05,.045,.045,DK); for(const x of[-2.36,-.9,.55,2.36]) beam(x,zf,1.56,eave[0]-.06,eave[1]-.03,.04,.04,DK);          // ค้ำยันเฉียงใต้กันสาด
    const bike=(x,z,ry,c)=>{ const L=b.loc(x,.1,z,ry), rod=(p,q,k=.008,m=c)=>{ const A=V(...L(...p)),B_=V(...L(...q)),d=B_.clone().sub(A), e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),'YXZ'), M=A.lerp(B_,.5); b.add(new T.CylinderGeometry(k,k,d.length(),6),m,M.x,M.y,M.z,e.y,e.x,e.z,1); }; // จักรยาน
      for(const e of[-.21,.21]){ b.add(new T.TorusGeometry(.13,.009,6,24),C.fig,...L(e,.14,0),ry); for(let k=0;k<4;k++){ const q=k*Math.PI/4; rod([e-Math.cos(q)*.12,.14-Math.sin(q)*.12,0],[e+Math.cos(q)*.12,.14+Math.sin(q)*.12,0],.0025,'metal#9a9b97'); } }
      rod([-.21,.14,0],[-.02,.13,0]); rod([-.21,.14,0],[-.07,.29,0]); rod([-.02,.13,0],[-.08,.33,0]); rod([-.07,.29,0],[.15,.3,0]); rod([-.02,.13,0],[.15,.29,0]); rod([.21,.14,0],[.14,.36,0]); rod([.13,.36,-.07],[.13,.36,.07]); b.box(...L(-.085,.33,0),.09,.02,.045,C.fig,ry); };
    bike(-1.75,1.25,.12,'metal#4a4d52'); bike(1.95,1.2,-.1,'metal#4a4d52'); b.box(2.13,.37,1.18,.1,.08,.09,'plain#e0b83c');
    b.pers(-.45,1.35,C.teal,.5); b.pers(1.15,1.7,C.fig,.48); b.tree(-2.95,-2.1,1.15); },src);
  const n=260,p=new Float32Array(n*6),r=rnd(5),d=[]; for(let i=0;i<n;i++) d.push([r()*5.6-2.8,r()*4,r()*4.0-2.2,1.6+r()*.6]);
  const lines=(q,o,c='#7da3c8')=>{ const lg=new T.BufferGeometry(); lg.setAttribute('position',new T.BufferAttribute(q,3)); const m=new T.LineSegments(lg,new T.LineBasicMaterial({color:c,transparent:true,opacity:o,toneMapped:false})); m.frustumCulled=false; g.add(m); return lg; };
  const lg=lines(p,.5), roofY=z=>{ const u=Math.abs(z-zr)/D; return z>zr+D*.93?1.7-(z-.72)*(1.7-eave[1])/(eave[0]-.72):yw(u)+.03; };
  // น้ำไหลลงตามหลังคา ผ่านกันสาด แล้วหยดจากชายคา
  const m2=200,p2=new Float32Array(m2*6),d2=[]; for(let i=0;i<m2;i++) d2.push([r()*5.3-2.65,r(),.85+r()*.4]); const lw=lines(p2,.95,'#d9ebf7'), Lz=eave[0]-zr, at=k=>k<1?[zr+Lz*k*k*(1.6-.6*k),0]:[eave[0]+(k-1)*.12,Math.min(1,(k-1)*2.4)], wy=k=>{ const [z,f]=at(k); return [k<1?roofY(z)+.015:eave[1]-(eave[1]-.1)*f*f,z]; };
  // เครื่องสแกนหยดน้ำ: แปดลอนของชายคา = แปดโน้ต หยดร่วงตามแรงโน้มถ่วง แตะเส้นแล้วเรียก me.onhit ให้เสียงดังตอนนั้นเลย
  const S=STOPS.find(s=>s.id==='02').scan, NC=S.notes.length, zd=eave[0]+.05, rr=rnd(77), cx_=i=>-S.x+2*S.x*i/(NC-1), B=(c,o=1)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,toneMapped:false,depthWrite:false});
  const tex=(w,h,f)=>{ const q=document.createElement('canvas'); q.width=w; q.height=h; f(q.getContext('2d')); return new T.CanvasTexture(q); }, sp=(m,o={})=>{ const q=new T.Sprite(new T.SpriteMaterial({map:m,transparent:true,opacity:0,toneMapped:false,depthTest:false,depthWrite:false,...o})); q.visible=false; g.add(q); return q; };
  const ringT=tex(128,128,x=>{ x.strokeStyle='#fff'; x.lineWidth=5; x.beginPath(); x.arc(64,64,58,0,7); x.stroke(); }), glowT=tex(8,64,x=>{ const q=x.createLinearGradient(0,0,0,64); q.addColorStop(0,'rgba(190,220,255,0)'); q.addColorStop(.5,'rgba(215,233,255,.75)'); q.addColorStop(1,'rgba(190,220,255,0)'); x.fillStyle=q; x.fillRect(0,0,8,64); });
  const bar=new T.Mesh(new T.BoxGeometry(S.x*2+.7,.016,.016),B('#ffffff')), glow=new T.Mesh(new T.PlaneGeometry(S.x*2+.7,.3),new T.MeshBasicMaterial({map:glowT,transparent:true,toneMapped:false,depthWrite:false,side:T.DoubleSide})); g.add(bar,glow);
  const tags=S.notes.map(([q])=>{ const m=sp(tex(128,64,x=>{ x.fillStyle='#fff'; x.font='500 46px Inter,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(q,64,34); })); m.scale.set(.46,.23,1); return m; });
  const ND=48, dm=new T.InstancedMesh(new T.SphereGeometry(1,10,8),B('#eaf5ff',.95),ND), mm=new T.Matrix4(), dr=Array.from({length:ND},()=>({on:0})), rings=Array.from({length:16},()=>({m:sp(ringT),a:9})), nx=Array(NC).fill(0), hot=Array(NC).fill(9); dm.frustumCulled=false; g.add(dm); let la=99, ri=0, fl_=0;
  const scan=(o,age)=>{ const dt=age<la?0:Math.min(.08,age-la), on=o>.02&&age<S.len+3; if(age<la){ dr.forEach(q=>q.on=0); for(let i=0;i<NC;i++) nx[i]=.9+rr()*2.6; } la=age; bar.visible=glow.visible=dm.visible=on; if(!on){ rings.forEach(q=>q.m.visible=false); tags.forEach(q=>q.visible=false); return; }
    const L=me.line, dens=Math.min(1,.35+age/9)*(age>S.len-6?.35:1); for(let i=0;i<NC;i++) if(age>=nx[i]&&age<S.len-1.2){ const q=dr.find(q=>!q.on); if(q) Object.assign(q,{on:1,i,x:cx_(i)+(rr()-.5)*.09,y:eave[1]-.02,v:0,s:.7+rr()*.5}); nx[i]=age+Math.max(.32,(.75+rr()*1.5)*(1+.22*Math.sin(i*2.4))/dens); }
    fl_*=Math.exp(-dt*5); dr.forEach((q,k)=>{ if(q.on){ const y0=q.y; q.v+=2.6*dt; q.y-=q.v*dt; if(y0>L&&q.y<=L){ const v=Math.min(1,.45+q.v*.28)*q.s; me.onhit?.(q.i,v,q.x/S.x*.7); const c=rings[ri=(ri+1)%rings.length]; c.a=0; c.x=q.x; c.y=L; hot[q.i]=0; fl_=1; } if(q.y<.1) q.on=0; } const s=q.on?.03*q.s:0; mm.makeScale(s,s*(1.3+q.v*1.1||1),s); mm.setPosition(q.on?q.x:0,q.on?q.y:-9,zd); dm.setMatrixAt(k,mm); }); dm.instanceMatrix.needsUpdate=true;
    const f=Math.min(1,o*1.3); bar.position.set(0,L,zd); glow.position.set(0,L,zd-.01); bar.material.opacity=f; glow.material.opacity=f*(.45+.55*fl_);
    rings.forEach(c=>{ c.a+=dt; const k=c.a/1.1; c.m.visible=k<1; if(k<1){ c.m.position.set(c.x,c.y,zd+.02); c.m.scale.setScalar(.12+.62*(1-(1-k)**2)); c.m.material.opacity=(1-k)**1.5; } }); tags.forEach((m,i)=>{ hot[i]+=dt; const k=Math.max(0,1-hot[i]/1.2); m.visible=k>0; m.position.set(cx_(i),L-.24,zd+.03); m.material.opacity=k; }); };
  const me={line:S.y,z:zd,group:g,src,update(t,a,ev,o,age){ U.dim.value=1-.62*Math.min(1,o*1.1); scan(o,age); const w=Math.max(ev,o), k=Math.floor(n*w); for(let i=0;i<n;i++){ const q=d[i], z=q[2], fl=z<eave[0]&&z>zr-D&&Math.abs(q[0])<2.9?roofY(z):0, y=4-((q[1]+t*q[3])%4), on=i<k&&y>fl; p.set([q[0],on?y:-9,z,q[0]-.02,on?y+.15:-9,z],i*6); } lg.attributes.position.needsUpdate=true;
    const k2=Math.floor(m2*w); for(let i=0;i<m2;i++){ const q=d2[i], f=(t*q[2]*.46+q[1])%1, A=wy(f), B_=wy(Math.max(0,f-.085)); p2.set(i<k2?[q[0],A[0],A[1],q[0],B_[0],B_[1]]:[0,-9,0,0,-9,0],i*6); } lw.attributes.position.needsUpdate=true; },
    spots:[[0,2.25,.0,'หลังคาลาดยาว: ฝนไหลลงถึงกันสาด'],[.95,.6,.6,'ยุ้งข้าวชาวประมงที่กลายเป็นห้องสมุด']]}; return me; },
'03'(){ const g=new T.Group(), src=V(0,1.4,.9);
  part(g,b=>{ ground(b); b.box(0,0,-.2,2.5,3.3,2.2,'plaster#cdbd9b'); b.cyl(0,0,.9,.95,.95,3.3,'plaster#d4c6a6',8,Math.PI/8);
    for(let f=0;f<3;f++){ b.box(0,1.02+f*1.05,-.2,2.7,.12,2.4,C.stone); b.cyl(0,1.02+f*1.05,.9,1.08,1.08,.12,C.stone,8,Math.PI/8);
      const y=.25+f*1.05; for(const a of[-1,0,1]){ const an=a*Math.PI/4; b.win(Math.sin(an)*.88,y,.9+Math.cos(an)*.88,.36,.6,f?'wood#566b62':C.dark,C.white,an);} for(const s of[-1,1]) for(const z of[-.9,-.2,.4]) b.win(s*1.25,y,z,.32,.6,'wood#566b62',C.white,s*Math.PI/2); }
    b.box(0,3.3,-.2,2.5,.34,2.2,'plaster#d4c6a6'); b.cyl(0,3.3,.9,.95,.95,.55,'plaster#d4c6a6',8,Math.PI/8); b.box(0,3.85,1.0,.9,.28,.5,C.stone);
    b.box(-2.1,0,-.4,1.3,1.6,1.7,C.cream); b.roof(-2.1,1.6,-.4,1.5,.5,1.9,C.tile,C.tile2); b.box(2.1,0,-.4,1.2,1.3,1.6,'plaster#bda173'); b.roof(2.1,1.3,-.4,1.4,.5,1.8,C.tile,C.tile2);
    b.pers(1.4,1.9,C.deep,.45); b.pers(1.65,1.8,C.teal,.32); },src);
  const planes=[0,1,2].map(i=>{ const m=part(g,b=>{ const c='metal#565c58'; b.add(new T.CylinderGeometry(.1,.05,1.1,10),c,0,0,0,0,0,Math.PI/2); b.box(.1,-.02,0,.28,.04,1.7,c); b.box(-.5,-.02,0,.16,.03,.6,c); b.ball(.16,.09,0,.09,C.dark,.7); b.ball(.58,0,0,.07,C.grey); b.add(new T.CircleGeometry(.28,24),'glass#777777',.64,0,0,Math.PI/2); b.box(-.52,0,0,.18,.24,.03,c); b.cyl(.2,-.08,.42,.06,.06,.14,C.dark,8); b.cyl(.2,-.08,-.42,.06,.06,.14,C.dark,8); },src); m.scale.setScalar(.72); return m; });
  return {group:g,src,update(t,a,ev,o,age){ const k=(age-.15)/6; planes.forEach((m,i)=>{ m.children.forEach(c=>c.castShadow=false); m.visible=k<1; m.position.set(-8+16*k-(i?.9:0),4.5+(i===1?.25:0)+Math.sin(t*2+i)*.05,-1.0+(i-1)*1.25*(i?1:.0)); m.rotation.x=Math.sin(t+i)*.08; }); },spots:[[0,3.6,1.4,'ผ่านระเบิดมาได้ทั้งหลัง'],[0,1.6,1.8,'มุมอาคารโค้งรับสี่แยก']]}; },

'04'(){ const g=new T.Group(), src=V(1.95,2.9,-1);
  part(g,b=>{ ground(b); const R='zinc#8e1512',R2='zinc#8f1a19';
    b.box(-.5,0,-.4,3.2,1.5,2.5,R); b.box(-.5,1.9,-.4,2.2,.75,1.6,R); b.box(-.5,3.0,-.4,1.2,.4,.9,R);
    const slope=(y,w0,d0,w1,d1,h)=>{ const s=new T.CylinderGeometry(1,1,1,4,1); const p=s.attributes.position; for(let i=0;i<p.count;i++){ const top=p.getY(i)>0,X=p.getX(i),Z=p.getZ(i); const a=Math.atan2(Z,X)+Math.PI/4; const q=(Math.round(a/(Math.PI/2))+8)%4; const sx=[1,-1,-1,1][q],sz=[1,1,-1,-1][q]; const c=Math.hypot(X,Z)<.01; p.setXYZ(i,c?0:sx*(top?w1:w0)/2,top?h:0,c?0:sz*(top?d1:d0)/2);} b.add(s,'zinc#96211d',-.5,y,-.4); };
    slope(1.5,3.6,2.9,2.2,1.6,.42); slope(2.65,2.6,2.0,1.2,.9,.38); slope(3.4,1.5,1.2,.3,.2,.34);
    for(let i=0;i<4;i++) b.win(-1.25+i*.5,2.06,.42,.28,.3,C.dark,'zinc#5f100e'); for(let i=0;i<16;i++) b.box(-2.0+i*.2,0,.86,.02,1.5,.02,R2);
    b.box(-1.25,0,.86,.95,1.15,.03,C.dark); b.box(-1.52,0,.9,.44,1.17,.05,'wood#4a1a16'); b.box(-1.25,1.17,.9,1.7,.05,.06,C.grey); b.box(.35,.2,.88,.8,.8,.06,R2); b.box(-.5,1.2,.93,1.7,.26,.06,C.gold); for(let i=0;i<3;i++) b.box(-1+i*.5,1.25,.98,.2,.16,.03,C.deep);
    b.box(1.95,0,-1,.95,.35,.95,C.stone); b.cyl(1.95,.35,-1,.42,.24,2.75,C.brick,4,Math.PI/4); for(let i=0;i<9;i++){ const y=.6+i*.28,r=.425-.0655*(y-.35)*1; b.cyl(1.95,y,-1,r,r-.003,.03,'brick#8b4529',4,Math.PI/4);} b.cyl(1.95,3.1,-1,.3,.3,.12,C.stone,4,Math.PI/4);
    b.cyl(1.7,0,.9,.55,.55,.28,C.brick,20); b.cyl(1.7,.28,.9,.42,.42,.01,C.dark,20); for(let i=0;i<9;i++){ const a=i/9*6.283; b.add(new T.CylinderGeometry(.015,.015,.56,5),C.grey,1.7+Math.cos(a)*.2,.46,.9+Math.sin(a)*.2,-a,0,.85,0);} b.tree(-2.5,1.1,.7); b.pers(.4,1.6,C.ochre); },src);
  const sm=smoke(g,14), rd=STOPS.find(s=>s.id==='04').radar, sc=radarScore(rd), dg=new T.SphereGeometry(.042,16,12), dots=rd.pts.map(p=>{ const m=new T.Mesh(dg,new T.MeshBasicMaterial({color:'#ffb066',transparent:true,toneMapped:false})); m.position.set(p[0],p[1],p[2]); m.visible=false; g.add(m); return m; });
  return {group:g,src,update(t,a,ev,o,age){ const on=o>.01, run=age<rd.turn*rd.turns, k=run?Math.min(1,o*1.2):0; // แสงกวาดเดินตามนาฬิกาเดียวกับเสียง
    U.dim.value=1-.84*Math.min(1,o*1.1); U.swp.value.set(rd.c[0],rd.c[1],Math.PI-age/rd.turn*Math.PI*2,on?Math.max(k,.001):0); let best=null,bv=0; for(const q of sc){ const n=Math.min(rd.turns-1,Math.floor((age-q.at)/rd.turn)), d=n<0?99:age-q.at-n*rd.turn, h=on?Math.exp(-d*(q.pipe?1.1:2.2)):0, m=dots[q.i]; m.visible=on; m.material.opacity=Math.min(1,o)*(.7+.3*h); m.scale.setScalar(1+1.9*h); m.material.color.setRGB(1,.55+.4*h,.25+.6*h); if(h>bv){ bv=h; best=m; } } if(best) U.hit.value.set(best.position.x,best.position.y,best.position.z+.12,bv); else U.hit.value.w=0;
    sm.forEach((m,i)=>{ const k=((t*.16+i/14)%1), s=(.7+1.1*Math.max(ev,o))*(.4+k*1.7); m.position.set(1.95+Math.sin(k*5+i)*.16*k+k*.7,3.25+k*1.9,-1); m.scale.setScalar(s); m.material.opacity=.6*Math.min(1,k*9)*(1-k)*Math.min(1,o*1.6); m.visible=o>.01; }); },spots:[[1.95,2.4,-.75,'ปล่องไฟ: ท่อออร์แกนของเมือง'],[1.7,.4,1.0,'ปากเตาเผาแกลบ'],[-.5,2.3,.6,'หลังคาซ้อนชั้น ผนังสังกะสี']]}; },

'05'(){ const g=new T.Group(), src=V(.4,.1,.6);
  part(g,b=>{ b.base=1; b.box(0,-.16,.1,6.7,.14,5.7,'plain#3c4a49'); b.box(0,-.03,.1,6.7,.012,5.7,C.lake); { const q=new T.PlaneGeometry(6.7,1.7,90,26); q.rotateX(-Math.PI/2); const p=q.attributes.position; for(let i=0;i<p.count;i++){ const X=p.getX(i),Z=p.getZ(i),e=Math.max(0,1-(Z/.85)**2)*Math.min(1,(3.35-Math.abs(X))*1.6); let h=.55+.32*Math.sin(X*1.5+.6)+.2*Math.sin(X*3.1+Z*2)+.1*Math.sin(X*7.3+Z*5)+.05*Math.sin(X*15+Z*11)+.03*Math.sin(X*29-Z*23); p.setY(i,Math.max(-.05,h*1.15*Math.pow(e,.8)-.05)); } q.computeVertexNormals(); b.add(q,'leaf#66734f',0,0,-1.9,0,0,0,1); } 
    b.box(-1.7,.28,1.2,2.2,.08,.8,C.wood); for(let i=0;i<9;i++) b.box(-2.7+i*.25,.36,1.2,.03,.01,.8,'wood#54392a'); for(const x of[-2.6,-1.7,-.8]) for(const z of[.85,1.55]) b.cyl(x,-.1,z,.05,.05,.75,'wood#54392a',7);
    b.pers(-1,1.1,C.red,.45,.36); b.pers(-1.25,1.3,C.red,.42,.36); b.box(-2.3,.36,1.05,.5,.45,.4,C.cream); b.gable(-2.3,.81,1.05,.62,.22,.55,C.tile); },src);
  const boat=part(g,b=>{ const s=new T.Shape(); s.moveTo(-.95,.42);s.quadraticCurveTo(-.7,-.02,-.4,0);s.lineTo(.5,0);s.quadraticCurveTo(.95,.05,1.15,.62);s.lineTo(.7,.34);s.lineTo(-.6,.3);s.closePath(); const q=new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:true,bevelSize:.06,bevelThickness:.08,bevelSegments:1,curveSegments:6}); q.translate(0,0,-.25); b.add(q,'wood#3b6078',0,0,0); b.box(-.35,.3,0,.6,.45,.42,C.white); b.box(-.35,.75,0,.72,.06,.52,C.red); b.cyl(.25,.3,0,.025,.02,1.25,C.wood,6); b.box(-.35,.45,.22,.4,.16,.02,C.dark); },src); boat.position.set(-1.3,-.03,2.25); boat.scale.setScalar(.8);
  const lion=part(g,b=>{ const c=C.bronze,c2='bronze#7b5c2c',c3='bronze#9a7a42'; b.cyl(0,-.2,0,.66,.42,1.05,c,16); b.ball(0,.55,.36,.34,c3,1.15);
    for(let r=0;r<4;r++) for(let i=0;i<15+r*2;i++){ const n=15+r*2,a=i/n*6.283+r*.22,R=.6+r*.085; b.ball(Math.cos(a)*R,1.27+Math.sin(a)*R*1.02,.24-r*.16,.115+.012*r,r%2?c:c2,1); b.ball(Math.cos(a)*R,1.27+Math.sin(a)*R*1.02,.335-r*.15,.055,c3); }
    b.ball(0,1.28,.08,.55,c,.95); b.ball(-.12,1.08,.62,.2,c3,.8); b.ball(.12,1.08,.62,.2,c3,.8); b.ball(0,1.28,.55,.2,c,1); b.ball(0,.91,.6,.17,'bronze#2c2316',.42); b.ball(0,.83,.56,.17,c3,.45); for(const s of[-1,1]){ b.cyl(s*.34,1.72,.18,.16,.05,.3,c,16); b.ball(s*.34,1.86,.27,.07,'bronze#2c2316',1.2); }; for(const s of[-1,1]) b.add(new T.ConeGeometry(.045,.16,5),c3,s*.15,.98,.68,0,Math.PI,0,0); b.ball(0,1.24,.78,.13,c,.62);
    for(const s of[-1,1]){ b.ball(s*.25,1.42,.5,.085,c3,.8); b.ball(s*.25,1.42,.565,.04,'bronze#2c2316'); b.add(new T.TorusGeometry(.14,.045,10,18,2.3),c2,s*.25,1.42,.5,0,0,s>0?.75:.1,1); b.add(new T.ConeGeometry(.12,.3,5),c,s*.4,1.8,.1,0,0,-s*.4,0); b.cyl(s*.46,-.2,.5,.2,.15,.7,c,10); b.ball(s*.46,.5,.6,.21,c3,.7); for(let k=-1;k<2;k++) b.ball(s*.46+k*.1,.46,.78,.05,'bronze#2c2316');} b.ball(0,1.9,0,.2,c2,.8); b.ball(0,2.08,0,.13,c); b.ball(0,2.22,0,.07,c3); },src); lion.position.set(.75,-1.9,-.25); lion.scale.setScalar(1.12); lion.rotation.y=-.1;
  const cover=lion; 
  return {group:g,src,update(t,a,ev,o){ const k=T.MathUtils.smootherstep(o,0,1); cover.visible=o>.02; cover.position.y=-2.1*(1-k)+.02*Math.sin(t*1.4); cover.scale.setScalar(1.12*Math.min(1,.3+k)); cover.rotation.y=-.15+Math.sin(t*.5)*.2; boat.position.y=.0+Math.sin(t*1.3)*.035; boat.rotation.z=Math.sin(t*1.1)*.04; },spots:[[-1.7,.5,1.2,'ท่าไม้ จุดที่เรือกับเมืองแตะกัน'],[0,1.0,-2,'แนวเขาฝั่งหัวเขาแดง']]}; },

'06'(){ const g=new T.Group(), src=V(1.5,.3,1.35);
  part(g,b=>{ ground(b); b.box(-1.5,0,-.7,1.7,3.4,1.7,C.white); for(let f=0;f<4;f++){ b.box(-1.5,.78+f*.85,-.7,1.84,.07,1.84,C.stone); for(let i=0;i<3;i++) b.arch(-2.02+i*.52,.18+f*.85,.17,.3,.5,'glass#26302f'); } for(let i=0;i<5;i++) b.box(-2.15+i*.32,3.4,.05,.12,.24,.1,C.white); b.box(-1.5,3.4,-1.5,1.7,.24,.1,C.white);
    b.box(.95,0,-.7,2.9,.95,1.7,C.brick); b.box(.95,.95,-.7,2.9,.85,1.75,C.wood); for(let i=0;i<5;i++) b.win(-.2+i*.58,1.1,.18,.32,.45,C.dark,'wood#54392a'); for(let i=0;i<3;i++) b.arch(-.05+i*.85,0,.17,.46,.78,C.dark); b.roof(.95,1.8,-.7,3.15,.68,2.15,C.tile,C.tile2,{up:.12});
    b.cyl(1.5,0,1.35,.52,.5,.52,C.brick,18); for(let i=0;i<3;i++) b.cyl(1.5,.1+i*.15,1.35,.525,.525,.02,'brick#8b4529',18); b.cyl(1.5,.52,1.35,.54,.54,.05,'brick#8b4529',18); b.cyl(1.5,.571,1.35,.4,.4,.005,'water#1a2c2d',18);
    for(const x of[.4,2.45]){ b.cyl(x,0,1.7,.16,.2,.28,C.tile,10); b.ball(x,.48,1.7,.24,C.green);} b.pers(.75,1.9,C.teal,.5); },src);
  const rings=ring(g,4,[1.5,.577,1.35]);
  const stone=new T.Mesh(new T.IcosahedronGeometry(.09,0),new T.MeshStandardMaterial({color:'#4a4640',roughness:.9})); g.add(stone);
  return {group:g,src,update(t,a,ev,o,age){ stone.visible=age<.45; stone.position.set(1.5,.6+Math.max(0,1.6*(1-(age/.45)**2)),1.35); rings.forEach((m,i)=>{ const k=age<9?(age-.45-i*.4)/1.7:-1, on=k>0&&k<1; m.visible=on; if(on){ m.scale.set(.05+k*.33,.05+k*.33,.35); m.material.opacity=(1-k)*.8; } }); },spots:[[1.5,.9,1.35,'บ่อน้ำกลางบ้าน'],[-1.5,2.7,.3,'ตึกขาวแบบตะวันตก'],[1.4,1.6,.3,'เรือนไม้แบบจีน']]}; },

'07'(){ const g=new T.Group(), src=V(.2,1.9,0);
  part(g,b=>{ ground(b); const w=C.white, bl='plaster#8fa6ac'; b.box(-.5,0,-.3,3.4,1.15,2.2,w); for(let i=0;i<6;i++) b.arch(-1.92+i*.57,.08,.83,.4,.85,bl); b.box(-.5,1.15,-.3,3.6,.1,2.4,C.stone);
    b.roof(-.5,1.25,-.3,3.3,.42,2.2,C.tile,C.tile2,{hip:.25}); b.box(-.5,1.5,-.3,1.8,.45,1.1,w); b.roof(-.5,1.95,-.3,2.1,.45,1.35,C.tile,C.tile2,{hip:.3});
    b.box(-2.3,0,-.9,.9,1.9,.9,w); b.cyl(-2.3,1.9,-.9,.36,.36,.22,w,12); b.ball(-2.3,2.15,-.9,.38,C.gold,1.05); b.cyl(-2.3,2.5,-.9,.03,.004,.35,C.gold,9);
    b.box(1.85,0,.5,.85,.5,.85,w); b.cyl(1.85,.5,.5,.36,.29,2.3,w,8); for(const y of[1.1,1.75,2.35]) b.cyl(1.85,y,.5,.38,.38,.07,bl,8); b.cyl(1.85,2.8,.5,.46,.46,.1,C.stone,8); for(let i=0;i<8;i++){ const a=i/8*6.283; b.cyl(1.85+Math.cos(a)*.27,2.9,.5+Math.sin(a)*.27,.035,.035,.42,w,6);} b.cyl(1.85,3.32,.5,.36,.36,.07,C.stone,8); b.ball(1.85,3.45,.5,.31,C.gold,1.15); b.cyl(1.85,3.75,.5,.03,0,.32,C.gold,6);
    b.pers(.2,1.5,C.teal,.42); b.pers(.5,1.6,C.ochre,.42); b.tree(-2.4,1.2,.7); },src);
  const rays=[...Array(5)].map((_,i)=>{ const q=new T.ConeGeometry(.32,4.6,4,1,true); q.translate(0,-2.3,0); const m=new T.Mesh(q,new T.MeshBasicMaterial({color:'#ffe9bd',transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})); m.position.set(-3.2,4.6,1.2); m.rotation.z=.55+i*.2; m.rotation.y=-.2+i*.1; g.add(m); return m; });
  return {group:g,src,update(t,a,ev,o){ rays.forEach((m,i)=>m.material.opacity=(.0+.10*o)*(.7+.3*Math.sin(t*.7+i))); },spots:[[-.5,2.3,.2,'หลังคาทรงไทยบนมัสยิด'],[1.85,2.95,.9,'หออะซาน'],[-2.3,2.4,-.5,'โดมทอง']]}; },

'08'(){ const g=new T.Group(), src=V(0,1.1,.9);
  part(g,b=>{ ground(b); b.box(0,0,-1.2,4.6,.18,1.9,C.stone); b.box(0,.18,-1.3,4.2,1.25,1.5,C.red); b.box(0,.18,-.53,.85,1.05,.05,C.dark); for(const s of[-1,1]){ b.cyl(s*1.4,.75,-.53,.3,.3,.02,C.gold,16); for(const x of[.65,1.95]) b.cyl(s*x,.18,-.42,.08,.08,1.25,C.gold,10);} b.box(0,1.2,-.5,1.3,.26,.05,C.gold);
    b.roof(0,1.45,-1.2,4.8,.75,2.1,'tile#2f5a50','tile#27514a',{up:.5}); b.roof(0,2.0,-1.2,2.6,.6,1.3,'tile#2f5a50','tile#27514a',{up:.4}); for(const s of[-1,1]){ b.ball(s*.55,2.95,-1.2,.14,C.gold); b.cyl(s*.55,2.7,-1.2,.05,.09,.25,C.gold,6);} b.ball(0,3.0,-1.2,.13,C.red); b.cyl(0,2.55,-1.2,.06,.03,.36,C.gold,9);
    b.box(-1.9,0,1.35,1.5,.45,1.1,C.wood); b.box(-1.9,.45,.88,1.5,1.35,.05,'plain#4b1014'); for(let i=0;i<13;i++) b.cyl(-2.6+i*.117,.45,.93,.045,.045,1.3,'plain#5e1217',10); for(const s of[-1,1]) b.box(-1.9+s*.72,.45,1.35,.08,1.35,1.0,C.gold); b.box(-1.9,1.75,1.35,1.7,.26,1.2,C.red); b.box(-1.9,1.8,1.97,1.2,.16,.04,C.gold); 
    for(const x of[-.5,.1,.7,1.3]) for(const z of[1.7,2.2]) b.pers(x,z,[C.teal,C.ochre,C.deep,C.white][(x*10+z*10|0)%4]||C.teal,.4); },src);
  const act=[0,1].map(i=>{ const m=part(g,b=>{ b.cyl(0,0,0,.17,.07,.5,i?C.cloth:C.gold,10); b.ball(0,.57,0,.075,'plain#e7d9c8',1.15); b.cyl(0,.68,0,.13,.02,.12,i?C.gold:C.teal,8); for(const s of[-1,1]) b.add(new T.CylinderGeometry(.01,.01,.5,4),C.gold,s*.14,.86,0,0,0,-s*.5,0); b.box(0,.33,0,.55,.07,.07,i?C.red:C.gold); },src); m.position.set(-2.15+i*.5,.45,1.45); return m; });
  const lan=[...Array(12)].map((_,i)=>{ const m=part(g,b=>{ b.ball(0,0,0,.13,C.lantern,.85); b.box(0,.1,0,.1,.03,.1,C.gold); b.box(0,-.2,0,.03,.12,.03,C.gold); },src); const r=i<6?0:1; m.position.set(-2.4+(i%6)*.96,2.3-Math.sin((i%6)/5*3.14)*.35,.1+r*1.6); return m; });
  return {group:g,src,update(t,a,ev,o){ act.forEach((m,i)=>{ m.rotation.y=Math.sin(t*(1.5+i)+i)*1.4*o; m.position.y=.45+Math.abs(Math.sin(t*4+i))*.1*o; }); lan.forEach((m,i)=>{ m.rotation.z=Math.sin(t*1.6+i)*.12*(1+2*ev); m.scale.setScalar(1+a*.25); }); },spots:[[-1.9,1.95,1.9,'เวทีงิ้ว'],[0,2.6,-1,'หลังคาศาลเจ้าแบบจีน'],[0,.9,-.4,'ห้องประดิษฐานหลักเมือง']]}; },

'0X'(){ const g=new T.Group(), src=V(0,1.5,1);
  part(g,b=>{ ground(b); b.box(0,0,-.5,3.8,2.1,2.8,'wood#94755a'); for(let i=0;i<20;i++) b.box(-1.85+i*.195,0,.905,.025,2.1,.02,'wood#7c6048'); b.gable(0,2.1,-.5,3.05,1.15,4.15,'zinc#8d8a86',Math.PI/2);
    const s=new T.Shape(); s.moveTo(-1.9,0);s.lineTo(1.9,0);s.lineTo(0,1.05);s.closePath(); b.add(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),'wood#94755a',0,2.1,1.02);
    b.box(0,1.95,1.06,3.7,.32,.1,C.deep); for(let i=0;i<8;i++) b.box(-1.4+i*.4,2.03,1.13,.2,.16,.03,C.gold); b.box(0,.95,1.35,3.8,.06,.9,'zinc#9a2420'); for(let i=0;i<5;i++) b.cyl(-1.8+i*.9,0,1.75,.035,.035,.95,C.wood,6);
    b.box(0,0,.93,1.1,.85,.05,C.dark); for(const q of[-1.3,1.3]){ b.box(q,.15,.93,.8,.65,.05,C.cream);} b.box(1.25,0,1.9,.5,.5,.35,C.wood); b.pers(1.25,2.2,C.teal); b.pers(-.4,2.1,C.red); b.pers(-.75,2.3,C.ochre); },src);
  const scr=[C.ochre,C.teal,'plain#b24a56'].map((c,i)=>{ const m=part(g,b=>{ b.box(0,0,0,.95,.72,.05,C.white); b.box(0,.04,.03,.87,.64,.03,c); const F=(x,y,rx,ry,k)=>{ const q=new T.SphereGeometry(1,20,14); q.scale(rx,ry,.012); b.add(q,k,x,y,.066,0,0,0,1); }; F(-.18,.22,.17,.2,i===1?C.ochre:C.deep); F(-.18,.46,.085,.105,'plain#c79370'); F(-.18,.53,.1,.07,C.fig); F(.2,.18,.15,.17,C.white); F(.2,.38,.075,.095,'plain#b98360'); F(.2,.43,.095,.09,C.fig); b.box(0,.05,.055,.7,.055,.012,C.cloth); },src); m.position.set(-1.15+i*1.15,1.12,1.1); return m; });
  const beam=new T.Mesh((()=>{const q=new T.ConeGeometry(.95,2.8,4,1,true);q.rotateY(Math.PI/4);q.translate(0,-1.4,0);return q})(),new T.MeshBasicMaterial({color:'#fff4d2',transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})); beam.position.set(0,2.6,3.0); beam.rotation.x=.98; g.add(beam);
  return {group:g,src,update(t,a,ev,o){ scr.forEach((m,i)=>{ m.rotation.y=o*(((t*.35+i*.33)%1)<.18?((t*.35+i*.33)%1)/.18*6.283:0); m.scale.setScalar(1+a*.08); }); beam.material.opacity=o*(.16+.05*Math.sin(t*38)); },spots:[[0,2.3,1.2,'ป้ายโรงหนัง'],[1.15,1.5,1.3,'ใบปิดวาดมือ'],[-1.7,1,1,'อาคารไม้ทั้งหลัง']]}; },

'09'(){ const g=new T.Group(), src=V(0,.9,.8);
  part(g,b=>{ ground(b); const cs=[C.ochre,'plaster#a9b8ab',C.plaster]; [-2,0,2].forEach((x,i)=>{ b.box(x,0,-1.4,1.94,2.5,1.4,cs[i]); b.box(x,1.28,-.66,2,.1,.16,C.white); b.box(x,2.5,-.72,2,.16,.2,C.white); b.box(x,2.66,-.75,1.1,.26,.12,cs[i]); for(let k=0;k<3;k++){ b.arch(x-.58+k*.58,1.48,-.68,.36,.8,i===1?C.wood:C.teal); } if(i!==1){ b.box(x,0,-.68,1.5,1.05,.05,i?C.wood:C.dark);} });
    b.box(0,0,-.72,1.7,1.2,.06,'wood#54392a'); b.box(0,.94,-.62,1.1,.24,.05,C.deep); for(let i=0;i<2;i++) b.box(-.2+i*.4,.99,-.58,.18,.14,.03,C.gold); b.box(0,1.2,-.2,2,.06,1.0,C.tile); for(const s of[-1,1]) b.cyl(s*.95,0,.25,.03,.03,1.2,C.wood,6);
    for(let i=0;i<8;i++) for(let j=0;j<5;j++) b.box(-1.05+i*.3,.0,-.35+j*.3,.3,.02,.3,(i+j)%2?'plaster#e2ded4':'plaster#7c2a22');
    for(const [x,z,c] of[[-1.7,1.3,C.white],[.05,1.55,C.white],[1.75,1.2,C.white]]){ b.cyl(x,.02,z,.05,.05,.48,C.wood,8); b.cyl(x,.5,z,.42,.42,.035,'plain#dcd9d2',20); b.cyl(x+.12,.55,z,.03,.045,.07,'plain#f1efe9',10); b.cyl(x-.15,.55,z+.12,.03,.045,.07,'plain#f1efe9',10); for(let k=0;k<3;k++){ const a=k*2.1+x; b.pers(x+Math.cos(a)*.68,z+Math.sin(a)*.62,[C.ochre,C.teal,C.red][k],.5);} } },src);
  const st=smoke(g,9,'#ffffff'); st.forEach((m,i)=>m.userData=[[-1.6,1.3],[.15,1.55],[1.85,1.2]][i%3]);
  return {group:g,src,update(t,a,ev,o){ st.forEach((m,i)=>{ const k=((t*.22+i/9)%1),u=m.userData; m.position.set(u[0]+Math.sin(k*7+i)*.12,.7+k*(.8+o),u[1]); m.scale.setScalar(.18+k*(.4+.5*o)); m.material.opacity=Math.min(1,k*6)*(1-k)*.95*o; m.visible=o>.01; }); },spots:[[0,1.15,-.4,'ป้ายร้านอักษรจีน'],[.05,.8,1.55,'โต๊ะเดียว สามสำเนียง'],[2,2.2,-.6,'ตึกแถวช่องหน้าต่างโค้ง']]}; },

'10'(){ const g=new T.Group(), src=V(1.95,1.25,1.1);
  part(g,b=>{ ground(b); b.box(-.4,0,-.5,4,.2,2.6,C.stone); b.box(-.4,.2,-.5,3.7,.14,2.3,C.white); b.box(-.4,.34,-.6,2.9,1.35,1.5,C.white); for(let i=0;i<7;i++) for(const z of[.5,-1.55]) b.box(-2.02+i*.54,.34,z,.13,1.4,.13,C.white);
    for(let i=0;i<4;i++){ b.box(-1.45+i*.7,.5,.16,.34,.72,.05,C.gold); b.box(-1.45+i*.7,.54,.19,.22,.56,.05,C.deep); b.add(new T.ConeGeometry(.24,.32,4),C.gold,-1.45+i*.7,1.36,.17,Math.PI/4); }
    b.roof(-.4,1.72,-.5,4.2,.62,2.9,C.tile,C.tile2,{curve:1.2}); b.roof(-.4,2.12,-.5,3.7,.95,1.75,C.tile,'tile#46554a',{curve:1.2}); b.roof(-.4,2.5,-.5,2.7,.9,1.35,C.tile,'tile#46554a',{curve:1.2});
    for(const s of[-1,1]) for(const [w,y] of[[1.85,3.05],[1.35,3.38]]) b.add(new T.ConeGeometry(.07,.55,5),C.gold,-.4+s*w,y+.2,-.5,0,0,-s*.35,0);
    for(const s of[-1,1]) for(const z of[.85,1.35]) b.cyl(1.95+s*.5,0,1.1+(z-1.1),.05,.05,1.75,C.wood,8); b.box(1.95,1.7,1.1,1.3,.1,.8,C.wood); b.roof(1.95,1.8,1.1,1.55,.55,1.1,C.tile,C.tile2,{curve:1.3,up:.1}); b.tree(-2.6,1.4,.9); b.tree(2.5,-1.1,1); b.pers(1.2,1.8,C.ochre,.5); },src);
  const bell=part(g,b=>{ b.cyl(0,-.75,0,.3,.17,.58,C.bronze,18); b.ball(0,-.17,0,.17,C.bronze,.7); b.cyl(0,-.78,0,.32,.32,.05,C.bronze,18); b.cyl(0,-.1,0,.02,.02,.14,C.dark,6); },src); bell.position.set(1.95,1.68,1.1);
  return {group:g,src,update(t,a,ev,o,age){ bell.rotation.z=Math.sin(t*3.2)*(.05+.4*ev); },spots:[[1.95,1.2,1.5,'ระฆัง: เสียงสุดท้ายของทาง'],[-.4,2.9,0,'หลังคาซ้อนชั้นแบบช่างหลวง'],[-.75,1.1,.4,'ซุ้มหน้าต่าง']]}; }
};

// แสงและฉากหลังร่วม
function light(scene,r,{size=2048}={}){ r.outputEncoding=T.sRGBEncoding; r.toneMapping=T.LinearToneMapping; r.toneMappingExposure=1; r.shadowMap.enabled=true; r.shadowMap.type=T.PCFSoftShadowMap;
  if(!r.userEnv){ const e=new T.Scene(), sky=new T.Mesh(new T.SphereGeometry(20,32,16),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.95,.95,.96),vec3(.42,.55,.78),smoothstep(0.,.75,h));c=mix(vec3(.36,.33,.30),c,smoothstep(-.08,.04,h));float s=max(0.,dot(p,normalize(vec3(-.6,.75,.62))));c+=vec3(9.,7.6,5.6)*pow(s,260.)+vec3(.9,.75,.55)*pow(s,10.);gl_FragColor=vec4(c,1.);}'})); e.add(sky); const pm=new T.PMREMGenerator(r); r.userEnv=pm.fromScene(e,.015).texture; }
  scene.environment=r.userEnv; const s=new T.DirectionalLight('#fff1dc',.98); s.position.set(-5.4,8.2,6.4); s.castShadow=true; s.shadow.mapSize.set(size,size); Object.assign(s.shadow.camera,{left:-4.8,right:4.8,top:4.8,bottom:-4.8,near:1,far:26}); s.shadow.bias=-.0006; s.shadow.normalBias=.012; s.shadow.radius=5; return s; }
function loadAO(k,m){ return fetch('ao/'+k+'.bin').then(r=>r.ok?r.arrayBuffer():0).then(b=>{ if(!b) return; const a=new Uint8Array(b); let o=0; const base=m.group.children.find(g=>g.userData.base); if(!base||base.children.reduce((s,c)=>s+c.geometry.attributes.ao.count,0)!==a.length) return; for(const c of base.children){ const t=c.geometry.attributes.ao; t.array.set(a.subarray(o,o+t.count)); t.needsUpdate=true; o+=t.count; } }).catch(()=>{}); }
const X={}; for(const k in S) X[k]=()=>S[k]();
window.SCENES=X; window.SCENE_U=U; window.HIST_N=HN; window.sceneLight=light; window.sceneAO=loadAO;
})();
