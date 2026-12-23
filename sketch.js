// วาดฉาก 3 มิติเป็นสมุดสเกต: เส้นดินสอจากรอยหักของรูปทรง สีน้ำบาง ๆ และเส้นแรเงาในส่วนมืด
// ใช้แทน R.render() ได้ทันที: Sketch.render(R, scene, camera, {bg:'#f3ead6'|null, line:1, t:วินาที})
window.Sketch=(()=>{
const T=THREE, bag=new WeakMap(); let noise;
function grain(){ if(noise) return noise; const n=256, d=new Uint8Array(n*n*4), g=[8,32,128].map(k=>[k,Float32Array.from({length:k*k},(_,i)=>{ const s=Math.sin(i*127.1+k*311.7)*43758.5453; return s-Math.floor(s); })]);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) for(let c=0;c<3;c++){ const [k,v]=g[c], X=x/n*k, Y=y/n*k, i=X|0, j=Y|0, f=(X-i)**2*(3-2*(X-i)), h=(Y-j)**2*(3-2*(Y-j)), a=(p,q)=>v[(q%k)*k+p%k]; d[(y*n+x)*4+c]=255*((a(i,j)*(1-f)+a(i+1,j)*f)*(1-h)+(a(i,j+1)*(1-f)+a(i+1,j+1)*f)*h); }
  noise=new T.DataTexture(d,n,n); noise.wrapS=noise.wrapT=T.RepeatWrapping; noise.minFilter=noise.magFilter=T.LinearFilter; noise.needsUpdate=true; return noise; }
const FS=`precision highp float; uniform sampler2D col,dep,gr; uniform vec2 px; uniform vec4 cam; uniform vec3 bg; uniform float line,ex,solidBg,seed,wash,hat; varying vec2 v;
float D(vec2 p){ return texture2D(dep,p).r; }
float edge(vec2 p,float s){ s=max(1.,floor(s+.5)); p=(floor(p/px)+.5)*px; vec2 o=px*s; float c=D(p),l=D(p-vec2(o.x,0.)),r=D(p+vec2(o.x,0.)),u=D(p+vec2(0.,o.y)),d=D(p-vec2(0.,o.y));
  float k=max(abs(l+r-2.*c),abs(u+d-2.*c)); float w=cam.z>.5?max(1e-7,cam.x-max(c,min(min(l,r),min(u,d)))):cam.w; return k/(w*cam.y*s); }
void main(){ vec2 f=gl_FragCoord.xy/line; vec4 n=texture2D(gr,f/520.+seed*.37), m=texture2D(gr,f/300.+vec2(.31,.77)+seed*.61); vec4 q=texture2D(gr,f/256.);
  vec2 j=(vec2(n.y,m.y)-.5)*2.6*line*px, j2=(vec2(m.y,n.x)-.5)*5.5*line*px;
  float e=edge(v+j,.8*line), e2=edge(v+j2,.8*line);
  vec4 c=texture2D(col,v+j*.6); float a=c.a; vec3 r=a>.001?c.rgb/a:vec3(0.); r=pow(clamp(r*ex,0.,1.),vec3(1./2.2)); if(solidBg>.5) a=1.;
  float solid=smoothstep(.55,.95,a), L=dot(r,vec3(.3,.59,.11));
  vec3 g=vec3(L); r=mix(g,r,.88)*vec3(1.,.97,.9); float pig=.66+.42*smoothstep(.15,.7,q.x*.5+m.x*.5)+.12*(q.z-.5); vec3 paper=mix(vec3(.957,.918,.843),vec3(.985,.957,.900),q.y)-(.5-q.z)*.03;
  vec3 w=paper*mix(vec3(1.),clamp(r*1.1+.1,0.,1.06),clamp(wash*pig,0.,1.));
  float dk=1.-mix(L,max(r.r,max(r.g,r.b)),.45), h1=(f.x+f.y)*.7071+(n.x-.5)*7., h2=(f.x*.93-f.y*.37)+(m.x-.5)*7.; // แรเงาสองทิศ
  float s1=smoothstep(.62,.9,abs(fract(h1/5.6)*2.-1.)+(dk-.62)*.7), s2=smoothstep(.66,.92,abs(fract(h2/5.)*2.-1.)+(dk-.8)*.8);
  float ink=hat*(smoothstep(.34,.62,dk)*s1*.42+smoothstep(.6,.84,dk)*s2*.4)*(.55+.75*q.z);
  float sh=(1.-solid)*smoothstep(.03,.3,a); float k=mix(sh*(s1*.42+.08),ink,solid);
  float st=.6+.6*q.z; k=max(k,(smoothstep(.45,1.5,e)*.46+smoothstep(4.,14.,e)*.42)*st); k=max(k,(smoothstep(.8,2.4,e2)*.2+smoothstep(5.,18.,e2)*.22)*st);
  k=clamp(k,0.,.92); vec3 o=mix(vec3(0.),w,solid); float A=solid; vec3 pencil=vec3(.155,.14,.125); o=o*(1.-k)+pencil*k; A=A+(1.-A)*k; gl_FragColor=vec4(o,A); }`;
function get(R){ let b=bag.get(R); if(b!==undefined) return b; b=null; try{ if(R.capabilities.isWebGL2&&(R.extensions.has('EXT_color_buffer_half_float')||R.extensions.has('EXT_color_buffer_float'))){
    const u={col:{value:null},dep:{value:null},gr:{value:grain()},px:{value:new T.Vector2()},cam:{value:new T.Vector4()},bg:{value:new T.Color()},line:{value:1},ex:{value:1},solidBg:{value:0},seed:{value:0},wash:{value:.92},hat:{value:1}};
    const m=new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false}), s=new T.Scene(), q=new T.Mesh(new T.PlaneGeometry(2,2),m); q.frustumCulled=false; s.add(q); b={u,s,c:new T.Camera(),w:0,h:0,rt:null}; } }catch(e){ console.warn(e); } bag.set(R,b); return b; }
const size=new T.Vector2();
function render(R,S,C,o={}){ const b=get(R); if(!b||Sketch.off){ R.setRenderTarget(null); R.render(S,C); return; } R.getDrawingBufferSize(size); const w=size.x,h=size.y;
  if(!b.rt||b.w!==w||b.h!==h){ b.rt?.depthTexture?.dispose(); b.rt?.dispose(); const d=new T.DepthTexture(w,h,T.UnsignedIntType); b.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:o.samples??4,depthTexture:d,stencilBuffer:false}); b.w=w; b.h=h; }
  R.setRenderTarget(b.rt); R.clear(); R.render(S,C); R.setRenderTarget(null); const u=b.u, p=C.isPerspectiveCamera, near=C.near, far=C.far; u.col.value=b.rt.texture; u.dep.value=b.rt.depthTexture; u.px.value.set(1/w,1/h); u.line.value=(o.line||1)*Math.max(1,R.getPixelRatio()); u.ex.value=R.toneMappingExposure||1; u.solidBg.value=o.bg?1:0; u.wash.value=o.wash??.92; u.hat.value=o.hatch??1; u.seed.value=o.t?(Math.floor(o.t*4)%7)*.143:0;
  u.cam.value.set(p?far/(far-near):1,p?2*Math.tan(C.fov*Math.PI/360)/h/(C.view?.enabled?C.view.fullHeight/C.view.height:1):1,p?1:0,o.flat||1e-3); R.render(b.s,b.c); }
return {render,off:false}; })();
