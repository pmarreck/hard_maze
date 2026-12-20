import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {serve} from '../server.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.DRIVER)
const path='/hard_maze/'
const digest=bytes=>createHash('sha256').update(bytes).digest('base64')
const original=new Map()
for(const file of await readdir('result')) original.set(file,await readFile('result/'+file))

// Serve sequential deployments at one origin, in memory, without changing
// result or sharing browser storage with any other test.
function release(label){
  const next=new Map(original)
  let script=String(original.get('sw.js')).replace(/const version = prefix\+'[^']+'/, "const version = prefix+'"+label+"'")
  for(const name of ['index.html','build.json']){
    const bytes=original.get(name)
    const body=name==='index.html'?String(bytes).replace(/data-build="[^"]+"/,'data-build="'+label+'"')
      :JSON.stringify({revision:label,commit:label,version:'1.0.0'})
    script=script.replace(digest(bytes),digest(body))
    next.set(name,body)
  }
  next.set('sw.js',script)
  return next
}

let current=original, checks=0
const server=await serve('result',0,path,async file=>{
  if(file==='sw.js') checks++
  const bytes=current.get(file)
  if(!bytes) throw Error('Missing '+file)
  return bytes
})
const url='http://127.0.0.1:'+server.address().port+path
let ctx
try {
  ctx=await chromium.launchPersistentContext('',{executablePath:process.env.CHROMIUM,hasTouch:true,
    isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  const page=await ctx.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
  const $=id=>page.locator('#'+id)
  const state=s=>page.locator('#updates[data-state="'+s+'"]').waitFor({state:'attached'})
  const frame=()=>$('map').evaluate(c=>c.toDataURL())
  const ready=()=>page.waitForFunction(()=>navigator.serviceWorker.controller&&document.querySelector('#board')?.dataset.head==='0')
  await page.goto(url+'?seed=HM1-1-00000000')
  await ready()
  await $('install').tap()
  await $('install-help').waitFor()
  assert.equal(await $('check-update').count(),1,'installed app provides an update check')
  await state('current')
  assert.ok(checks>0)
  assert.equal(await $('install-title').innerText(),'HardMaze updates')
  assert.ok(await $('install-now').isHidden())
  if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'current.png'})
  await $('close-help').tap()
  await $('sound').tap()
  await page.locator('#sound[aria-pressed=false]').waitFor()
  await page.keyboard.press('ArrowRight')
  await page.locator('#board[data-head="1"]').waitFor()
  const before=await frame()
  await $('install').tap()
  current=release('r200-bbbbbb')
  const start=checks
  await $('check-update').tap()
  await state('ready')
  assert.ok(checks>start,'requested a new worker')
  assert.equal(await frame(),before,'never interrupt a maze')
  if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'ready.png'})
  await $('close-help').tap()
  await page.locator('#install.update-ready').waitFor()
  if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'badge.png'})
  await $('install').tap()
  await $('apply-update').tap()
  await page.locator('html[data-build="r200-bbbbbb"] #board[data-head="1"]').waitFor()
  assert.equal(await frame(),before,'upgrade kept the trail')
  assert.equal(await $('sound').getAttribute('aria-pressed'),'false')
  assert.ok(!await page.evaluate(()=>history.state?.hardMazeUpgrade))
  await state('current')
  await ctx.setOffline(true)
  await $('install').tap()
  await $('check-update').tap()
  await state('offline')
  assert.equal(await frame(),before)
  current=release('r201-cccccc')
  await ctx.setOffline(false)
  await state('ready')
  assert.equal(await frame(),before)
  await $('apply-update').tap()
  await page.locator('html[data-build="r201-cccccc"] #board[data-head="1"]').waitFor()
  await state('current')
  current=release('r202-dddddd')
  current.set('elm.js','stale CDN response')
  await $('install').tap()
  await $('check-update').tap()
  await state('error')
  assert.equal(await frame(),before)
  await ctx.setOffline(true)
  await page.reload()
  await ready()
  assert.equal(await page.locator('html').getAttribute('data-build'),'r201-cccccc','failed update retained last good offline copy')
  await ctx.setOffline(false)
  await state('error')
  current=release('r202-dddddd')
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await state('ready')
  await page.reload()
  await ready()
  assert.equal(await page.locator('html').getAttribute('data-build'),'r202-dddddd')
  assert.deepEqual(errors,[])
  console.log('Installed updates passed, including manual and automatic checks, trail recovery and incomplete downloads')
} finally {await ctx?.close();server.close()}
