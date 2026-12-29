const path=require('path'); const R=path.join(__dirname,'..'); ['m0_constantes','m1_lenguaje','m2_mundo','m3_objetivos','m4_tareas','m5_turnos'].forEach(f=>require(R+'/src/'+f+'.js'));
const P=require(R+'/dist/pack.json'); const M=globalThis.HSRM;
const rng=s=>{ let x=s>>>0||1; return ()=>{ x^=x<<13; x>>>=0; x^=x>>>17; x^=x<<5; x>>>=0; return x/4294967296; }; };
const id=n=>{ const c=Object.values(P.ch).find(c=>c.n===n); if(!c) throw new Error('no '+n); return c.id; };
const DEF={HPDelta:705,AttackDelta:352,HPAddedRatio:0.2,AttackAddedRatio:0.86,SpeedDelta:35,CriticalChanceBase:0.5,CriticalDamageBase:1.0,DefenceAddedRatio:0.1};
const dummy=(o)=>Object.assign({id:1,name:'Maniquí',lvl:95,hp:3e6,atk:700,def:1150,spd:100,tough:120,weak:['Physical','Fire','Ice','Lightning','Wind','Quantum','Imaginary'],res:{},type:'elite',effRes:0},o);
module.exports={P,M,rng,id,DEF,dummy,run(names,o={}){ const team=names.map((n,i)=>Object.assign({id:/^\d+$/.test(n)?n:id(n),eid:0,stats:DEF,tech:false,strat:{}},(o.each||{}),(o.t||{})[n]||{})); return M.battle(P,Object.assign({team,rng:rng(o.seed||7),waves:o.waves||[[dummy()]],cycles:o.cycles||5,log:true,dbg:true,hp:false},o.cfg||{})); }};
