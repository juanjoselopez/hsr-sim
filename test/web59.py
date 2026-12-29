"""Prueba web sin datos privados. Ejecutar en la raíz con las dependencias de test/web.py."""
from web import abrir,cargar,async_playwright,asyncio
import openpyxl

async def check(page):
    await cargar(page,['plantilla_inicial_4.8.xlsx'])
    await page.click('#nav button[data-t=sim]')
    await page.evaluate("""()=>{
      loadTeam(['Acheron','Robin • Summeretto','Silver Wolf','Gallagher']);
      loadScen('1037-moc-2');
    }""")
    # Guardar un equipo modificado debe conservar la build original.
    await page.evaluate('''()=>{
      const el=document.querySelector('#eqName');
      el.value='Base'; saveEquipo(); loadEquipo('e-base');
      const base=cur.team[0].buildId;
      cur.team[0].lv={skill:7};
      document.querySelector('#eqName').value='Nueva'; saveEquipo(); loadEquipo('e-nueva');
      if(cur.team[0].lv.skill!==7||cur.team[0].buildId===base) throw Error('No se guardó la variante');
      loadEquipo('e-base');
      if(cur.team[0].lv.skill) throw Error('Cambió el original');
      loadScen('1037-moc-2');
    }''')
    assert await page.is_checked('#hpOn')
    assert await page.input_value('#critMode')=='random'
    await page.select_option('#prof','0')
    await page.select_option('#validationRuns','12')
    await page.fill('#cycles','1')
    for i in range(2):
        if i:
            await page.locator('#team .slot').first.locator('[data-e="2"]').click()
        await page.click('#run')
        await page.wait_for_function("!document.querySelector('#run').disabled",timeout=180000)
        print((await page.inner_text('#t-res'))[:370],page.errs)
        assert await page.locator('#validation').count()
        if not i:
            await page.click('#pinPlan')
            await page.click('#nav button[data-t=sim]')
    assert 'Solo B ganó' in await page.inner_text('#validation')
    await page.locator('#sq [data-var]').last.click()
    await page.select_option('#trialSeed',index=2)
    assert await page.evaluate('LAST.replaySeed===LAST.o.sel.suerte[1].seed&&LAST.det.av===LAST.o.sel.suerte[1].av')
    async with page.expect_download(timeout=30000) as event:
        await page.click('#xlsSim')
    await (await event.value).save_as('tmp/resultado59.xlsx')
    wb=openpyxl.load_workbook('tmp/resultado59.xlsx',read_only=True)
    ws=wb['Validación']
    assert ws['C6'].value==12
    assert sum(isinstance(r[1],int) for r in ws.values if r[0] in ['Plan inicial','Alternativa 1','Alternativa 2'])==36
    await page.set_viewport_size({'width':390,'height':844})
    assert await page.evaluate("document.querySelector('#validation').scrollWidth<=document.querySelector('#validation').clientWidth+1")
    assert await page.evaluate('''async()=>{
      const book=await DBX.exportXlsx(['builds','equipos']);
      const bytes=await book.arrayBuffer();
      const b=DBX.rows('builds').find(b=>b.nivel_habilidad===7);
      if(!b) return false;
      DBX.del('builds',b);
      await DBX.importXlsx(bytes);
      return DBX.rows('builds','build_id=?',[b.build_id])[0]?.nivel_habilidad===7;
    }''')
    assert not page.errs,page.errs
    print('WEB OK')

async def main():
    async with async_playwright() as p:
        b,g=await abrir(p)
        try:
            await check(g)
        finally:
            print(g.errs)
            await b.close()
asyncio.run(main())
