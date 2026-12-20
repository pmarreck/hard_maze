import assert from 'node:assert/strict'
import {kinds,checkShapes} from './new-shapes.mjs'
import {createHash} from 'node:crypto'
const {generate,drag}=await import('../'+(process.env.SITE||'web')+'/maze.mjs')

// Independently check the embedding, including the collinear subdivision
// on the Hat's long edge. Comparing all pair distances permits reflections.
function checkPatch(b) {
  const points=new Set(), segments=new Map()
  let signature
  if(kinds[b.choice]) checkShapes(b)
  for(const [i,t] of b.tiles.entries()){
    const distances=[]
    for(const [k,p] of t.points.entries()){
      points.add(String(p))
      for(const q of t.points) distances.push(Math.hypot(p[0]-q[0],p[1]-q[1]).toFixed(6))
      const q=t.points[(k+1)%t.points.length]
      segments.set([p,q].map(String).sort().join(':'),[p,q])
      const j=t.near[k]
      if(j>=0 && i!==b.tiles.length-1){
        const trail=[i]
        drag(b,trail,t.center,b.tiles[j].center)
        const open=t.near.some((v,s)=>v===j && b.cells[i] & 1<<s)
        assert.deepEqual(trail,open?[i,j]:[i])
      }
    }
    signature??=distances.sort()
    if(!kinds[b.choice]) assert.deepEqual(distances.sort(),signature)
  }
  assert.equal(points.size-segments.size+b.tiles.length,1,'no enclosed holes')
  const side=([x,y],[u,v],[a,d])=>(u-x)*(d-y)-(v-y)*(a-x)
  const lines=[...segments.values()]
  for(const [i,[a,d]] of lines.entries()) for(let j=0;j<i;j++){
    const [p,q]=lines[j]
    if(side(a,d,p)*side(a,d,q)<-1e-10)
      assert.ok(side(p,q,a)*side(p,q,d)>=-1e-10,'no crossing tile edges')
  }
}

// Compute the full graph from the polygons. Shared vertices alone are not doors.
export function route(board) {
  const {tiles,cells,n}=board
  const edges=new Map()
  const adj=tiles.map(()=>[])
  let area
  for(const [i,t] of tiles.entries()) {
    let twice=0
    if(!kinds[board.choice]) assert.equal(t.points.length,board.choice==='H'?6:14)
    for(const [j,p] of t.points.entries()){
      const q=t.points[(j+1)%t.points.length]
      twice+=p[0]*q[1]-p[1]*q[0]
      assert.ok(p.every(v=>v>=0 && v<=n))
      const k=[p,q].map(a=>a.map(v=>v.toFixed(6)).join('/')).sort().join(':')
      if(!edges.has(k)) edges.set(k,[])
      edges.get(k).push([i,j])
    }
    area??=twice
    assert.ok(twice>0)
    if(!kinds[board.choice]) assert.ok(area>0 && Math.abs(twice-area)<1e-7)
  }
  let doors=0
  for(const sides of edges.values()) {
    assert.ok(sides.length<=2)
    const [[i,j],[k,l]=[]]=sides
    if(k===undefined) assert.equal(cells[i] & 1<<j,0)
    else {
      assert.equal(!!(cells[i]&1<<j),!!(cells[k]&1<<l))
      assert.equal(tiles[i].near[j],k)
      assert.equal(tiles[k].near[l],i)
      if(cells[i]&1<<j) {adj[i].push(k); adj[k].push(i); doors++}
    }
  }
  const from=new Map([[0,null]]), queue=[0]
  for(const i of queue) for(const j of adj[i]) if(!from.has(j)) {
    from.set(j,i)
    queue.push(j)
  }
  assert.equal(queue.length,tiles.length)
  assert.equal(doors,tiles.length-1)
  const path=[]
  for(let i=tiles.length-1;i!==null;i=from.get(i)) path.unshift(i)
  return path
}

for(const key of ['H','A',...Object.keys(kinds)]) for(let level=1;level<=4;level++){
  const layouts=new Set()
  for(let seed=0;seed<24;seed++){
    const code=(kinds[key]?'HM4-':'HM3-')+level+key+'-'+seed.toString(16).toUpperCase().padStart(8,'0')
    const b=generate(code)
    assert.ok(b?.tiles,'playable tessellation for '+code)
    if(!seed) checkPatch(b)
    assert.deepEqual(generate(code),b)
    const path=route(b)
    const trail=[0]
    for(const i of path.slice(1)){
      drag(b,trail,b.tiles[trail.at(-1)].center,b.tiles[i].center)
      assert.equal(trail.at(-1),i)
    }
    assert.deepEqual(trail,path)
    layouts.add(createHash('sha256').update(JSON.stringify(b.cells)).digest('hex'))
  }
  assert.ok(layouts.size>=20,key+level+' needs variety')
}
for(const [code,hash] of Object.entries({
  'HM3-1H-00000042':'2159f54e3aa2f965611c2f64b29ae426d768c3f2b0eb01c4a7e91f33fbd93bd4',
  'HM3-1A-00000042':'ffb2516b33dc74a269182c39d8a33c16e2621f19a56d4c58a1b22e5436c270a2',
  'HM3-4A-00000042':'be6c3bcdd62a2b21a9f28ed8c9444351b88b949e71ff1ab5c715bc83a9dbfd27'
})) {
  const b=generate(code)
  assert.equal(createHash('sha256').update(JSON.stringify([b.cells,b.tiles.map(t=>t.near)])).digest('hex'),hash)
}
for(const code of ['HM2-1A-00000042','HM2-1H-00000042','HM3-1Z-00000042']) assert.equal(generate(code),null)

// Freeze the geometry as well as the spanning tree. Old shuffle codes
// must keep their original pool even when the new gallery grows.
for(const [mode,expected] of Object.entries({
  'HM3-3X':'c2ae0a30c1062ff1', 'HM4-3X':'f2a6026bc02efb35',
  'HM4-3E':'e0b766e59caaaf01', 'HM4-3J':'abc71b16bff0b64e',
  'HM4-3L':'6b3d36d711de2a45', 'HM4-3C':'193f121387c81a92',
  'HM4-3I':'d003d3a52b4b15ce', 'HM4-3V':'e081a01a89570b7b',
  'HM4-3O':'f0b82c8570070f1c', 'HM4-3F':'784cd5f38ab40aa2',
  'HM4-3W':'a57fdd01b06c4c80', 'HM4-3P':'1e5c27253a99e8e9',
  'HM4-3Y':'9e4217a84fa27a90', 'HM4-3M':'d8769bb379558dc1'
})){
  const b=generate(mode+'-00000042')
  const sig=JSON.stringify([b.style,b.cells,b.tiles?.map(t=>[t.near,t.points.map(p=>p.map(x=>Math.round(x*1e5)))])])
  assert.equal(createHash('sha256').update(sig).digest('hex').slice(0,16),expected,mode)
}
