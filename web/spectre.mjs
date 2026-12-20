// Smith, Myers, Kaplan & Goodman-Strauss, A chiral aperiodic monotile.
// Walk the 14 unit edges, then inflate the nine labeled clusters. Each
// generation reverses the entire frame, never an individual tile.
const unit=k=>[Math.cos(k*Math.PI/6),Math.sin(k*Math.PI/6)]
const plus=([x,y],[u,v])=>[x+u,y+v]
const turn=([x,y],k)=>{
  const [c,s]=unit(k)
  return [x*c-y*s,x*s+y*c]
}
const tile=[[0,0]]
for(const k of [0,-2,1,3,0,2,5,-5,4,6,6,-4,-1]) tile.push(plus(tile.at(-1),unit(k)))
const twin=tile.map(p=>plus(tile[8],turn(p,1)))

// Slots in cyclic order. G is the two-tile Mystic, with one vacant slot
// in its inflation. The other labels are D,T,L,X,P,S,F,U (U denotes Psi).
const rules={
  G:'PD-TSXFG', D:'XDXFSPFG', T:'UDPFSPFG',
  L:'UDXFSPFG', X:'UDPFSUFG', P:'UDXFSUFG',
  S:'XDXFSPLG', F:'UDUFSPFG', U:'UDUFSUFG'
}

// @big_o {"function":"spectre.spectres","id":"inflate","n":"tiles","work":"placed vertices","model":"O(n)"}
export function spectres(){
  let corners=[3,5,7,11].map(i=>tile[i])
  let patch=Object.fromEntries(Object.keys(rules).map(k=>[k,k==='G'?[tile,twin]:[tile]]))
  for(let depth=0;depth<3;depth++){
    const frames=[p=>p]
    for(const [k,prev,next] of [[2,3,1],[2,2,0],[4,3,1],[6,3,1],[6,2,0],[8,3,1],[4,3,3]]){
      const [x,y]=frames.at(-1)(corners[prev]), [a,b]=turn(corners[next],k)
      frames.push(p=>plus(turn(p,k),[x-a,y-b]))
    }
    const maps=frames.map(f=>p=>{
      const [x,y]=f(p)
      return [-x,y]
    })
    corners=[[6,2],[5,1],[3,2],[0,1]].map(([i,j])=>maps[i](corners[j]))
    const inflate=word=>Array.from(word,(k,i)=>k==='-'?[]:patch[k].map(t=>t.map(maps[i]))).flat()
    if(depth===2) return inflate(rules.D)
    patch=Object.fromEntries(Object.entries(rules).map(([k,word])=>[k,inflate(word)]))
  }
}
