import assert from 'node:assert/strict'
import {generate,styles} from '../web/maze.mjs'
import {writeFileSync} from 'node:fs'

// Render real PDFs from the optimized game without contacting a printer.
export async function checkPrint(page,url,mobile){
  const $=id=>page.locator('#'+id)
  const waitForBoard=()=>page.locator('#board[data-head="0"]').waitFor()
  await page.setViewportSize(mobile?{width:320,height:568}:{width:1360,height:860})
  await page.goto(url+'?seed=HM1-1-00000000')
  await waitForBoard()
  await page.evaluate(()=>{window.print=()=>{window.printRequests=(window.printRequests??0)+1}})
  await page.keyboard.press('ArrowRight')
  await page.locator('#board[data-head="1"]').waitFor()
  const frame=await $('map').evaluate(c=>c.toDataURL())
  if(mobile) await $('print').tap()
  else await $('print').click()
  await $('paper').waitFor()
  assert.equal(await $('paper-seed').textContent(),'HM1-1-00000000')
  assert.equal(await $('paper-maze').evaluate(el=>el.complete && el.naturalWidth>0),true)
  assert.equal(await $('play').isVisible(),false)
  if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+(mobile?'paper-phone':'paper')+'.png'})
  await $('send-print').click()
  await page.waitForFunction(()=>window.printRequests===1)
  if(mobile) await $('leave-print').tap()
  else await page.keyboard.press('Escape')
  await page.locator('#board[data-head="1"]').waitFor()
  assert.equal(await $('map').evaluate(c=>c.toDataURL()),frame)
  if(mobile) return
  for(const {key,name} of styles){
    const code='HM4-3'+key+'-00000042'
    await page.goto(url+'?seed='+code)
    await waitForBoard()
    await page.emulateMedia({media:'print'})
    await $('paper').waitFor()
    assert.equal(await $('paper-seed').textContent(),code)
    assert.ok((await $('paper').innerText()).includes(name))
    assert.ok(await $('actions').isHidden())
    assert.ok(await $('send-print').isHidden())
    await $('paper-maze').evaluate(el=>el.decode())
    const svg=decodeURIComponent((await $('paper-maze').getAttribute('src')).split(',')[1])
    const b=generate(code)
    let total=0
    if(b.tiles) for(const [j,t] of b.tiles.entries()) total+=t.near.filter(k=>k<j).length
    else total=2*b.n*(b.n+1)
    const doors=b.tiles?b.tiles.reduce((n,t,j)=>n+t.near.filter(k=>k>j&&t.near.some((v,l)=>v===k&&b.cells[j]&1<<l)).length,0):b.cells.length-1
    assert.equal((svg.match(/id="walls" d="([^"]+)"/)[1].match(/M/g)??[]).length,total-doors)
    for(const format of ['Letter','A4']){
      const pdf=await page.pdf({format,printBackground:false})
      assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,1,code+' '+format)
      if(process.env.SHOTS) writeFileSync(process.env.SHOTS+key+'-'+format+'.pdf',pdf)
    }
    await page.emulateMedia({media:'screen'})
  }
}
