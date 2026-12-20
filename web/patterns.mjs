import {spectres} from "./spectre.mjs"
// All constructors return Euclidean polygons. Shared edges are matched
// after snapping the vertices once, before fitting the patch to the board.
const root3=Math.sqrt(3), phi=(1+Math.sqrt(5))/2
const polar=(a,r=1)=>[r*Math.cos(a),r*Math.sin(a)]
const add=([x,y],[u,v])=>[x+u,y+v]
const mix=([x,y],[u,v],t=.5)=>[x+(u-x)*t,y+(v-y)*t]
export const snap=p=>p.map(x=>Math.round(x*1e7)/1e7)
const polygon=(center,n,start=0,r=1)=>Array.from({length:n},(_,i)=>add(center,polar(start+i*2*Math.PI/n,r)))

// Each side of a square on a checkerboard owns a Cairo pentagon.
// Alternate the direction of the short segment linking the two Y joints.
function cairo(x,y) {
  const a=1/root3, b=2-a
  const right=[[2,0],[3,a],[3,b],[2,2],[b,1]]
  const top=[[0,0],[1,-a],[2,0],[b,1],[a,1]]
  return [right,top].map(points=>points.map(([u,v])=>
    (x+y)%2 ? [2*x+2-v,2*y+2-u] : [2*x+u,2*y+v]))
}

// @big_o {"function":"patterns.lattice","id":"repeat","n":"radius","work":"polygons","model":"O(n^2)"}
function lattice(kind,n) {
  const out=[]
  for(let x=-n;x<=n;x++) for(let y=-n;y<=n;y++) {
    const c=[x+y/2,y*root3/2]
    switch(kind) {
      case 'E': {
        const r=add(c,[1,0]), b=add(c,[.5,root3/2])
        out.push([c,r,b],[b,r,add(b,[1,0])])
        break
      }
      case 'J':
        out.push([[0,1],[-.7,0],[0,-1],[.7,0]].map(p=>add(p,[.7*(x-y),x+y])))
        break
      case 'L': {
        const o=[1.5*x,root3*(y+x/2)], hex=polygon(o,6)
        for(const i of [0,2,4]) out.push([o,hex[i],hex[i+1],hex[(i+2)%6]])
        break
      }
      case 'C':
        out.push(...cairo(x,y))
        break
      case 'O': {
        const d=1+Math.SQRT2
        out.push(polygon([x*d,y*d],8,Math.PI/8,.5/Math.sin(Math.PI/8)),
          polygon([(x+.5)*d,(y+.5)*d],4,0,Math.SQRT1_2))
        break
      }
      case 'F':
      case 'W': {
        const hex=kind==='F', a=Math.PI/12, d=hex?2:1/Math.tan(a)
        const o=c.map(v=>v*d)
        out.push(hex?polygon(o,6):polygon(o,12,a,.5/Math.sin(a)))
        for(const sign of [-1,1]) {
          const middle=add(o,[d/2,sign*d/(2*root3)])
          out.push(polygon(middle,3,-sign*Math.PI/2,1/root3))
        }
        break
      }
      default: throw Error('Unknown lattice '+kind)
    }
  }
  return out
}

// De Bruijn dual grids. Two intersecting grid lines supply the directions
// of one rhombus. The other strips select the rhombus's lattice address.
// @big_o {"function":"patterns.grid","id":"rhombs","n":"lines per family","work":"intersections","model":"O(n^2)"}
function grid(five,n) {
  const offsets=five?[.17,.28,-.23,.09,-.31]:[.5,.5,.5,.5]
  const dirs=offsets.map((_,i)=>polar(i*Math.PI*(five?2/5:1/4)))
  const out=[]
  for(const [i,[a,b]] of dirs.entries()) for(let j=0;j<i;j++){
    const [c,d]=dirs[j], det=a*d-b*c
    for(let u=-n;u<=n;u++) for(let v=-n;v<=n;v++){
      const r=u-offsets[i], s=v-offsets[j]
      const x=(r*d-s*b)/det, y=(a*s-c*r)/det
      if(Math.max(Math.abs(x),Math.abs(y))>n-1) continue
      let p=[0,0]
      for(const [k,[h,l]] of dirs.entries()){
        const m=k===i?u:k===j?v:Math.ceil(h*x+l*y+offsets[k])
        p=add(p,[m*h,m*l])
      }
      out.push([p,add(p,dirs[i]),add(add(p,dirs[i]),dirs[j]),add(p,dirs[j])])
    }
  }
  return out
}

// Radin's pinwheel. Corners are ordered right angle, short leg, long leg.
// @big_o {"function":"patterns.pinwheel","id":"radin","n":"final triangles","work":"child triangles","model":"O(n)"}
function pinwheel() {
  let tiles=[[[0,0],[0,25],[50,0]]]
  for(let i=0;i<4;i++) tiles=tiles.flatMap(([o,s,l])=>{
    const a=mix(s,l,.2), b=mix(s,l,.6), m=mix(o,l), v=mix(o,a)
    return [[a,s,o],[v,o,m],[v,a,m],[b,m,a],[b,m,l]]
  })
  // Split every long leg into two unit edges for T-junctions.
  return tiles.map(([o,s,l])=>[o,s,l,mix(o,l)])
}

// P2 sun. Split each half kite into two half kites and a half dart,
// each half dart into one of each. Pair halves across the symmetry axis.
// @big_o {"function":"patterns.kites","id":"penrose","n":"final triangles","work":"triangles","model":"O(n)","basis":"expected"}
function kites() {
  let halves=Array.from({length:10},(_,i)=>{
    const b=polar(i*Math.PI/5,24), c=polar((i+1)*Math.PI/5,24)
    return [true,[0,0],...(i%2?[b,c]:[c,b])]
  })
  for(let i=0;i<5;i++) halves=halves.flatMap(([acute,a,b,c])=>{
    if(acute) {
      const p=mix(b,a,1/phi), q=mix(a,c,1/phi)
      return [[true,b,p,q],[true,b,c,q],[false,a,q,p]]
    }
    const p=mix(a,b,1/phi)
    return [[true,a,p,c],[false,b,c,p]]
  })
  const pending=new Map(), out=[]
  for(const [acute,a,b,c] of halves) {
    const key=[acute,snap(a),snap(c)].join(':')
    if(pending.has(key)) out.push([a,b,c,pending.get(key)])
    else pending.set(key,b)
  }
  return out
}

export function polygons(kind) {
  if(kind==='P' || kind==='M') return grid(kind==='P',6)
  if(kind==='Y') return kites()
  if(kind==='I') return pinwheel()
  if(kind==='V') return spectres()
  return lattice(kind,8)
}
