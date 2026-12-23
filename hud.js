// ภาพหัวหน้าแรก: เครื่องอัดเสียงกับประตูเมืองสงขลา วาดเป็นลายเส้น HUD ด้วยโค้ด จัดวางใหม่ตามสัดส่วนจอ
// ข้อมูลในภาพเป็นค่าจริงของจุดที่ 01 (รูปคลื่นเพลงจาก PEAKS และเวลาสะท้อนจาก data.js)
function makeHUD(box,{calm}){
const s=STOPS[0], pk=PEAKS[s.id], f=v=>+v.toFixed(1), rnd=i=>{ const q=Math.sin(i*91.7+4.1)*43758.5453; return q-Math.floor(q); };
const p=(d,c='')=>`<path d="${d}"${c?` class="${c}"`:''}/>`, r=(x,y,w,h,q=0,c='')=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${q}"${c?` class="${c}"`:''}/>`, c=(x,y,q,k='')=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}"${k?` class="${k}"`:''}/>`, both=g=>g+`<g transform="scale(-1 1)">${g}</g>`;
const flower=(x,y,q)=>[[0,-1],[1,0],[0,1],[-1,0]].map(([a,b])=>c(x+a*q*.42,y+b*q*.42,q*.42,'n')).join('')+c(x,y,q*.2,'n');
// ---- ประตูเมือง: กึ่งกลางที่ 0 พื้นที่ y=0
function gate(){ let o='';
  // ราวลูกกรงและเสา
  let a=r(196,-104,170,12)+r(196,-54,170,12)+r(196,-92,170,38); for(let i=0;i<4;i++) a+=r(200+i*42,-88,34,30,2,'n')+flower(217+i*42,-73,13); a+=r(366,-116,22,74)+r(362,-124,30,8)+c(377,-133,9)+p('M196-42V0H392M196-42H392','n');
  // กำแพงโค้งก้นหอยสองข้างและซุ้มเล็ก
  a+=p('M96-268C98-222 128-214 142-190C156-164 138-150 160-142C182-134 190-128 196-112V-40H96Z')+p('M103-246C108-212 134-206 147-184C160-158 146-142 165-134C180-128 186-122 189-108','n')+p('M118-60V-98A17 17 0 0 1 152-98V-60M123-60V-97A12 12 0 0 1 147-97V-60','n');
  // เสาหน้ากับสิงห์
  const post=(x,y,h,w)=>r(x-w/2,y-h,w,h)+r(x-w/2-3,y-h-6,w+6,6)+r(x-w/2+4,y-h+7,w-8,h-14,1,'n')+p(`M${x-8} ${y-h-6}C${x-11} ${y-h-20} ${x-7} ${y-h-26} ${x-4} ${y-h-28}C${x-9} ${y-h-38} ${x+7} ${y-h-41} ${x+7} ${y-h-31}C${x+12} ${y-h-24} ${x+10} ${y-h-12} ${x+9} ${y-h-6}Z`)+p(`M${x-4} ${y-h-6}V${y-h-15}M${x+3} ${y-h-6}V${y-h-15}M${x-5} ${y-h-28}Q${x+1} ${y-h-24} ${x+7} ${y-h-30}`,'n');
  a+=post(196,-40,86,22); o+=both(a);
  // เสาหลัก วงกบอิฐ
  let b=r(62,-272,36,228)+p('M69-262V-52H91V-262ZM56-60V-238H62V-60Z','n'); for(let i=0;i<22;i++) b+=p(`M56${f(-64-i*8)}H62`,'n'); o+=both(b);
  o+=p('M-56-238H56M-56-60H56','n')+p('M-56-104H56M-56-100H-20M10-98H56M-56-118C-40-126-30-130-14-121C0-134 22-136 34-122C42-126 50-122 56-119','n')+p('M8-107H34L30-101H12ZM20-107V-116','n');
  // ป้าย ชั้นบน หน้าต่างลายฉลุ
  o+=r(-56,-272,112,34)+r(-51,-267,102,24,0,'n')+'<text x="0" y="-249.500">เมือง สงขลา</text>'+r(-106,-281,212,9)+r(-100,-288,200,7)+r(-94,-376,188,88)+r(-87,-369,174,74,0,'n');
  o+=both(r(24,-354,42,42)+r(28,-350,34,34,0,'n')+flower(37,-341,8)+flower(53,-341,8)+flower(37,-325,8)+flower(53,-325,8));
  // หลังคาปลายงอน
  o+=r(-102,-383,204,7); let t=''; for(let i=0;i<21;i++) t+=`M${f(-105+i*10)}-383A5 5 0 0 1 ${f(-95+i*10)}-383M${f(-100+i*10)}-388V-398`; o+=p('M-112-383L-98-399H98L112-383Z')+p(t,'n');
  o+=both(p('M0-399H62C88-399 108-414 122-446C120-410 104-388 78-386')+p('M40-399C52-404 60-416 64-438C70-416 62-402 52-399','n')); o+=p('M-62-406H62','n');
  // บันได แล้วทางเดินหินเข้าหาคนดู
  for(let i=4;i>=0;i--) o+=r(-88-(4-i)*13,-60+(4-i)*12,176+(4-i)*26,12); o+=both(r(100,-44,18,44)+r(97,-50,24,6)+post(176,0,54,20));
  return o; }
const floor=()=>{ let d=''; for(const x of[-140,-84,-28,28,84,140]) d+=`M${x} 0L${f(x*3.1)} 260`; for(let i=0,y=14;y<260;i++,y*=1.52){ const w=140*(1+y/260*2.1); d+=`M${f(-w)} ${f(y)}H${f(w)}`; } return p(d,'n dim'); };
// ---- เครื่องอัดเสียง: กึ่งกลางตัวเครื่องที่ 0,0
function rec(nh){ let o=p('M-26 150L-86 420M-12 158L-62 420M0 160V430M14 160V430M26 150L96 420M12 158L72 420','n')+r(-30,128,60,34,6)+c(0,145,11,'n')+r(30,137,26,14,4)+p('M36 137V151M42 137V151M48 137V151','n');
  o+=p('M-84-52C-132-56-150-20-146 30C-142 92-190 104-186 168C-184 214-214 232-260 236','n cable')+p('M-84-46C-126-50-143-18-139 30C-135 96-183 106-179 168C-177 220-212 240-260 244','n cable')+r(-96,-58,16,18,3);
  o+=r(-84,-134,168,268,22)+r(-76,-126,152,252,15,'n')+r(84,-84,9,40,3)+r(84,-34,9,24,3)+r(84,0,9,24,3)+r(-93,-20,9,40,3);
  o+=r(-64,-92,128,74,7)+r(-58,-86,116,62,3,'n')+`<g id="hwav"></g>`+`<text class="lcd" x="-52" y="-73">01</text><text class="lcd e" x="52" y="-73" id="hclk">00:00</text>`+p('M-58-66H58M-58-34H58','n');
  o+=p('M-76-8H76M-76 76H76M8-8V76M8 34H76M42-8V76','n'); o+=c(-34,34,33)+c(-34,34,27,'n')+c(-34,34,11,'n')+p('M-34 3V10M-34 58V65M-65 34H-58M-10 34H-3','n')+p('M-38 34L-31 30V38Z','n');
  o+=c(25,13,10)+r(20,8,10,10,1,'n')+c(59,13,11)+c(59,13,6.500,'rec')+c(25,55,10)+p('M22 50V60M28 50V60','n')+c(59,55,10)+p('M55 50L64 55L55 60Z','n');
  let d=''; for(let y=0;y<4;y++) for(let x=0;x<13;x++) d+=`M${-60+x*10} ${88+y*8}h.01`; o+=p(d,'dots');
  // ขนกันลม
  o+='<path d="M-94-168C-108-232-52-280 4-278C66-276 112-226 98-170C88-128 48-118 0-118C-48-118-86-130-94-168Z" class="nos"/>'; let h='',g=''; for(let i=0;i<nh;i++){ const a=i*2.39996, k=Math.sqrt((i+.5)/nh), x=Math.cos(a)*k*92, y=-196+Math.sin(a)*k*70, l=(13+rnd(i+1400)*13)*(.7+k*.95), t=Math.atan2(Math.sin(a)*k+.12+(rnd(i+2100)-.5)*.75,Math.cos(a)*k-.25+(rnd(i+3100)-.5)*.75), q=(rnd(i+2800)-.5)*l*.5; if(y>-136&&Math.abs(x)<66) continue; const X=x+Math.cos(t)*l,Y=y+Math.sin(t)*l+k*3, z=`M${f(x)} ${f(y)}Q${f((x+X)/2-Math.sin(t)*q)} ${f((y+Y)/2+Math.cos(t)*q)} ${f(X)} ${f(Y)}`; rnd(i+50)<.45?h+=z:g+=z; } return o+p(g,'n dim')+p(h,'n hair'); }
// ---- เส้นชั้นความดังรอบประตู
const topo=(n,R,sq)=>{ let d=''; for(let k=1;k<=n;k++){ const o=[]; for(let i=0;i<=72;i++){ const a=i/72*6.2832, q=R*k/n*(1+.16*Math.sin(a*2+.6+k*.1)+.09*Math.sin(a*3+2)+.05*Math.sin(a*5+k*.25)); o.push(f(Math.cos(a)*q)+' '+f(Math.sin(a)*q*sq)); } d+='M'+o.join('L')+'Z'; } return p(d,'n dim'); };
const hills=(W,y)=>{ let o=''; for(let k=0;k<7;k++){ let d=''; for(let x=0;x<=W;x+=W/90){ const u=x/W, h=(.5+.5*Math.sin(u*7+1.1))*.55+(.5+.5*Math.sin(u*13+4))*.25+.1*Math.sin(u*31); d+=(x?'L':'M')+f(x)+' '+f(y-h*92*(1-k*.13)+k*3); } o+=p(d,'n dim'); } return o; };
let key='', bars=null, t0=0;
function draw(){ const bw=box.clientWidth,bh=box.clientHeight; if(!bw||key===bw+'x'+bh) return; key=bw+'x'+bh; const wide=bw/bh>1.2, W=wide?1000:760, H=W*bh/bw;
  const G=wide?{x:W*.655,y:H*.86,k:Math.min(H*.86/525,.98)}:{x:W*.56,y:H*.70,k:Math.min(H*.70/480,.98)}, Q=wide?{x:W*.2,y:H*.70,k:H/560,a:-11}:{x:W*.245,y:H*.76,k:Math.min(.92,H/900),a:-11};
  const ax=G.x,ay=G.y-150*G.k, bx=Q.x+58*Q.k,by=Q.y-196*Q.k; let arcs=''; for(let i=0;i<7;i++){ const q=(.2+i*.125)*Math.hypot(ax-bx,ay-by), a=Math.atan2(by-ay,bx-ax), w=.42; arcs+=`<path class="n arc" style="--i:${i}" d="M${f(ax+Math.cos(a-w)*q)} ${f(ay+Math.sin(a-w)*q)}A${f(q)} ${f(q)} 0 0 1 ${f(ax+Math.cos(a+w)*q)} ${f(ay+Math.sin(a+w)*q)}"/>`; }
  const m=16, L=wide?34:42, br=[[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]].map(([x,y,i,j])=>`M${x+L*i} ${y}H${x}V${y+L*j}`).join(''); let tk=''; for(let i=0;i<=60;i++){ const x=W*.32+i*(W*.6)/60; tk+=`M${f(x)} ${f(H-m)}V${f(H-m-(i%10?5:i%30?10:15))}`; }
  const ly=G.y-432*G.k, lx=G.x+118*G.k, ex=Math.min(W-m-18,lx+W*.2), T=(bw<560?12.5:15)*W/bw;
  box.innerHTML=`<svg id="hud" viewBox="0 0 ${W} ${f(H)}" role="img" aria-label="ภาพลายเส้นเครื่องอัดเสียงหันหาประตูเมืองสงขลา"><g transform="translate(${f(G.x-150*G.k)} ${f(G.y-(wide?330:372)*G.k)})">${topo(wide?10:12,(wide?210:250)*G.k,.8)}</g>${hills(W,G.y-52*G.k)}${p(`M0 ${f(G.y-40*G.k)}H${W}M0 ${f(G.y-34*G.k)}H${W*.3}M${W*.05} ${f(G.y-26*G.k)}H${W*.34}M0 ${f(G.y-16*G.k)}H${W*.2}`,'n dim')}<g transform="translate(${f(G.x)} ${f(G.y)}) scale(${f(G.k*100)/100})">${floor()}${gate()}</g>${arcs}<g transform="translate(${f(Q.x)} ${f(Q.y)}) rotate(${Q.a}) scale(${Math.round(Q.k*1000)/1000})">${rec(bw<560?330:560)}</g>${p(br,'n')}${p(tk,'n dim')}<g class="lead">${p(`M${f(lx)} ${f(ly+8)}L${f(lx+16)} ${f(ly-10)}H${f(ex)}`,'n red')}<text class="lb" style="font-size:${T}px" x="${f(ex)}" y="${f(wide?ly-20:ly-22-T*1.25)}">( 01 ) ${s.short}</text>${wide?'':`<text class="lb s" style="font-size:${T*.86}px" x="${f(ex)}" y="${f(ly-20)}">สะท้อน ${s.room.rt.toFixed(1)} วิ</text>`}</g></svg>`;
  box.querySelector('#hwav').innerHTML=Array.from({length:29},(_,i)=>`<path class="n${i===14?' red':''}" d=""/>`).join(''); bars=[...box.querySelectorAll('#hwav path')]; step(0); }
function step(n){ bars?.forEach((b,i)=>{ const h=1+pk[(n+i)%96]/99*13, x=-56+i*4; b.setAttribute('d',`M${x} ${f(-50-(i===14?15:h))}V${f(-50+(i===14?15:h))}`); }); const k=box.querySelector('#hclk'), t=Math.floor(n*64/96)%64; if(k) k.textContent='00:'+String(t).padStart(2,'0'); }
new ResizeObserver(draw).observe(box); draw(); let vis=false,last=0,n=0; new IntersectionObserver(e=>{ const v=e[0].isIntersecting; if(v&&!vis&&!calm) requestAnimationFrame(loop); vis=v; }).observe(box);
function loop(t){ if(!vis) return; requestAnimationFrame(loop); if(t-last<170||document.querySelector('#cover')?.open) return; last=t; step(++n); } }
