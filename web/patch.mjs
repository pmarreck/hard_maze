import {polygons,snap} from './patterns.mjs'

// Each set has the same geometry for a given size. Only passages depend
// on the random stream. Cache at most four meshes per generator.
const cache=new Map()
const norm=([x,y],[u,v])=>Math.hypot(u-x,v-y)
const mean=points=>[0,1].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length)
const cross=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x)
const round=x=>Math.round(x*1e6)

// Keep the marker and the trail hub inside narrow triangles, darts and
// Spectres. A triangle's incenter is weighted by opposite edge length.
// @big_o {"function":"patch.cell","id":"centers","n":"sides","work":"edge distances","model":"O(n)"}
function cell(kind,polygon) {
  let points=polygon.map(snap)
  let center=mean(points)
  if(kind==='I' || points.length===3){
    const [a,b,c]=points, weights=[norm(b,c),norm(c,a),norm(a,b)]
    center=[0,1].map(j=>weights.reduce((s,w,i)=>s+w*points[i][j],0)/weights.reduce((s,w)=>s+w))
  }
  if(kind==='Y') center=mean([points[0],points[2]])
  if(kind==='V') center=mean([points[1],points[8],points[13],points[4]])
  const area=points.reduce((sum,p,i)=>sum+cross(p,points[(i+1)%points.length],center),0)
  if(area<0) points.reverse()
  const radius=Math.min(...points.map((p,i)=>{
    const q=points[(i+1)%points.length]
    return cross(p,q,center)/norm(p,q)
  }))
  return {points,center,hub:center,radius}
}

// A new cell must meet the patch along exactly one connected arc.
// Count shared vertices and edges to exclude gaps and pinched corners.
// @big_o {"function":"patch.crop","id":"compact","n":"patch cells","work":"frontier tests","model":"O(n^2)"}
function crop(all,count){
  const [x,y]=mean(all.map(t=>t.center))
  const cost=all.map(({center:[u,v]})=>round(Math.max(Math.abs(u-x),Math.abs(v-y))+.07*Math.hypot(u-x,v-y)))
  const used=new Set(), vertices=new Set(), frontier=new Set([cost.indexOf(Math.min(...cost))])
  while(used.size<count) {
    let best
    for(const i of frontier){
      if(best!==undefined && cost[i]>=cost[best]) continue
      const t=all[i]
      if(used.size && t.points.filter(p=>vertices.has(String(p))).length!==1+t.near.filter(j=>used.has(j)).length) continue
      best=i
    }
    if(best===undefined) throw Error('Incomplete tiling')
    frontier.delete(best)
    used.add(best)
    const t=all[best]
    for(const p of t.points) vertices.add(String(p))
    for(const j of t.near) if(j>=0 && !used.has(j)) frontier.add(j)
  }
  return Array.from(used,i=>all[i])
}

// @big_o {"function":"patch.makePatch","id":"mesh","n":"patch cells","work":"frontier and edges","model":"O(n^2)"}
export function makePatch(kind,level,n,connect) {
  const key=kind+level
  if(cache.has(key)) return cache.get(key)
  const sizes=({E:[36,64,104,162],V:[15,30,50,78],W:[24,45,78,117]})[kind] ?? [26,54,96,156]
  const all=polygons(kind).map(points=>cell(kind,points))
  connect(all)
  const tiles=crop(all,sizes[level-1])
  const points=tiles.flatMap(t=>t.points)
  const bounds=[0,1].map(i=>{
    const values=points.map(p=>p[i])
    return [Math.min(...values),Math.max(...values)]
  })
  const scale=(n-.24)/Math.max(...bounds.map(([a,b])=>b-a))
  const project=p=>p.map((v,i)=>n/2+(v-(bounds[i][0]+bounds[i][1])/2)*scale)
  const rank=({center:[x,y]})=>round(x+y)
  tiles.sort((a,b)=>rank(a)-rank(b))
  // Keep the two permanent markers in spacious cells on mixed grids.
  if('OFW'.includes(kind)) {
    const large=t=>t.points.length>=6
    tiles.unshift(...tiles.splice(tiles.findIndex(large),1))
    tiles.push(...tiles.splice(tiles.findLastIndex(large),1))
  }
  connect(tiles)
  const mesh=tiles.map(t=>{
    const points=t.points.map(project)
    const tile={...t,points,center:project(t.center),hub:project(t.hub),radius:t.radius*scale}
    if(kind==='V'){
      // The same half-turn-symmetric S on every edge. Reversing
      // traversal at a shared edge reproduces the identical boundary.
      tile.outline=points.flatMap(([x,y],i)=>{
        const [u,v]=points[(i+1)%points.length]
        return [0,.085,.105,.07,0,-.07,-.105,-.085].map((h,j)=>
          [x+(u-x)*j/8-(v-y)*h,y+(v-y)*j/8+(u-x)*h])
      })
    }
    return tile
  })
  cache.set(key,mesh)
  return mesh
}
