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

// When the pointer overshoots into column 5 the fox hits a hedge in
// column 4. Sliding down in column 5 should take the open south passage.
const {drag}=api
const overshoot=[0]
drag(first,overshoot,[.5,.5],[5.5,.5])
assert.deepEqual(overshoot,[0,1,2,3,4])
drag(first,overshoot,[5.5,.5],[5.5,1.5])
assert.deepEqual(overshoot,[0,1,2,3,4,10], 'follow past a corner without touching the fox again')
drag(first,overshoot,[5.5,1.5],[5.5,2.5])
assert.deepEqual(overshoot,[0,1,2,3,4,10,16,17])
const stuck=[0]
drag(first,stuck,[.5,.5],[.5,2.5])
assert.deepEqual(stuck,[0], 'no automatic detour around a wall')
drag(first,stuck,[.5,2.5],[1.5,2.5])
assert.deepEqual(stuck,[0,1,7])
drag(first,stuck,[1.5,2.5],[1.5,.5])
assert.deepEqual(stuck,[0,1], 'slide back after overshooting')
drag(first,stuck,[1.5,-.5],[2.9,1.1])
assert.deepEqual(stuck,[0,1,2], 'at a fork follow the stronger pointer direction')

for (const [code,hash] of Object.entries({
  'HM1-1-00000000':'bb1c43ef94a3d2e2bbd2bd4a5650894518e1491717df91a6e32beacdefa038a4',
  'HM1-2-00000001':'365b7bbab8f2972f131f130841beb7ee6c53d6f2cebeb6faff765236fb7f9f54',
  'HM1-1-00000004':'48c650c861af86cb838afa018dbfb8bbae499fb8eeebe5d80ebde1f0e37bd751',
  'HM1-4-00000007':'f66a8417fd49f383b9f8b7c66685d53b9081abb1869a410d153c8773f524d70e',
  'HM2-3B-ABCD0123':'a0d97f07d0332febed317f91839a199444a678b4afce44e9d42d65dec8f6fc58',
  'HM2-3K-ABCD0123':'7e6180d5ee1e4e1a2502b538ae6750bc42e5d353310e295a6d0c338f9a152d4a',
  'HM2-3D-ABCD0123':'1076ec1988296f32cef80acb5ebd4bf99f75b3b1366ff7625508dfd71e90b3ed',
  'HM2-3G-ABCD0123':'7249de40a27daf966488ded6d461051bb976139dba61c4bd662676d8a4362cec',
  'HM2-3S-ABCD0123':'8616655ea419965c24de86deaad1951955da80ec451fd8df91c1442b4a330030',
  'HM2-3T-ABCD0123':'68e73f7ef07ca90a8d6269e29557edaca28f209fdaf1b324796bbe57d1a94975',
  'HM2-3R-ABCD0123':'7963c19e5e40c337846e8a93e0d9eae820de39e7ac11717d21e2f5f78fcb5201',
  'HM2-3X-ABCD0123':'b40763346af03521f69d6c9bd695fe534901757355cd0511ad80bc8e482f2f71'
})) assert.equal(digest(generate(code)),hash)

for(const code of ['HM2-1Z-00000000','HM2-1S-000000000','HM2-0R-01234567','HM1-1B-00000000'])
  assert.equal(generate(code),null)
const kinds='BKDGSTR'
const shuffled=new Set()
for(const level of [1,2,3,4]) {
  const n=[0,6,9,12,16][level]
  for(const kind of kinds+'X') {
    const layouts=new Set()
    for(let seed=0;seed<24;seed++) {
      const code='HM2-'+level+kind+'-'+seed.toString(16).padStart(8,'0').toUpperCase()
      const b=generate(code)
      assert.ok(b,'expected a playable '+code)
      assert.equal(b.n,n)
      assert.equal(b.code,code)
      assert.deepEqual(b,generate(code))
      solve(b)
      layouts.add(digest(b))
      if(kind==='X') shuffled.add(b.style)
      else assert.equal(b.style,kinds.indexOf(kind))
      // Verify the layout signatures separately from the generator.
      if(kind==='S') {
        for(let x=0;x<n-1;x++) assert.ok(b.cells[x]&2)
        for(let y=1;y<n;y++) {
          let exits=0
          for(const cell of b.cells.slice(y*n,(y+1)*n)) {
            if(cell&1) exits++
            if(!(cell&2)) { assert.equal(exits,1); exits=0 }
          }
        }
      }
      if(kind==='T') for(const cell of b.cells.slice(1)) assert.ok(!!(cell&1)!==!!(cell&8))
      if(kind==='R') for(let a=0;a<Math.floor(n/2);a++) {
        const z=n-1-a
        let gaps=0
        for(let j=a;j<z;j++) {
          if(!(b.cells[a*n+j]&2)) gaps++
          if(!(b.cells[z*n+j]&2)) gaps++
          assert.ok(b.cells[j*n+a]&4)
          assert.ok(b.cells[j*n+z]&4)
        }
        assert.equal(gaps,z-a===1 ? 1 : 2)
      }
    }
    assert.ok(layouts.size>=20,kind+' needs variety')
  }
}
assert.deepEqual([...shuffled].sort(),[0,1,2,3,4,5,6])
