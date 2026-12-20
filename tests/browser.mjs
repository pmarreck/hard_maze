import {checkPrint} from './print.mjs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {generate,styles} from '../web/maze.mjs'
import {solve} from './rules.mjs'
import {route} from './tiles.mjs'
assert.ok(existsSync('result/index.html'), 'built site opens directly on a maze')
const {chromium}=createRequire(import.meta.url)(process.env.DRIVER)
const {serve}=await import('../server.mjs')
const server=await serve('result',0,'/hard_maze/')
const url='http://127.0.0.1:'+server.address().port+'/hard_maze/'
let ctx
let replay
try {
  for(const asset of [null,'elm.js','tiles.mjs']) {
    ctx=await chromium.launchPersistentContext('',{executablePath:process.env.CHROMIUM,
      javaScriptEnabled:!!asset,serviceWorkers:'block'})
    const fallback=await ctx.newPage()
    if(asset) await fallback.route(url+asset,r=>r.abort())
    await fallback.goto(url)
    if(asset) await fallback.getByRole('alert').getByText(/could not load/).waitFor()
    else {
      assert.ok(await fallback.locator('noscript p').isVisible())
      assert.match(await fallback.locator('body').innerText(),/Turn on JavaScript/)
    }
    assert.equal(await fallback.getByRole('link',{name:'Reload HardMaze'}).count(),1)
    await ctx.close()
  }
  for (const mobile of [true,false]) {
    const errors=[]
    ctx=await chromium.launchPersistentContext('',{executablePath:process.env.CHROMIUM,
      viewport:mobile?{width:390,height:844}:{width:1360,height:860},
      hasTouch:mobile,isMobile:mobile, reducedMotion: mobile?'reduce':'no-preference',
      permissions:['clipboard-read','clipboard-write']
    })
    const page=await ctx.newPage()
    const cd=await ctx.newCDPSession(page)
    page.on('console', m=>{if(m.type()==='error') errors.push(m.text())})
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('request',r=>{if(!r.url().startsWith(url)) errors.push(r.url())})
    await page.addInitScript(()=>{
      window.tones=[]
      const start=OscillatorNode.prototype.start
      OscillatorNode.prototype.start=function(...args){
        window.tones.push(this.frequency.value)
        return start.apply(this,args)
      }
    })
    assert.equal((await page.goto(url)).status(),200,'GitHub Pages project path')
    const $=s=>page.locator('#'+s)
    // The HTML load event may precede the game module and Elm mount.
    const head=i=>page.locator('#board[data-head="'+i+'"]').waitFor({state:'attached'})
    await head(0)
    await page.evaluate(()=>navigator.serviceWorker.ready)
    const settle=async()=>{
      // Elm commits the next view on an animation frame. Wait for the
      // destination first, then for the flip itself when motion is enabled.
      await page.locator('#settings[inert]').waitFor({state:'attached'})
      await page.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'))
    }
    const openSettings=async()=>{
      await settle()
      await $('flip').click()
      await page.locator('.flipped #settings:not([inert])').waitFor()
      await page.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'))
    }
    const pixels=()=>$('map').evaluate(c=>c.toDataURL())
    const tones=()=>page.evaluate(()=>window.tones)
    assert.deepEqual(await tones(),[])
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+(mobile?'phone':'desktop')+'.png'})
    const install=await cd.send('Page.getInstallabilityErrors')
    assert.deepEqual(install.installabilityErrors,[])
    assert.equal(await $('install').count(),1,'install help on play screen')
    for(const control of await page.locator('#actions button').all()) {
      await control.hover()
      assert.equal(await control.evaluate(el=>getComputedStyle(el).cursor),'pointer')
    }
    await $('install').focus()
    await page.keyboard.press('Enter')
    const help=$('install-help')
    await help.waitFor()
    assert.ok(await help.isVisible())
    assert.match(await help.innerText(),/Add to Home Screen/)
    assert.match(await help.innerText(),/Chrome/)
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+(mobile?'install':'install-wide')+'.png'})
    const beforeHelp=await pixels()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    assert.equal(await pixels(),beforeHelp)
    await page.keyboard.press('Escape')
    assert.ok(await help.isHidden())
    await page.evaluate(()=>{
      const offer=new Event('beforeinstallprompt',{cancelable:true})
      window.offers=0
      offer.prompt=async()=>{window.offers++;return {outcome:'dismissed'}}
      window.dispatchEvent(offer)
    })
    await $('install').click()
    await $('install-now').click()
    await $('install-now').waitFor({state:'hidden'})
    assert.equal(await page.evaluate(()=>window.offers),1)
    assert.ok(await $('install-now').isHidden())
    await $('close-help').click()
    await $('sound').click()
    await page.locator('#sound[aria-pressed=false]').waitFor()
    assert.equal(await $('sound').getAttribute('aria-pressed'),'false')
    if(!mobile) await $('sound').click()
    await openSettings()
    const initial=await $('seed').inputValue()
    assert.equal(await $('type').count(),1,'maze chooser in settings')
    assert.match(initial,/^HM4-1X-/)
    await $('copy').click()
    await page.getByText('Copied!',{exact:true}).waitFor()
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),initial)
    await $('seed').fill('HM1-4-DEADBEAF!')
    await $('apply').click()
    await page.locator('#error:not(:empty)').waitFor()
    assert.ok(await $('error').innerText())
    await $('back').click()
    await openSettings()
    assert.equal(await $('seed').inputValue(),initial)
    await page.getByText('Expert',{exact:true}).first().click()
    await $('type').click()
    await page.getByRole('button',{name:'Backtracker',exact:true}).click()
    await $('fresh').click()
    await settle()
    if(mobile) {
      await page.setViewportSize({width:320,height:568})
      const expert=await pixels()
      for(const control of await page.locator('#actions button').all()) {
        const rect=await control.boundingBox()
        assert.ok(rect.x>=0 && rect.x+rect.width<=320 && rect.width>=44)
      }
      const pad=page.locator('#pad button')
      assert.equal(await pad.count(),4,'large step controls on dense boards')
      for(const button of await pad.all()) {
        const rect=await button.boundingBox()
        assert.ok(rect.width>=44 && rect.height>=44 && rect.y+rect.height<=568)
      }
      if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'expert.png'})
      await page.setViewportSize({width:390,height:844})
      assert.equal(await pixels(),expert)
    }
    await openSettings()
    assert.match(await $('seed').inputValue(),/^HM4-4B-/)
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+(mobile?'settings':'settings-wide')+'.png'})
    await $('type').click()
    assert.equal(await page.locator('#gallery button').count(),22)
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+(mobile?'gallery':'gallery-wide')+'.png'})
    await page.getByRole('button',{name:'Rings',exact:true}).click()
    await $('fresh').click()
    await settle()
    const ringPixels=await pixels()
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+(mobile?'rings':'rings-wide')+'.png'})
    await openSettings()
    const ringCode=await $('seed').inputValue()
    assert.match(ringCode,/^HM4-4R-/)
    await $('back').click()
    await $('new').click()
    await openSettings()
    assert.match(await $('seed').inputValue(),/^HM4-4R-/)
    assert.notEqual(await $('seed').inputValue(),ringCode)
    const code='HM1-1-00000000', b=generate(code), solution=solve(b)
    await $('seed').fill(code)
    await $('apply').click()
    await openSettings()
    assert.equal(await $('seed').inputValue(),code)
    await $('back').click()
    await $('board').waitFor({state:'visible'})
    await settle()
    if(mobile) replay=await pixels()
    else assert.equal(await pixels(),replay)
    const rect=await $('board').boundingBox()
    const point=i=>({x:rect.x+rect.width*(i%b.n+.5)/b.n,y:rect.y+rect.height*(Math.floor(i/b.n)+.5)/b.n})
    async function input(kind,i) {
      const {x,y}=point(i)
      if(mobile) await cd.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints:kind==='End'?[]:[{x,y}]})
      else if(kind==='End') await page.mouse.up()
      else {
        await page.mouse.move(x,y)
        if(kind==='Start') await page.mouse.down()
      }
    }
    await input('Start',0)
    await input('Move',5)
    await input('Move',11)
    await input('End')
    assert.equal(await $('board').getAttribute('data-head'),'10','recover down the side of the hedge')
    await input('Start',10)
    await input('Move',4)
    await input('Move',0)
    await input('End')
    await head(0)
    await input('Start',0)
    await input('Move',5)
    await input('End')
    await head(4)
    await input('Start',4)
    await input('Move',0)
    await input('End')
    await head(0)
    await input('Start',0)
    await input('Move',solution[1])
    await head(solution[1])
    if(mobile) assert.ok(await $('zoom').isVisible())
    await input('Move',0)
    await head(0)
    await input('End')
    await input('Start',0)
    await input('Move',solution[1])
    await input('End')
    await head(solution[1])
    await input('Start',solution[1])
    for(const i of solution.slice(2)) await input('Move',i)
    await input('End')
    await $('next').waitFor()
    if(mobile) assert.deepEqual(await tones(),[])
    else assert.deepEqual((await tones()).slice(-6),[523,659,784,1047,988,1319])
    if(mobile) assert.equal(await page.evaluate(()=>document.getAnimations().length),0)
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+(mobile?'win':'win-wide')+'.png'})
    await $('next').click()
    await head(0)
    for(const [key,title] of styles.filter(s=>!s.carve).map(s=>[s.key,s.name])) {
      await openSettings()
      await $('type').click()
      await page.getByRole('button',{name:title,exact:true}).click()
      await $('fresh').click()
      await settle()
      await openSettings()
      assert.ok((await $('seed').inputValue()).startsWith('HM4-1'+key+'-'))
      const seed=('HA'.includes(key)?'HM3-1':'HM4-1')+key+'-00000042'
      await $('seed').fill(seed)
      await $('apply').click()
      await settle()
      if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+key+(mobile?'phone':'desktop')+'.png'})
      const maze=generate(seed), path=route(maze)
      const box=await $('board').boundingBox()
      for(const [step,i] of [0,path[1],0,...path.slice(1)].entries()) {
        const [x,y]=maze.tiles[i].center
        const px=box.x+x*box.width/maze.n, py=box.y+y*box.height/maze.n
        if(mobile) await cd.send('Input.dispatchTouchEvent',{type:step===0?'touchStart':'touchMove',touchPoints:[{x:px,y:py}]})
        else {
          await page.mouse.move(px,py)
          if(step===0) await page.mouse.down()
        }
        await head(i)
      }
      await input('End')
      await $('next').click()
      await head(0)
    }
    await page.setViewportSize({width:740,height:360})
    await openSettings()
    const next=await $('seed').inputValue()
    assert.notEqual(next,code)
    await $('back').click()
    await settle()
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'landscape.png'})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight))
    await ctx.setOffline(true)
    await page.reload()
    await head(0)
    await openSettings()
    await $('seed').fill(code)
    await $('apply').click()
    await settle()
    assert.equal(await pixels(),replay)
    await page.keyboard.press('ArrowRight')
    await head(1)
    await openSettings()
    await $('seed').fill(ringCode)
    await $('apply').click()
    await settle()
    assert.equal(await pixels(),ringPixels)
    for(const key of ['A','H']) {
      const seed='HM3-2'+key+'-00000042'
      await page.goto(url+'?seed='+seed)
      await head(0)
      await openSettings()
      assert.equal(await $('seed').inputValue(),seed,'offline link loads the exact tessellation')
      await $('back').click()
      await settle()
      const m=generate(seed)
      const first=m.tiles[0].near.find((_,s)=>m.cells[0] & (1<<s))
      await page.keyboard.press('1')
      await head(first)
      await page.locator('#pad button').first().waitFor()
    }
    await page.setViewportSize({width:3440,height:1440})
    await page.goto(url+'?seed=invalid')
    await head(0)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'wide.png'})
    await cd.send('Emulation.setPageScaleFactor',{pageScaleFactor:2})
    assert.equal(await page.evaluate(()=>visualViewport.scale),2)
    // Pinch zoom moves the visual viewport independently of layout.
    // Chromium touch points use CSS pixels relative to that viewport.
    if(mobile) {
      const tapZoomed=async id=>{
        const point=await $(id).evaluate(el=>{
          el.scrollIntoView({block:'center',inline:'center'})
          const {x,y,width,height}=el.getBoundingClientRect()
          return {x:x+width/2-visualViewport.offsetLeft,y:y+height/2-visualViewport.offsetTop}
        })
        await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
        await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }
      await tapZoomed('flip')
      await page.locator('.flipped #settings:not([inert])').waitFor()
      await $('seed').fill(ringCode)
      await tapZoomed('apply')
      await settle()
      assert.equal(await pixels(),ringPixels)
    }
    await $('flip').focus()
    await page.keyboard.press('Enter')
    await page.locator('.flipped #settings:not([inert])').waitFor()
    await page.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'))
    await $('seed').fill(code)
    await $('seed').press('Enter')
    await settle()
    assert.equal(await pixels(),replay)
    assert.equal(await page.evaluate(()=>visualViewport.scale),2)
    await cd.send('Emulation.setPageScaleFactor',{pageScaleFactor:1})
    await checkPrint(page,url,mobile)
    assert.deepEqual(errors,[])
    await ctx.close()
    console.log(mobile?'Mobile touch':'Desktop mouse','passed, including offline reload')
  }
} finally {await ctx?.close();server.close()}

await import('./updates.mjs')
