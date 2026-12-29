import sys,time; sys.path.insert(0,'test'); from web import *
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p); await cargar(g,FILES); await g.click('#nav button[data-t=sim]'); await g.evaluate("()=>{ loadTeam(['Evernight','Cyrene','Robin • Summeretto','Hyacine']); loadScen('1037-moc-1'); document.querySelector('#hpOn')&&(document.querySelector('#hpOn').checked=true); }"); await g.wait_for_timeout(300)
        await (await g.query_selector('#cohesion details summary')).click(); await g.wait_for_timeout(200); await (await g.query_selector('#cohesion')).screenshot(path='tmp/coh.png')
        await g.click('#run'); await g.wait_for_function("document.querySelector('#t-res').classList.contains('on')",timeout=90000); print((await g.inner_text('#t-res'))[:200].replace('\n',' | '))
        m=await g.query_selector('#match'); await m.scroll_into_view_if_needed(); await g.wait_for_timeout(400); d=await g.query_selector_all('#match details.trc summary'); print('desgloses',len(d)); await d[2].click(); await d[6].click(); await m.screenshot(path='tmp/match.png'); 
        rp=await g.query_selector('#replay'); await rp.scroll_into_view_if_needed(); btn=await g.query_selector_all('#replay button'); print([await x.inner_text() for x in btn][:8]); await btn[2].click(); await g.wait_for_timeout(9000); await rp.screenshot(path='tmp/rep.png')
        for t in ['builds','cat','ene','mec','data','ver']: await g.click(f'#nav button[data-t={t}]'); await g.wait_for_timeout(500)
        await g.click('#nav button[data-t=cat]'); await g.evaluate("showChar('1413',2,false)"); await g.evaluate("kmView('km1413','p',document.querySelectorAll('#km1413s button')[1])"); await g.wait_for_timeout(300); await g.screenshot(path='tmp/kitp.png',full_page=True); print(g.errs); await b.close()
asyncio.run(main())
