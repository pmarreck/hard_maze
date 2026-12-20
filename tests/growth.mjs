import assert from 'node:assert/strict'
import {score,trace,drag} from '../web/maze.mjs'

// Count the real cell accesses. Use a comb with the spine across the top.
function measure(n) {
  let reads=0
  const cells=new Proxy({}, {get(_,key){
    if (key==='length') return n*n
    reads++
    const i=+key
    return (i<n ? (i?8:0)|(i<n-1?2:0) : 1) | (i<n*(n-1)?4:0)
  }})
  assert.equal(score(cells,n),4*n-5)
  const scoring=reads, path=[0]
  trace({n,cells},path,[.5,.5],[n-.5,.5])
  assert.equal(path.length,n)
  const straight=reads-scoring
  const recovered=[0]
  drag({n,cells},recovered,[.5,-.5],[n-.5,-.5])
  assert.deepEqual(recovered,path)
  return [scoring,straight,reads-scoring-straight]
}
function gate(sizes,work) {
  for(let i=1;i<work.length;i++) assert.ok(work[i]/work[i-1]<=sizes[i]/sizes[i-1]*1.25,'growth')
  assert.deepEqual(work,sizes,'fixed work')
}
const widths=[8,16,32,64], samples=widths.map(measure)
gate(widths.map(n=>4*n*n+2*n-1),samples.map(x=>x[0]))
gate(widths.map(n=>n-1),samples.map(x=>x[1]))
gate(widths.map(n=>n-1),samples.map(x=>x[2]))
assert.throws(()=>gate(widths,widths.map(n=>n*n)),/growth/)
assert.throws(()=>gate(widths,widths.map(n=>2*n)),/fixed work/)
