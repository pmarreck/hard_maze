import {generate,levels,drag,styles} from './maze.mjs'
import {inside,exits} from './tiles.mjs'
import {logo,terrain,render} from './art.mjs'
import {diagram} from './paper.mjs'
import {updates,resume} from './updates.mjs'
import {draw} from './valley.mjs'

const $=id=>document.getElementById(id)
let puzzle, sheet, ground, trail=[0], finger, previous, sound=true, audio
const exitKeys='1234567890-='
const head=()=>trail.at(-1)
const won=()=>head()===puzzle.cells.length-1
const vectors={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0]}

function center(i=head()) {
  return puzzle.tiles?.[i].center ?? [i%puzzle.n+.5,Math.floor(i/puzzle.n)+.5]
}
function moves() {
  if(!puzzle.tiles) return puzzle.level<3?[]:Object.entries(vectors).map(([key,[x,y]])=>({
    key, angle:Math.atan2(y,x)*180/Math.PI
  }))
  const [x,y]=center()
  return exits(puzzle,head()).map((i,k)=>{
    const [a,b]=center(i)
    return {key:exitKeys[k],angle:Math.atan2(b-y,a-x)*180/Math.PI}
  })
}
function snapshot(){
  const {code,level,choice,style}=puzzle
  return {code,level,choice,diagram:sheet,name:styles[style].name,head:head(),won:won(),steps:moves()}
}
function fresh(level,choice) {
  let seed=crypto.getRandomValues(new Uint32Array(1))[0]
  if(puzzle && seed===parseInt(puzzle.code.slice(-8),16)) seed=(seed+1)>>>0
  return generate('HM4-'+level+choice+'-'+seed.toString(16).padStart(8,'0').toUpperCase())
}

const requested=new URLSearchParams(location.search).get('seed')
const saved=resume(generate)
puzzle=saved?.puzzle ?? generate(requested?.toUpperCase()) ?? fresh(1,'X')
if(saved) { trail=saved.trail; sound=saved.sound }
sheet=diagram(puzzle)
const flags={
  levels,initial:snapshot(),sound,build:document.documentElement.dataset.build,
  installed:matchMedia('(display-mode: standalone)').matches || !!navigator.standalone,
  styles:styles.map(({name,key})=>({
    key,name,image:terrain(generate('HM4-2'+key+'-ABCD0123')).toDataURL()
  }))
}
const {ports}=window.Elm.Main.init({node:$('app'),flags})
const board=$('board'), map=$('map'), zoom=$('zoom')
const lifecycle=new AbortController()
const {signal}=lifecycle

function unlock() {
  if(!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  if(audio.state==='suspended') audio.resume()
}
function chime(hz,delay=0,volume=.04) {
  if(!sound || !audio) return
  const oscillator=audio.createOscillator(), gain=audio.createGain()
  const t=audio.currentTime+delay
  oscillator.frequency.value=hz
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(volume,t+.01)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.34)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start(t)
  oscillator.stop(t+.36)
}
ports.audio.subscribe(enabled=>{
  sound=enabled
  if(sound) { unlock(); chime(660) }
  else audio?.suspend()
})

function release() {
  if(finger!=null && board.hasPointerCapture(finger)) board.releasePointerCapture(finger)
  finger=null
  zoom.hidden=true
}

function celebrate() {
  release()
  for(const [i,s] of [...$('sparks').children].entries()) {
    const x=Math.random()*94, y=Math.random()*92
    s.style.left=x+'%'
    s.style.top=y+'%'
    s.style.setProperty('--x',(47-x)*map.clientWidth/100+'px')
    s.style.setProperty('--y',(46-y)*map.clientWidth/100+'px')
    s.style.color=['#ffe025','#fff','#9bff9e','#ff9581'][i%4]
  }
  ;[523,659,784,1047,988,1319].forEach((hz,i)=>chime(hz,i*.105,.09))
  requestAnimationFrame(()=>$('next').focus({preventScroll:true}))
}

function redraw() {
  render(map,ground,puzzle,trail)
  board.dataset.head=head()
  ports.change.send(snapshot())
}

// @big_o {"function":"game.start","id":"setup","n":"cells","work":"wall segments","model":"O(n)"}
function start(next) {
  release()
  if(puzzle!==next) sheet=diagram(next)
  puzzle=next
  trail=[0]
  ground=terrain(puzzle)
  redraw()
}
ports.generate.subscribe(([level,choice])=>start(fresh(level,choice)))
ports.replay.subscribe(code=>start(generate(code)))
ports.printSheet.subscribe(()=>window.print())
ports.modal.subscribe(target=>{
  release()
  for(const d of document.querySelectorAll('dialog[open]')) d.close()
  if(target==='types'||target==='install-help') $(target).showModal()
  else requestAnimationFrame(()=>{
    const focus=target==='preview'?'send-print':target==='settings'?'back':target==='type'?'type':won()?'next':'board'
    $(focus).focus({preventScroll:true})
  })
})
ports.copySeed.subscribe(async ([request,code])=>{
  try {
    await navigator.clipboard.writeText(code)
    ports.copyResult.send([request,true])
  } catch {
    if($('seed').value===code) $('seed').select()
    ports.copyResult.send([request,false])
  }
})

function point(e) {
  const r=board.getBoundingClientRect()
  return [(e.clientX-r.left)*puzzle.n/r.width,(e.clientY-r.top)*puzzle.n/r.height]
}
function magnify(e) {
  if(e.pointerType==='mouse' || finger==null) return
  zoom.hidden=false
  const c=zoom.getContext('2d'), [x,y]=center(), u=576/puzzle.n
  c.imageSmoothingEnabled=false
  c.clearRect(0,0,220,220)
  const span=puzzle.tiles?2.3:3
  c.drawImage(map,32+(x-span/2)*u,32+(y-span/2)*u,span*u,span*u,0,0,220,220)
  zoom.style.left=Math.max(6,Math.min(innerWidth-118,e.clientX-56))+'px'
  zoom.style.top=(e.clientY>175 ? e.clientY-172 : e.clientY+58)+'px'
}
// @big_o {"function":"game.advance","id":"move","n":"trail steps","m":"board width","work":"visits","model":"O(n+m)"}
function advance(from,to) {
  const before=head(), len=trail.length
  drag(puzzle,trail,from,to)
  if(head()===before) return
  redraw()
  if(won()) return celebrate()
  chime(trail.length<len ? 294 : [392,440,523,587,659][trail.length%5])
}
board.onpointerdown=e=>{
  if(finger!=null || e.button!==0 || won()) return
  e.preventDefault()
  unlock()
  const p=point(e), [cx,cy]=center()
  if(puzzle.tiles) {
    const tile=puzzle.tiles[head()]
    if(!inside(tile,p) && !tile.near.some(j=>j>=0 && inside(puzzle.tiles[j],p))) return
  } else if(Math.abs(Math.floor(p[0])-Math.floor(cx))+Math.abs(Math.floor(p[1])-Math.floor(cy))>1) return
  finger=e.pointerId
  board.setPointerCapture(finger)
  previous=p
  advance([cx,cy],p)
  magnify(e)
}
function move(e) {
  if(e.pointerId!==finger) return
  const samples=e.getCoalescedEvents?.()
  for(const sample of samples?.length ? samples : [e]) {
    const p=point(sample)
    advance(previous,p)
    previous=p
    if(finger==null) return
  }
  magnify(e)
}
board.onpointermove=move
board.onpointerup=e=>{
  if(e.pointerId===finger) { move(e); release() }
}
board.onpointercancel=board.onlostpointercapture=e=>{
  if(e.pointerId===finger) release()
}
ports.walk.subscribe(key=>{
  if(finger!=null || won()) return
  const d=Object.hasOwn(vectors,key)?vectors[key]:null
  if(!d && (key.length!==1 || !exitKeys.includes(key))) return
  unlock()
  const [x,y]=center()
  if(!puzzle.tiles) {
    if(d) advance([x,y],[x+d[0],y+d[1]])
    return
  }
  const options=exits(puzzle,head())
  let target=options[exitKeys.indexOf(key)]
  if(d) {
    let best=.38
    for(const j of options) {
      const [a,b]=center(j), dot=((a-x)*d[0]+(b-y)*d[1])/Math.hypot(a-x,b-y)
      if(dot>best) {target=j;best=dot}
    }
  }
  if(target!==undefined) advance([x,y],center(target))
})
window.addEventListener('resize',()=>{release();draw($('valley'))},{signal})
window.addEventListener('blur',release,{signal})
window.addEventListener('pagehide',e=>{
  release()
  if(e.persisted) return
  lifecycle.abort()
  board.onpointerdown=board.onpointermove=board.onpointerup=null
  board.onpointercancel=board.onlostpointercapture=null
  audio?.close()
},{signal})
let offer
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  offer=event
  ports.installState.send('offered')
},{signal})
window.addEventListener('appinstalled',()=>{
  offer=null
  ports.installState.send('installed')
},{signal})
ports.prompt.subscribe(async ()=>{
  const request=offer
  offer=null
  try {await request?.prompt()} catch {ports.installState.send('manual')}
})
draw($('valley'))
logo($('logo'))
ground=terrain(puzzle)
redraw()
updates(ports,signal,()=>({code:puzzle.code,trail,sound}))
