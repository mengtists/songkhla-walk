importScripts('jsqr.js');
onmessage=e=>{ const {b,w,h}=e.data, r=jsQR(new Uint8ClampedArray(b),w,h,{inversionAttempts:'dontInvert'}); const l=r&&r.location; postMessage(l?{text:r.data,p:[l.topLeftCorner,l.topRightCorner,l.bottomRightCorner,l.bottomLeftCorner].map(c=>[c.x,c.y]),w,h}:null); };
