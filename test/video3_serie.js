// node test/video3_serie.js <semilla>: vida del jefe a los mismos VA que el video (real: oleada 2 en VA 94 · 133→91 % · 200→88 % · 228→64 % · 266→45 % · 292→35 %)
const i=process.argv[2]; process.argv[3]='random'; const {W,r}=require('./video3.js');
const f=v=>{ let L=null; for(const q of W.tl){ if(q.av>v) break; if(q.snap) L=q; } const b=L.snap.foes.find(f=>/Júb/.test(f[0])); return b?Math.round(100*b[1]/b[2]):'(ol.1)'; };
console.log(String(i).padStart(2),'oleada 2 en',Math.round((W.tl.find(L=>L.ol===2)||{}).av),'·',[133,200,228,266,292].map(v=>v+': '+f(v)).join(' | '),'· ciclos',r.cyc0,'VA',r.av.toFixed(0),r.cleared);
