import assert from 'node:assert/strict'
const {generate,styles}=await import('../'+(process.env.SITE||'web')+'/maze.mjs')

export const kinds={E:[3],J:[4],L:[4],C:[5],I:[3],V:[14],O:[4,8],F:[3,6],W:[3,12],P:[4],Y:[4],M:[4]}
assert.equal(styles.length,21)
for(const key of Object.keys(kinds)){
  assert.equal(generate('HM3-2'+key+'-00000042'),null)
  const maze=generate('HM4-2'+key+'-00000042')
  assert.ok(maze?.tiles,'missing shape '+key)
}

export function checkShapes(board){
  const key=board.choice
  const areas=new Set(), edges=new Set(), corners=new Set(), bearings=new Set()
  let reflex=0
  for(const {points,center,outline} of board.tiles){
    const p=points.filter(([x,y],i)=>{
      const [a,b]=points[(i+1)%points.length], [c,d]=points.at(i-1)
      return key!=='I' || Math.abs((a-x)*(d-y)-(b-y)*(c-x))>1e-6
    })
    corners.add(p.length)
    let area=0
    for(const [i,[x,y]] of p.entries()){
      const [a,b]=p[(i+1)%p.length], [c,d]=p[(i+2)%p.length]
      area+=x*b-y*a
      if((a-x)*(d-b)-(b-y)*(c-a)<-1e-6) reflex++
      const angle=Math.atan2(b-y,a-x)
      bearings.add(Math.round(((angle+Math.PI*2+.1)%Math.PI)*100))
      edges.add(Math.round(Math.hypot(a-x,b-y)*1e4))
    }
    assert.ok(area>0)
    areas.add(Math.round(area*1e4))
    if(key==='I'){
      const sides=p.map(([x,y],i)=>Math.hypot(x-p[(i+1)%3][0],y-p[(i+1)%3][1])).sort((a,b)=>a-b)
      assert.ok(Math.abs(sides[1]/sides[0]-2)<1e-6 && Math.abs(sides[2]/sides[0]-Math.sqrt(5))<1e-6)
    }
    if(key==='V') assert.equal(outline.length,112)
    const boundary=outline??points
    let winding=0
    for(const [i,[x,y]] of boundary.entries()){
      const [a,b]=boundary[(i+1)%boundary.length]
      const [u,v]=center
      winding+=Math.atan2((x-u)*(b-v)-(a-u)*(y-v),(x-u)*(a-u)+(y-v)*(b-v))
    }
    assert.ok(Math.abs(winding-2*Math.PI)<1e-6,'marker inside '+key)
  }
  assert.deepEqual([...corners].sort((a,b)=>a-b),kinds[key])
  assert.equal(areas.size,'OFWPYM'.includes(key)?2:1,board.code)
  if('EJLOFWVPM'.includes(key)) assert.equal(edges.size,1,board.code)
  if(key==='Y') assert.ok(reflex>0 && reflex<board.tiles.length)
  if(key==='I') assert.ok(bearings.size>=4)
  if(key==='L') assert.equal(bearings.size,3)
  if(key==='P') assert.equal(bearings.size,5)
  if(key==='M') assert.equal(bearings.size,4)
}
