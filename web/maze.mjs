// HM1 freezes the stream, dimensions, selection order and tie breaking.
// Openings are N=1, E=2, S=4, W=8. Cosmetics never draw from this stream.
export const levels = ['Easy','Medium','Hard','Expert']
const sizes = [6,9,12,16]
const opposite = [4,8,1,2]

// Mulberry32 with explicit 32-bit wraparound.
function stream(seed) {
  return limit => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ seed >>> 15, seed | 1)
    t ^= t + Math.imul(t ^ t >>> 7, t | 61)
    return Math.floor(((t ^ t >>> 14) >>> 0) * limit / 4294967296)
  }
}

// @big_o {"function":"maze.neighbors","id":"adjacent","n":"cells","work":"directions","model":"O(1)"}
function neighbors(n,i) {
  return [i>=n ? i-n : -1, i%n<n-1 ? i+1 : -1,
    i<n*(n-1) ? i+n : -1, i%n ? i-1 : -1]
}

// @big_o {"function":"maze.link","id":"passage","n":"cells","work":"writes","model":"O(1)"}
function link(c,i,d,j) {
  c[i] |= 1<<d
  c[j] |= opposite[d]
}

// Active cells have a dense random index and a linked insertion order.
// @big_o {"function":"maze.grow","id":"tree","n":"cells","work":"frontier visits","model":"O(n)"}
function grow(c,n,pick,mixed) {
  const active = [0], prev = [-1], next = [-1]
  let last = 0
  while(active.length) {
    const k = mixed && pick(3)===0 ? pick(active.length) : last
    const i = active[k], adj = neighbors(n,i)
    const choices = [0,1,2,3].filter(d=>adj[d]>0 && !c[adj[d]])
    if (choices.length) {
      const d = choices[pick(choices.length)], j = adj[d]
      link(c,i,d,j)
      const at = active.length
      prev[at] = last
      next[last] = at
      next[at] = -1
      last = at
      active.push(j)
    } else {
      const a = prev[k], b = next[k]
      if (a>=0) next[a] = b
      if (b>=0) prev[b] = a
      else last = a
      const end = active.length-1
      if (k!==end) {
        active[k] = active[end]
        prev[k] = prev[end]
        next[k] = next[end]
        if (prev[k]>=0) next[prev[k]] = k
        if (next[k]>=0) prev[next[k]] = k
        else last = k
      }
      active.pop()
    }
  }
}

// @big_o {"function":"maze.kruskal","id":"forest","n":"cells","work":"root hops","model":"O(n log n)"}
function kruskal(c,n,pick) {
  const edges = [], parent = new Int32Array(c.length).fill(-1)
  function root(i) {
    while(parent[i]>=0) i = parent[i]
    return i
  }
  for(let i=0;i<c.length;i++) {
    if(i%n<n-1) edges.push([i,1,i+1])
    if(i+n<c.length) edges.push([i,2,i+n])
  }
  while(edges.length) {
    const k = pick(edges.length), [i,d,j] = edges[k]
    edges[k] = edges.at(-1)
    edges.pop()
    let a = root(i), b = root(j)
    if(a===b) continue
    if(parent[a]>parent[b]) [a,b] = [b,a]
    parent[a] += parent[b]
    parent[b] = a
    link(c,i,d,j)
  }
}

// Only carve the gap across each split. The leaves are single cells.
// @big_o {"function":"maze.divide","id":"rooms","n":"cells","work":"splits","model":"O(n)"}
function divide(c,n,pick,i=0,w=n,h=n) {
  if(w===1 && h===1) return
  if(w>h || w===h && pick(2)) {
    const x = 1+pick(w-1), a = i+x-1+n*pick(h)
    link(c,a,1,a+1)
    divide(c,n,pick,i,x,h)
    divide(c,n,pick,i+x,w-x,h)
  } else {
    const y = 1+pick(h-1), a = i+(y-1)*n+pick(w)
    link(c,a,2,a+n)
    divide(c,n,pick,i,w,y)
    divide(c,n,pick,i+n*y,w,h-y)
  }
}

// @big_o {"function":"maze.score","id":"difficulty","n":"cells","work":"neighbors","model":"O(n)"}
export function score(c,n) {
  const queue = [0], parent = new Int32Array(c.length).fill(-1)
  for(const i of queue) {
    const adj = neighbors(n,i)
    for(let d=0;d<4;d++) {
      const j = adj[d]
      if((c[i] & (1<<d)) && j!==parent[i]) {
        parent[j] = i
        queue.push(j)
      }
    }
  }
  let cost = 0
  for(let i=c.length-1;i>=0;i=parent[i]) {
    const openings = c[i].toString(2).replaceAll('0','').length
    cost += 1+2*Math.max(0,openings-2)
  }
  return cost
}

// @big_o {"function":"maze.generate","id":"puzzle","n":"cells","work":"candidate work","model":"O(n log n)"}
export function generate(code) {
  if(typeof code!=='string'||code.length!==14||!/^HM1-[1-4]-[A-F0-9]{8}$/.test(code)) return null
  const level = Number(code[4]), n = sizes[level-1], pick = stream(parseInt(code.slice(6),16))
  const style = pick(4), target = [17,35,60,Infinity][level-1]
  let best, rank = -Infinity
  for(let attempt=0;attempt<12;attempt++) {
    const cells = new Uint8Array(n*n)
    if(style===1) kruskal(cells,n,pick)
    else if(style===2) divide(cells,n,pick)
    else grow(cells,n,pick,style===3)
    const cost = score(cells,n)
    const merit = level===4 ? cost : -Math.abs(cost-target)
    if(merit>rank) {
      rank = merit
      best = {code,level,n,style,cells}
    }
  }
  return best
}

// Traverse every grid boundary in segment order. Once blocked, require
// re-entry into the head cell. An exact corner never counts as a doorway.
// @big_o {"function":"maze.trace","id":"drag","n":"crossed grid lines","work":"wall checks","model":"O(n)"}
export function trace({cells,n},trail,[x,y],[u,v]) {
  const dx=u-x, dy=v-y, sx=Math.sign(dx), sy=Math.sign(dy)
  let col=Math.floor(x), row=Math.floor(y), i=trail.at(-1)
  if(col!==i%n || row!==Math.floor(i/n)) return
  while(i!==n*n-1) {
    const tx=col===Math.floor(u) ? Infinity : (col+(sx>0)-x)/dx
    const ty=row===Math.floor(v) ? Infinity : (row+(sy>0)-y)/dy
    if(tx===ty || Math.abs(tx-ty)<1e-9) break
    const d=tx<ty ? (sx>0?1:3) : (sy>0?2:0)
    if(!(cells[i] & (1<<d))) break
    if(tx<ty) col+=sx
    else row+=sy
    i=row*n+col
    if(trail.at(-2)===i) trail.pop()
    else trail.push(i)
  }
}
