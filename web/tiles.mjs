import {makePatch} from "./patch.mjs"
// Coordinates on the triangular lattice are [x, y * sqrt(3)] in the plane.
// Each straight double edge of a Hat is split so all contacts are whole
// edges. See Smith et al., An aperiodic monotile, Fig. 2.11 (H7/H8).
const outline=[[0,0],[2,0],[3,1],[6,0],[9,1],[8,2],[9,3],
  [6,4],[6,6],[4,6],[3,5],[2,4],[3,3],[0,2]]
const hat={points:outline,center:[5.25,2.25],hub:[4,2]}
const root3=Math.sqrt(3)

// @big_o {"function":"tiles.transform","id":"rigid","n":"sides","work":"vertices","model":"O(n)"}
function transform({points,center,hub},f) {
  return {points:points.map(f),center:f(center),hub:f(hub)}
}

// Build one H8 supertile from seven smaller patches. The fourth child
// is H7. The first six children form the companion H7 at the next scale.
// @big_o {"function":"tiles.substitute","id":"inflate","n":"hats","work":"transformed hats","model":"O(n)"}
function substitute({eight,seven,anchors}) {
  const parts=[eight], corners=[anchors]
  for(let k=1;k<=6;k++) {
    const turns=[0,1,2,0,4,5,0][k]
    const rotate=([x,y])=>{
      for(let r=0;r<turns;r++) [x,y]=[(x-3*y)/2,(x+y)/2]
      return [x,y]
    }
    const [a,b]=corners[k-1][k===3?1:k===4?2:0]
    const [c,d]=rotate(anchors[k===3?1:2])
    const move=p=>{
      const [x,y]=rotate(p)
      return [x+a-c,y+b-d]
    }
    corners.push(anchors.map(move))
    parts.push((k===3?seven:eight).map(t=>transform(t,move)))
  }
  return {eight:parts.flat(), seven:parts.slice(0,6).flat(),
    anchors:[corners[1][3],corners[2][0],corners[4][3],corners[6][0]]}
}

function patch() {
  const mirror=transform(hat,([x,y])=>[x-6,6-y])
  mirror.points.reverse()
  let pair={eight:[hat],seven:[hat,mirror],anchors:[1,3,9,13].map(i=>outline[i])}
  for(let step=0;step<3;step++) pair=substitute(pair)
  return pair.eight
}

// @big_o {"function":"tiles.honeycomb","id":"hexes","n":"columns","work":"tiles","model":"O(n^2)"}
function honeycomb(n) {
  const points=[[2,0],[1,1],[-1,1],[-2,0],[-1,-1],[1,-1]]
  const tiles=[]
  for(let x=0;x<n;x++) for(let y=0;y<n-(x%2);y++) {
    const center=[x*3,y*2+x%2]
    tiles.push({center,hub:center,points:points.map(([u,v])=>[u+center[0],v+center[1]])})
  }
  return tiles
}

// @big_o {"function":"tiles.connect","id":"seams","n":"tiles","work":"edge lookups","model":"O(n)","basis":"expected"}
function connect(tiles) {
  const edges=new Map()
  for(const [i,t] of tiles.entries()) {
    t.near=t.points.map(()=>-1)
    t.reverse=t.points.map(()=>-1)
    for(const [j,p] of t.points.entries()) {
      const q=t.points[(j+1)%t.points.length]
      const mate=edges.get(q+';'+p)
      if(!mate) edges.set(p+';'+q,[i,j])
      else {
        const [k,l]=mate
        t.near[j]=k
        t.reverse[j]=l
        tiles[k].near[l]=i
        tiles[k].reverse[l]=j
      }
    }
  }
}

// Take a compact patch of whole hats, growing through edge contacts.
// @big_o {"function":"tiles.hats","id":"crop","n":"patch size","work":"frontier comparisons","model":"O(n^2)"}
function hats(count) {
  const all=patch()
  connect(all)
  const [cx,cy]=[0,1].map(i=>all.reduce((a,t)=>a+t.center[i],0)/all.length)
  const dist=all.map(({center:[x,y]})=>Math.max(Math.abs(x-cx),root3*Math.abs(y-cy)))
  const frontier=new Set([dist.indexOf(Math.min(...dist))]), used=new Set()
  while(used.size<count){
    let i
    for(const j of frontier) if(i===undefined || dist[j]<dist[i]) i=j
    frontier.delete(i)
    used.add(i)
    for(const j of all[i].near) if(j>=0 && !used.has(j)) frontier.add(j)
  }
  return Array.from(used,i=>all[i])
}

// @big_o {"function":"tiles.mesh","id":"geometry","n":"tiles","work":"vertices and comparisons","model":"O(n^2)"}
function mesh(kind,level,n) {
  const raw=kind==='H'?honeycomb(n):hats([16,32,54,84][level-1])
  const points=raw.flatMap(t=>t.points)
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1])
  const w=Math.max(...xs)-Math.min(...xs), h=Math.max(...ys)-Math.min(...ys)
  const s=(n-.24)/Math.max(w,h*root3)
  const ox=Math.min(...xs)+w/2, oy=Math.min(...ys)+h/2
  const project=([x,y])=>[n/2+(x-ox)*s,n/2+(y-oy)*s*root3]
  const rank=({center:[x,y]})=>x+root3*y
  raw.sort((a,b)=>rank(a)-rank(b))
  connect(raw)
  return raw.map(t=>({...transform(t,project),near:t.near,reverse:t.reverse}))
}

// @big_o {"function":"tiles.carve","id":"tileTree","n":"tiles","work":"neighbor checks","model":"O(n)"}
function carve(tiles,pick,mix) {
  const cells=new Uint16Array(tiles.length)
  const parent=new Int32Array(tiles.length).fill(-1), active=[0]
  const degree=new Uint8Array(tiles.length)
  while(active.length){
    const k=pick(10)<mix ? pick(active.length) : active.length-1
    const i=active[k], tile=tiles[i], choices=[]
    for(const [side,j] of tile.near.entries()) {
      if(j>0 && parent[j]===-1) choices.push(side)
    }
    if(choices.length===0) {
      active[k]=active.at(-1)
      active.pop()
      continue
    }
    const side=choices[pick(choices.length)], j=tile.near[side]
    parent[j]=i
    degree[i]++
    degree[j]++
    cells[i]|=1<<side
    cells[j]|=1<<tile.reverse[side]
    active.push(j)
  }
  let score=0
  for(let i=tiles.length-1;i>=0;i=parent[i]) score+=1+2*Math.max(0,degree[i]-2)
  return {cells,score}
}

// @big_o {"function":"tiles.tessellate","id":"tiling","n":"tiles","work":"geometry and carving","model":"O(n^2)"}
export function tessellate(kind,level,pick) {
  const n=kind==='H'?[5,8,11,14][level-1]:[4,6,8,10][level-1]
  const tiles=kind==='H' || kind==='A'?mesh(kind,level,n):makePatch(kind,level,n,connect)
  let best
  for(let i=0;i<12;i++){
    const candidate=carve(tiles,pick,[8,5,3,1][level-1])
    const target=[2.5,4,6][level-1]*n
    const rank=level===4?candidate.score:-Math.abs(candidate.score-target)
    if(!best || rank>best.rank) best={...candidate,rank}
  }
  return {tiles,n,cells:best.cells,pattern:kind}
}

// @big_o {"function":"tiles.inside","id":"polygon","n":"sides","work":"ray crossings","model":"O(n)"}
export function inside(tile,[x,y]) {
  const points=tile.outline??tile.points
  let odd=false
  let [a,b]=points.at(-1)
  for(const [u,v] of points) {
    if((v>y)!==(b>y) && x<(a-u)*(y-v)/(b-v)+u) odd=!odd
    a=u
    b=v
  }
  return odd
}

// @big_o {"function":"tiles.exits","id":"doors","n":"sides","work":"mask tests","model":"O(n)"}
export function exits({tiles,cells},i) {
  return tiles[i].near.filter((j,k)=>cells[i] & (1<<k))
}

// The first boundary crossed after t, ignoring touches along an edge.
// @big_o {"function":"tiles.crossing","id":"crossing","n":"sides","work":"intersections","model":"O(n)"}
function crossing(tile,[x,y],dx,dy,t) {
  const points=tile.outline??tile.points
  let best=1, side=-1
  for(const [k,[a,b]] of points.entries()) {
    const [u,v]=points[(k+1)%points.length]
    const ex=u-a, ey=v-b, det=dx*ey-dy*ex
    if(det<=1e-10) continue
    const time=((a-x)*ey-(b-y)*ex)/det
    const along=((a-x)*dy-(b-y)*dx)/det
    if(time>t+1e-9 && time<best && along>0 && along<1) {
      side=tile.outline?Math.floor(k/8):k
      best=time
    }
  }
  return [best,side]
}

// A Hat is concave. A center-to-center swipe can leave both tiles.
// Direct moves always take their shared doorway. Longer strokes walk
// the actual segment first, then recover from overshoots along open edges.
// @big_o {"function":"tiles.travel","id":"tileDrag","n":"board width","work":"neighbor tests","model":"O(n)"}
export function travel(board,trail,from,to,visit) {
  const {tiles,n}=board
  let time=0
  const dx=to[0]-from[0], dy=to[1]-from[1]
  let tracing=inside(tiles[trail.at(-1)],from)
  for(let k=0;k<12*n;k++){
    const i=trail.at(-1)
    if(i===tiles.length-1 || inside(tiles[i],to)) break
    const open=exits(board,i)
    const target=tiles[i].near.find(j=>j>=0 && inside(tiles[j],to))
    if(target!==undefined) {
      if(open.includes(target)) visit(trail,target)
      break
    }
    if(tracing) {
      const [t,side]=crossing(tiles[i],from,dx,dy,time)
      const j=tiles[i].near[side]
      if(open.includes(j)) {
        visit(trail,j)
        time=t
        continue
      }
      tracing=false
    }
    const distance=j=>Math.hypot(tiles[j].center[0]-to[0],tiles[j].center[1]-to[1])
    let best=distance(i)-.06, next
    for(const j of open) if(distance(j)<best) {
      next=j
      best=distance(j)
    }
    if(next===undefined) break
    visit(trail,next)
  }
}

// @big_o {"function":"tiles.edgePoints","id":"profile","n":"samples per side","work":"samples","model":"O(n)"}
export function edgePoints(t,k) {
  const end=t.points[(k+1)%t.points.length]
  return t.outline ? [...t.outline.slice(k*8,k*8+8),end] : [t.points[k],end]
}
