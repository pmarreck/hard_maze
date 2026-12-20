import {generate,levels,drag,styles} from './maze.mjs'
import {logo,terrain,render} from './art.mjs'
import {draw} from './valley.mjs'

const $=id=>document.getElementById(id)
const board=$('board'), map=$('map'), zoom=$('zoom')
let puzzle, ground, trail, finger, previous, difficulty, sound=true, audio
const head=()=>trail.at(-1)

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
$('sound').onclick=()=>{
  sound=!sound
  $('sound').setAttribute('aria-pressed',sound)
  if(sound) { unlock(); chime(660) }
  else audio?.suspend()
}

function release() {
  if(finger!=null && board.hasPointerCapture(finger)) board.releasePointerCapture(finger)
  finger=null
  zoom.hidden=true
}

function win() {
  release()
  $('pad').hidden=true
  $('hint').textContent='Star found!'
  $('win').hidden=false
  $('sparks').replaceChildren()
  for(let i=0;i<32;i++) {
    const s=document.createElement('i'), x=Math.random()*94, y=Math.random()*92
    s.style.left=x+'%'
    s.style.top=y+'%'
    s.style.setProperty('--x',(47-x)*map.clientWidth/100+'px')
    s.style.setProperty('--y',(46-y)*map.clientWidth/100+'px')
    s.textContent='✦'
    s.style.color=['#ffe025','#fff','#9bff9e','#ff9581'][i%4]
    $('sparks').append(s)
  }
  ;[523,659,784,1047,988,1319].forEach((hz,i)=>chime(hz,i*.105,.09))
  $('next').focus({preventScroll:true})
}

function redraw() {
  render(map,ground,puzzle,trail)
  board.dataset.head=head()
}

// @big_o {"function":"game.start","id":"setup","n":"cells","work":"wall segments","model":"O(n)"}
function start(next) {
  release()
  puzzle=next
  trail=[0]
  ground=terrain(puzzle)
  $('level').textContent=levels[puzzle.level-1]
  $('pad').hidden=puzzle.level<3
  $('hint').textContent='Drag the fox to the star!'
  $('win').hidden=true
  redraw()
  flip(false)
}

function fresh(level,choice=puzzle?.choice ?? 'X') {
  let seed=crypto.getRandomValues(new Uint32Array(1))[0]
  if(puzzle && seed===parseInt(puzzle.code.slice(-8),16)) seed=(seed+1)>>>0
  start(generate('HM2-'+level+choice+'-'+seed.toString(16).padStart(8,'0').toUpperCase()))
}

const options=[{key:'X',name:'Shuffle'},...styles]
let choice
function choose(key) {
  choice=key
  $('chosen').textContent=options.find(o=>o.key===key).name
  for(const b of $('gallery').children) b.setAttribute('aria-pressed',b.value===key)
}
function showTypes() {
  if(!$('gallery').childElementCount) {
    for(const {key,name} of options) {
      const button=document.createElement('button')
      button.value=key
      button.textContent=name
      if(key==='X') {
        const icon=document.createElement('span')
        icon.setAttribute('aria-hidden','true')
        icon.textContent='?'
        button.prepend(icon)
      } else {
        const preview=terrain(generate('HM2-2'+key+'-ABCD0123'))
        preview.setAttribute('aria-hidden','true')
        button.prepend(preview)
      }
      button.onclick=()=>{
        choose(key)
        $('types').close()
      }
      $('gallery').append(button)
    }
  }
  choose(choice)
  $('types').showModal()
}
$('type').onclick=showTypes
$('close-types').onclick=()=>$('types').close()

function select(level) {
  difficulty=level
  ;[...$('levels').children].forEach((b,i)=>b.setAttribute('aria-pressed',level===i+1))
}
function flip(open) {
  release()
  document.body.classList.toggle('flipped',open)
  $('settings').inert=!open
  $('play').inert=$('tools').inert=open
  if(open) {
    $('seed').value=puzzle.code
    $('current-type').textContent=styles[puzzle.style].name
    choose(puzzle.choice)
    $('error').textContent=''
    $('copy').textContent='Copy'
    select(puzzle.level)
    $('back').focus({preventScroll:true})
  } else if(!$('win').hidden) $('next').focus({preventScroll:true})
  else if(document.activeElement!==document.body) board.focus({preventScroll:true})
}
levels.forEach((name,i)=>{
  const button=document.createElement('button')
  button.textContent=name
  button.onclick=()=>select(i+1)
  $('levels').append(button)
})
$('flip').onclick=()=>flip(true)
$('back').onclick=()=>flip(false)
$('fresh').onclick=()=>fresh(difficulty,choice)
$('new').onclick=$('next').onclick=()=>fresh(puzzle.level)
$('seed').oninput=()=>{
  $('error').textContent=''
  $('copy').textContent='Copy'
}
$('copy').onclick=async()=>{
  $('seed').value=puzzle.code
  $('error').textContent=''
  try {
    await navigator.clipboard.writeText(puzzle.code)
    $('copy').textContent='Copied!'
  } catch {
    $('seed').select()
    $('error').textContent='Select Copy to share this seed.'
  }
}
$('share').onsubmit=e=>{
  e.preventDefault()
  const next=generate($('seed').value.trim().toUpperCase())
  if(next) start(next)
  else $('error').textContent='Try a seed like HM2-1R-1234ABCD.'
}

function point(e) {
  const r=board.getBoundingClientRect()
  return [(e.clientX-r.left)*puzzle.n/r.width,(e.clientY-r.top)*puzzle.n/r.height]
}
function center() {
  return [head()%puzzle.n+.5,Math.floor(head()/puzzle.n)+.5]
}
function magnify(e) {
  if(e.pointerType==='mouse' || finger==null) return
  zoom.hidden=false
  const c=zoom.getContext('2d'), [x,y]=center(), u=576/puzzle.n
  c.imageSmoothingEnabled=false
  c.clearRect(0,0,220,220)
  c.drawImage(map,32+(x-1.5)*u,32+(y-1.5)*u,3*u,3*u,0,0,220,220)
  zoom.style.left=Math.max(6,Math.min(innerWidth-118,e.clientX-56))+'px'
  zoom.style.top=(e.clientY>175 ? e.clientY-172 : e.clientY+58)+'px'
}
// @big_o {"function":"game.advance","id":"move","n":"trail steps","m":"board width","work":"visits","model":"O(n+m)"}
function advance(from,to) {
  const before=head(), len=trail.length
  drag(puzzle,trail,from,to)
  if(head()===before) return
  redraw()
  if(head()===puzzle.cells.length-1) return win()
  $('hint').textContent='Lift and resume at the fox'
  chime(trail.length<len ? 294 : [392,440,523,587,659][trail.length%5])
}
board.onpointerdown=e=>{
  if(finger!=null || e.button!==0 || !$('win').hidden) return
  e.preventDefault()
  unlock()
  const [x,y]=point(e), [cx,cy]=center()
  const distance=Math.abs(Math.floor(x)-Math.floor(cx))+Math.abs(Math.floor(y)-Math.floor(cy))
  if(distance>1) return
  finger=e.pointerId
  board.setPointerCapture(finger)
  previous=[x,y]
  if(distance===1) advance([cx,cy],previous)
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
const directions={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0]}
function step([dx,dy]) {
  if(finger!=null || !$('win').hidden) return
  unlock()
  const [x,y]=center()
  advance([x,y],[x+dx,y+dy])
}
for(const [key,d] of Object.entries(directions)) {
  const button=document.createElement('button')
  button.setAttribute('aria-label','Move '+key.slice(5).toLowerCase())
  button.textContent={ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓'}[key]
  button.onclick=()=>step(d)
  $('pad').append(button)
}
window.onkeydown=e=>{
  if($('install-help').open || $('types').open) return
  if(!$('settings').inert) {
    if(e.key==='Escape') flip(false)
    return
  }
  if(!Object.hasOwn(directions,e.key)) return
  e.preventDefault()
  step(directions[e.key])
}
window.onresize=()=>{ release();draw($('valley')) }
window.onblur=release
let installOffer
const help=$('install-help'), installNow=$('install-now')
function installed() {
  installOffer=null
  installNow.hidden=true
  $('install-info').textContent='HardMaze is installed. You can play offline!'
}
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  installOffer=event
  installNow.hidden=false
})
window.addEventListener('appinstalled',installed)
if(matchMedia('(display-mode: standalone)').matches || navigator.standalone) installed()
$('install').onclick=()=>{
  release()
  help.showModal()
}
$('close-help').onclick=()=>help.close()
installNow.onclick=async()=>{
  const offer=installOffer
  installOffer=null
  installNow.hidden=true
  try {
    await offer.prompt()
  } catch {
    $('install-info').textContent='Use the steps below to install from your browser.'
  }
}
draw($('valley'))
logo($('logo'))
fresh(1)
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')
