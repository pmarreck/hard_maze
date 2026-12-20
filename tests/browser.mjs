import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {generate} from '../web/maze.mjs'
import {solve} from './rules.mjs'
assert.ok(existsSync('result/index.html'), 'built site opens directly on a maze')
const {chromium}=createRequire(import.meta.url)(process.env.DRIVER)
const {serve}=await import('../server.mjs')
const server=await serve('result',0,'/hard_maze/')
const url='http://127.0.0.1:'+server.address().port+'/hard_maze/'
let ctx
let replay
try {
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
    await page.waitForFunction(()=>document.querySelector('#board')?.dataset.head==='0')
    await page.evaluate(()=>navigator.serviceWorker.ready)
    const settle=()=>page.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'))
    const pixels=()=>$('map').evaluate(c=>c.toDataURL())
    const tones=()=>page.evaluate(()=>window.tones)
    assert.deepEqual(await tones(),[])
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+(mobile?'phone':'desktop')+'.png'})
    const install=await cd.send('Page.getInstallabilityErrors')
    assert.deepEqual(install.installabilityErrors,[])
    assert.equal(await $('install').count(),1,'install help on play screen')
    await $('install').click()
    const help=$('install-help')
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
    assert.equal(await page.evaluate(()=>window.offers),1)
    assert.ok(await $('install-now').isHidden())
    await $('close-help').click()
    await $('sound').click()
    assert.equal(await $('sound').getAttribute('aria-pressed'),'false')
    if(!mobile) await $('sound').click()
    await $('flip').click()
    const initial=await $('seed').inputValue()
    await $('copy').click()
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),initial)
    await $('seed').fill('HM1-4-DEADBEAF!')
    await $('apply').click()
    assert.ok(await $('error').innerText())
    await $('back').click()
    await $('flip').click()
    assert.equal(await $('seed').inputValue(),initial)
    await page.getByText('Expert',{exact:true}).first().click()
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
    await $('flip').click()
    assert.match(await $('seed').inputValue(),/^HM1-4-/)
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+(mobile?'settings':'settings-wide')+'.png'})
    const code='HM1-1-00000000', b=generate(code), solution=solve(b)
    await $('seed').fill(code)
    await $('apply').click()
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
    const head=i=>page.waitForFunction(i=>document.querySelector('#board').dataset.head===String(i),i)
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
    await page.setViewportSize({width:740,height:360})
    await $('flip').click()
    const next=await $('seed').inputValue()
    assert.notEqual(next,code)
    await $('back').click()
    await settle()
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'landscape.png'})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight))
    await ctx.setOffline(true)
    await page.reload()
    await head(0)
    await $('flip').click()
    await $('seed').fill(code)
    await $('apply').click()
    await settle()
    assert.equal(await pixels(),replay)
    await page.keyboard.press('ArrowRight')
    await head(1)
    assert.deepEqual(errors,[])
    await ctx.close()
    console.log(mobile?'Mobile touch':'Desktop mouse','passed, including offline reload')
  }
} finally {await ctx?.close();server.close()}
