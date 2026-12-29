import os
# Varias builds por personaje: el caso real (la build de un amigo pisó la propia), importar de Enka y de Excel, historial
import sys; sys.path.insert(0,'test'); from web import *
N='./tmp/plantilla_inicial_4.8.xlsx'; H='./dist/simulador-hsr.html'
AV=lambda i,r,cd:{"avatarId":i,"rank":r,"level":80,"equipment":{"tid":23000,"rank":1},"skillTreeList":[],"relicList":[{"type":3,"tid":61313,"_flat":{"setID":131,"props":[{"type":"CriticalDamageBase","value":.64},{"type":"CriticalChance","value":cd}]}}]}
UID=lambda u,n,L:json.dumps({"uid":u,"detailInfo":{"nickname":n,"avatarDetailList":L}})
async def pegar(g,txt):
    await g.evaluate("t=>{ const d=document.querySelector('#enkaUrl').closest('details'); d.open=true; }",0)
    await g.fill('#enkaUrl','700000001'); await g.click('#enkaGo'); await g.wait_for_function("document.querySelector('#enkaJson').style.display===''"); await g.fill('#enkaJson',txt); await g.wait_for_selector('#enkaSave')
E="DBX.rows('builds','personaje_id=?',['1511']).map(b=>[b.build_id,b.nombre,b.mi_build,b.dueno,b.eidolon,b.sub_prob_crit].join(' | '))"
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p,html=H); await cargar(g,[N]); await g.set_input_files('#impX',FILES[1]); await g.wait_for_function("DBX.count('builds')>20",timeout=60000)
        # estado del usuario: el amigo pisó a Aha con el código antiguo, y un equipo guardado apunta ahí
        await g.evaluate("""async()=>{ const q=DBX.rows('builds','personaje_id=?',['1511'])[0]; DBX.del('builds',{build_id:q.build_id}); DBX.upsert('builds',Object.assign({},q,{build_id:'enka-1511-uid',eidolon:6,sub_prob_crit:.33,mi_build:1,notas:'Importada de Enka.Network (UID 700000001). Nivel 80.'}),false); DBX.upsert('equipos',{equipo_id:'e1',nombre:'Exu',build_1:'enka-1511-uid',dps:1},false); await VB.iniciar(); renderBuilds(); tab('builds'); }""")
        print('1 tras migrar',await g.evaluate(E)); print('  aviso:',(await g.inner_text('#bCuentas'))[:260].replace('\n',' / ')); await g.screenshot(path='tmp/vb1.png')
        await g.evaluate("()=>{ document.querySelectorAll('#bCuentas [data-cu]').forEach(x=>{ if(/700000001/.test(x.parentElement.textContent)) x.checked=false; }); }"); await g.click('#cuOk'); print('2 clasificada',await g.evaluate(E))
        # recuperar la propia desde el respaldo de Excel
        await g.set_input_files('#bImp',FILES[1]); await g.wait_for_timeout(1500); dl=await g.query_selector('dialog'); print('3 diálogo:',(await dl.inner_text()).replace('\n',' / ')[:300] if dl else 'sin diálogo')
        if dl: await dl.screenshot(path='tmp/vb2.png'); await g.click('dialog [data-ok]'); await g.wait_for_timeout(800)
        print('  Aha',await g.evaluate(E)); print('  total',await g.evaluate("DBX.count('builds')"),'equipo ->',await g.evaluate("DBX.rows('equipos')[0].build_1"),'dobles ★',await g.evaluate("(()=>{const m={};DBX.rows('builds').forEach(b=>{if(b.mi_build)m[b.personaje_id]=(m[b.personaje_id]||0)+1});return Object.values(m).filter(x=>x>1).length})()"))
        # Enka: otro amigo y el mismo amigo con cambios
        await pegar(g,UID(700000002,'Luna',[AV(1511,2,.2),AV(1308,0,.1)])); print('4 previa:',(await g.inner_text('#enkaPrev')).replace('\n',' / ')[-420:]); await (await g.query_selector('#enkaPrev')).screenshot(path='tmp/vb3.png'); await g.click('#enkaSave'); print('  ',await g.evaluate(E),(await g.inner_text('#bCuentas')))
        await pegar(g,UID(700000002,'Luna',[AV(1511,2,.25)])); await g.click('#enkaSave'); print('5 cambió, aparte',await g.evaluate(E))
        await pegar(g,UID(700000002,'Luna',[AV(1511,2,.4)])); await g.check('[name=vbC][value=reemplazar]'); await g.click('#enkaSave'); print('6 reemplazar',await g.evaluate(E),'historial',await g.evaluate("VB.historial.length"))
        # propia por UID
        await pegar(g,UID(int(os.environ.get('HSR_UID','600000000')),'Jugador',[AV(1511,1,.5)])); print('7 propia: marcada mía',await g.evaluate("document.querySelector('[name=vbQ]:checked').value")); await g.click('#enkaSave'); print('  ',await g.evaluate(E))
        # borrar y recuperar
        n=await g.evaluate("DBX.count('builds')"); await g.evaluate("()=>{ const q=DBX.rows('builds','personaje_id=? AND mi_build=1',['1511'])[0]; document.querySelector(`[data-bdel=\"${q.build_id}\"]`).click(); }"); print('8 borrada',await g.evaluate(E)); await g.evaluate("document.querySelector('[data-rec=\"0\"]').click()"); print('  recuperada',n==await g.evaluate("DBX.count('builds')"))
        # simulador: elegir build
        await g.click('#nav button[data-t=sim]'); await g.evaluate("loadTeam(['Aeon ★ Aha','Yao Guang','Evanescia','Huohuo'])"); await g.click('.slot >> nth=0 >> [data-pk=build]') if await g.query_selector('.slot [data-pk=build]') else await g.click('.slot >> nth=0 >> .pk-btn:has-text("★")'); await g.wait_for_timeout(300); await g.screenshot(path='tmp/vb4.png')
        await g.keyboard.press('Escape'); await g.click('#nav button[data-t=builds]'); await g.set_viewport_size({'width':390,'height':844}); await g.wait_for_timeout(300); print('desborde',await g.evaluate("document.documentElement.scrollWidth")); await g.screenshot(path='tmp/vb5.png')
        async with g.expect_download() as d: await g.click('#bExp')
        x=await d.value; await x.save_as('/tmp/exp.xlsx'); await g.set_input_files('#bImp','/tmp/exp.xlsx'); await g.wait_for_timeout(1500); print('9 reimportar exportado: diálogo',bool(await g.query_selector('dialog')),'total igual',n==await g.evaluate("DBX.count('builds')"))
        await g.wait_for_timeout(600); await g.reload(); await g.wait_for_timeout(2500); print('10 tras recargar',await g.evaluate("DBX.count('builds')+' '+VB.historial.length+' '+JSON.stringify(VB.cuentas)"))
        print('errores',g.errs); await b.close()
asyncio.run(main())
