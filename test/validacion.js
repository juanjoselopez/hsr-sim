// No requiere un Excel personal. Ejecutar después de generar tmp/rows.json.
const assert=require('node:assert/strict');
const T=require('./ui'), {HSR,HB}=T, M=globalThis.HSRM, V=M.validation;
const p=HSR.pack, c=T.byName('Acheron');
const enka={avatarId:1308,level:80,rank:3,skillTreeList:[{pointId:1308003,level:7},
  {pointId:1308001,level:4},{pointId:1308004,level:8},{pointId:1308002,level:9}],
  relicList:[101,101,101,102,301,302].map((setID,i)=>({type:i+1,_flat:{setID}}))};
const b=HB.buildFromEnkaAvatar(enka).row;
assert.equal(b.modo_reliquias,'2+2');
assert.equal(b.set_a,'101');
assert.equal(b.set_b,null);
assert.equal(b.planar,null);
const slot=HB.slotFromBuild(b), cfg=HB.cfgFromSlot(slot,c);
assert.deepEqual(cfg.lv,{basic:4,skill:9,ult:7,talent:8});
assert.deepEqual(HB.slotFromBuild(HB.buildFromSlot(slot,'test','test',c.name,true)).lv,cfg.lv);
assert.throws(()=>HB.slotFromBuild({...b,nivel_basico:7}),/fuera de rango/);
const world=new M.World(p,{lvl:80,rng:()=>0.5}); world.init(); world.cfg={};
const e=world.avatar(p.ch[1308],HSR.toEng(cfg));
assert.equal(e.skLv('Skill01',e.skills.Skill01),5);
assert.equal(e.skLv('Skill03',e.skills.Skill03),9);
assert.equal(e.skLv('Skill31',e.skills.Skill31),9);
assert.deepEqual(e.skp('Skill03'),p.ch[1308].sk.Skill03.p[8]);
const old=world.avatar(p.ch[1308],HSR.toEng({id:'1308'}));
assert.equal(old.skLv('Skill01',old.skills.Skill01),6);
assert.equal(old.skLv('Skill03',old.skills.Skill03),10);
// Retirada del bono de PH, incluidas las cargas sobrantes.
const mod={};
M.T.ModifyTeamBoostPointMax({w:world,m:mod},{ModifyValue:2});
world.bp=7;
world.offExtra(mod);
assert.equal(world.bpMax,5);
assert.equal(world.bp,5);
assert.equal(M.pred({ev:{mod:{deathSource:'CasterDead'}}},{t:'ByCheckModifierDeathSource',DeathSource:'CasterDead',Inverse:true}),false);
assert.equal(M.pred({m:{}},{t:'ByCheckModifierDeathSource',DeathSource:'CasterDead',Inverse:true}),true);
// Un único sorteo de objetivo, incluso cuando cambia la selección después del golpe.
const hit=[],energy=[], targets=[{isEnt:true,alive:true,hp:100,team:'TeamLight',kind:'Avatar'}];
const foe={scr:true,team:'TeamDark',skills:{Skill01:{hit:5}}};
const mock={act:{ent:foe,key:'Skill01'},atkStart(){},hit(x,a,d){hit.push(d);x.tg=[];},addSP(q){energy.push(q);}};
M.T.DamageByAttackProperty({c:foe,w:mock,tg:targets},{TargetType:'@AbilityTargetEntity',AttackProperty:{SPHitRatio:1}});
assert.equal(hit.length,1);
assert.deepEqual(energy,hit);
const rows=[{cleared:true,cyc0:0,av:121,kills:4,downs:0,pctHp:1,level:'alta',issues:[]},
  {cleared:false,wiped:true,cyc0:2,av:300,kills:2,downs:4,pctHp:.3,level:'baja',issues:['X']}];
const s=V.summary(rows);
assert.deepEqual([s.k,s.cycles,s.av,s.wipes,s.flags,s.issues],[1,0,121,1,1,[['X',1]]]);
assert.ok(Math.abs(s.interval[0]-.094531)<.00001);
assert.equal(V.summary(rows.slice(1)).av,null);
assert.ok(V.compare('moc',[rows[0]],[rows[1]])<0);
assert.equal(new Set(V.seeds(1000,HSR.SUERTES)).size,1000);
const team=['Acheron','Robin • Summeretto','Silver Wolf','Gallagher'];
for(const key of ['1037-moc-2','2028-pf-1','3022-as-1','12-aa-3']){
  const setup=T.setup(team,key,{cyc:1,hp:true});
  const options={seed:31,refine:0,passes:1,validationRuns:3,critMode:'random'};
  const result=HSR.optimize(setup,options);
  assert.ok(result.independent&&result.variantes.length>1);
  for(const v of result.variantes){
    assert.equal(v.summary.n,3);
    assert.deepEqual(v.suerte.map(x=>x.seed),result.sel.suerte.map(x=>x.seed));
    for(const x of v.suerte){
      assert.ok(![options.seed,...HSR.SUERTES,...v.selection.map(z=>z.seed)].includes(x.seed));
      const replay=HSR.simulate(setup,v.policy,{seed:x.seed,strict:true,log:true});
      assert.deepEqual(V.trial(replay,x.seed),x);
    }
  }
  console.log(key,'OK');
}
console.log('Validación OK');
// El informe adicional tampoco puede influir en la elección con búsqueda por decisión.
const one=T.setup(team,'1037-moc-2',{cyc:1,hp:true});
const refine={passes:1,refine:3,maxSeguro:10,critMode:'random'};
const first=HSR.optimize(one,{...refine,validationRuns:2});
const second=HSR.optimize(one,{...refine,validationRuns:5});
assert.deepEqual(first.sel.policy,second.sel.policy);
assert.deepEqual(first.sel.suerte,second.sel.suerte.slice(0,2));
assert.equal(first.variantes[1].id,'segura');
console.log('Plan multisemilla OK');
