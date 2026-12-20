import {exits} from './tiles.mjs'

// The handoff exists for a single update reload. Never restore arbitrary
// game state or turn normal launches into saved games.
// @big_o {"function":"updates.resume","id":"handoff","n":"cells","work":"generate and validate trail","model":"O(n^2)"}
export function resume(generate){
  const saved=history.state?.hardMazeUpgrade
  if(!saved) return
  const {hardMazeUpgrade,...rest}=history.state
  history.replaceState(rest,'')
  const {code,trail,sound}=saved
  const puzzle=generate(code)
  if(!puzzle || typeof sound!=='boolean' || !Array.isArray(trail) || trail[0]!==0 ||
    trail.length>puzzle.cells.length || new Set(trail).size!==trail.length) return
  const {n,tiles,cells}=puzzle
  for(let k=1;k<trail.length;k++){
    const i=trail[k-1], j=trail[k]
    if(!Number.isInteger(j) || j<0 || j>=cells.length || i===cells.length-1) return
    if(tiles) {
      if(!exits(puzzle,i).includes(j)) return
    } else {
      const side=[-n,1,n,-1].indexOf(j-i)
      if(side<0 || !(cells[i] & (1<<side))) return
    }
  }
  return {puzzle,trail,sound}
}

function activated(worker,signal){
  return new Promise((resolve,reject)=>{
    function inspect(){
      if(worker.state==='activated') resolve()
      else if(worker.state==='redundant') reject(Error('Download failed'))
      else return
      worker.removeEventListener('statechange',inspect)
    }
    worker.addEventListener('statechange',inspect,{signal})
    inspect()
  })
}

export function updates(ports,signal,save){
  const sw=navigator.serviceWorker
  const build=document.documentElement.dataset.build
  let registration
  const notify=event=>{if(!signal.aborted) ports.updateEvent.send(event)}
  const online=()=>navigator.onLine!==false
  const check=()=>{if(!document.hidden) notify('check')}
  const status=async()=>{
    // This request reads the active worker's verified cache, including
    // when a second window installed the release or we came back offline.
    if(!sw.controller) throw Error('No controller')
    const info=await (await fetch('./build.json')).json()
    const label=info.label??info.revision
    if(!label) throw Error('No build')
    return label===build?'current':'ready'
  }
  async function inspect(){
    if(!sw) return 'unsupported'
    if(!online()) return 'offline'
    registration??=await sw.register('./sw.js',{updateViaCache:'none'})
    if(registration.active && !registration.installing) await registration.update()
    const worker=registration.installing??registration.waiting??registration.active
    await activated(worker,signal)
    return status()
  }
  ports.checkUpdate.subscribe(async id=>{
    const report=value=>{if(!signal.aborted) ports.updateResult.send([id,value])}
    const timer=setTimeout(()=>report('error'),45000)
    try { report(await inspect()) }
    catch {registration=undefined; report(online()?'error':'offline')}
    finally {clearTimeout(timer)}
  })
  ports.applyUpdate.subscribe(()=>{
    try {
      history.replaceState({...history.state,hardMazeUpgrade:save()},'')
      location.reload()
    } catch { notify('reload-failed') }
  })
  sw?.addEventListener('controllerchange',async()=>{
    try {
      await activated(sw.controller,signal)
      if(await status()==='ready') notify('ready')
    } catch { notify('failed') }
  },{signal})
  window.addEventListener('focus',check,{signal})
  window.addEventListener('online',check,{signal})
  window.addEventListener('offline',()=>notify('offline'),{signal})
  document.addEventListener('visibilitychange',check,{signal})
  const timer=setInterval(check,60*60*1000)
  signal.addEventListener('abort',()=>clearInterval(timer),{once:true})
  notify('check')
}
