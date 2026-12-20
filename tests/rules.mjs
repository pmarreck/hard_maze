import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const src = process.env.SITE || 'web'
const file = './'+src+'/maze.mjs'
const api = existsSync(file) ? await import('../'+file) : {}
const first = api.generate?.('HM1-1-00000000')
assert.equal(first?.cells.length, 36, 'first puzzle must be a playable 6 by 6 board')
const {generate, trace} = api
for (const code of ['', 'HM1-4-ABCDEFGH', 'HM2-1-00000000', 'HM1-0-00000000',
  'HM1-5-00000000','HM1-1-FFFFFFFFF','HM1-1-00000000\n',null]) assert.equal(generate(code), null)

// Independent graph walk using coordinates, without calling game movement.
export function solve({n, cells}) {
  assert.equal(cells.length, n*n)
  let edges = 0
  const from = new Map([[0,null]]), todo = [0]
  for (const i of todo) {
    assert.ok(cells[i] > 0 && cells[i] <= 15)
    for (const [dx,dy,bit,back] of [[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]]) {
      if (!(cells[i]&bit)) continue
      const x = i%n+dx, y = Math.floor(i/n)+dy, j = y*n+x
      assert.ok(x>=0 && x<n && y>=0 && y<n)
      assert.ok(cells[j]&back)
      edges++
      if (!from.has(j)) { from.set(j,i); todo.push(j) }
    }
  }
  assert.equal(todo.length, n*n)
  assert.equal(edges,2*(n*n-1))
  const path = []
  for(let i=n*n-1;i!==null;i=from.get(i)) path.unshift(i)
  return path
}
const digest = b => createHash('sha256').update(b.cells).digest('hex')
for (let level=1; level<=4; level++) {
  const styles = new Set(), boards = new Set()
  let total = 0, forks = 0
  for(let i=0;i<128;i++){
    const code = 'HM1-'+level+'-'+i.toString(16).padStart(8,'0').toUpperCase()
    const b = generate(code), {cells,n} = b, path = solve(b)
    assert.equal(n,[0,6,9,12,16][level])
    assert.deepEqual(b,generate(code))
    styles.add(b.style)
    boards.add(digest(b))
    total += path.length
    forks += path.filter(j=>cells[j].toString(2).replaceAll('0','').length>=3).length
    const trail=[0]
    const point = i=>[i%n+.5,Math.floor(i/n)+.5]
    for (const i of path.slice(1)) trace(b,trail,point(trail.at(-1)),point(i))
    assert.deepEqual(trail,path)
  }
  assert.equal(styles.size,4)
  assert.ok(boards.size>120)
  console.log('Level',level,'mean cells and junctions on solution',total/128,forks/128)
  assert.ok(total/128 >= [0,11,18,30,48][level])
}
const lane = {n:4, cells:[2,10,8,0,0,0,0,0,0,0,0,0,0,0,0,0]}
let trail=[0]
trace(lane,trail,[.5,.5],[3.6,.5])
assert.deepEqual(trail,[0,1,2])
trace(lane,trail,[3.6,.5],[.5,.5])
assert.deepEqual(trail,[0,1,2], 'must return to the fox after drifting behind a wall')
trace(lane,trail,[2.5,.5],[.5,.5])
assert.deepEqual(trail,[0])
trace(lane,trail,[.5,.5],[1.5,1.5])
assert.deepEqual(trail,[0], 'no slipping through corners')
trace(lane,trail,[.5,.5],[10000,.5])
assert.deepEqual(trail,[0,1,2])

for (const [code,hash] of Object.entries({
  'HM1-1-00000000':'bb1c43ef94a3d2e2bbd2bd4a5650894518e1491717df91a6e32beacdefa038a4',
  'HM1-2-00000001':'365b7bbab8f2972f131f130841beb7ee6c53d6f2cebeb6faff765236fb7f9f54',
  'HM1-1-00000004':'48c650c861af86cb838afa018dbfb8bbae499fb8eeebe5d80ebde1f0e37bd751',
  'HM1-4-00000007':'f66a8417fd49f383b9f8b7c66685d53b9081abb1869a410d153c8773f524d70e'
})) assert.equal(digest(generate(code)),hash)
