// เปลี่ยนหน้าแบบเรียบ: หน้าเดิมจางออก แล้วหน้าใหม่จางเข้า (pad = หน้าปก ช้ากว่าเล็กน้อย)
// เบราว์เซอร์ที่ไม่มี View Transitions จะเปลี่ยนทันทีแล้วจางเข้าอย่างเดียว
const TURN=(()=>{ let busy=false; const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
return (kind,back,fn)=>{ if(busy||calm||document.hidden){ fn(); return; } const R=document.documentElement, pad=kind==='pad';
  if(!document.startViewTransition){ fn(); (document.querySelector('#cover[open]')||document.body).animate([{opacity:0},{opacity:1}],{duration:pad?420:260,easing:'ease-out'}); return; }
  busy=true; R.classList.add('turning'); if(pad) R.classList.add('t-pad'); const end=()=>{ busy=false; R.classList.remove('turning','t-pad'); };
  try{ document.startViewTransition(fn).finished.then(end,end); }catch{ end(); fn(); } }; })();
