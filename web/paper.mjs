import {edgePoints,exits} from './tiles.mjs'

// Build a vector sheet from the passage graph. No player state, canvas
// pixels or solution are needed, even when printing after a win.
// @big_o {"function":"paper.diagram","id":"print","n":"cells","work":"segments","model":"O(n)"}
export function diagram(board){
  const {n,tiles,cells}=board
  const walls=[], seams=[]
  const scale=1000/n
  const coord=p=>p.map(x=>Math.round(x*scale*10)/10).join(' ')
  const edge=(points,open)=>{
    const path='M'+points.map(coord).join('L')
    if(open) seams.push(path)
    else walls.push(path)
  }
  if(tiles){
    for(const [i,t] of tiles.entries()){
      const doors=exits(board,i)
      for(const [k,j] of t.near.entries()){
        if(j<i) edge(edgePoints(t,k),doors.includes(j))
      }
    }
  } else {
    for(const [i,mask] of cells.entries()){
      const x=i%n,y=Math.floor(i/n)
      if(!x) edge([[0,y],[0,y+1]])
      if(!y) edge([[x,0],[x+1,0]])
      if(!(mask&2)) edge([[x+1,y],[x+1,y+1]])
      if(!(mask&4)) edge([[x,y+1],[x+1,y+1]])
    }
  }
  function mark(i,shape){
    const t=tiles?.[i]
    const center=t?.center??[i%n+.5,Math.floor(i/n)+.5]
    const size=t?.outline || t?.points.length===14 ? .44 : t?.radius ? t.radius*1.32 : t ? .55 : .62
    return '<g transform="translate('+coord(center)+') scale('+size*scale/24+')">'+shape+'</g>'
  }
  const fox='<path d="M-11 -10L-4 -6H4L11 -10L10 1L0 10L-10 1Z" fill="white" stroke="black" stroke-width="2"/><path d="M-10 -9L-4 -5L-8 -4ZM10 -9L4 -5L8 -4ZM-3 4H3L0 8Z"/><circle cx="-4" cy="0" r="1.5"/><circle cx="4" cy="0" r="1.5"/>'
  const star='<path d="M0 -12L3 -4L12 -4L5 2L7 11L0 6L-7 11L-5 2L-12 -4L-3 -4Z"/>'
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 1020 1020">'+
    '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'+
    '<path stroke="#999" stroke-width="1.5" stroke-dasharray="1 6" d="'+seams.join('')+'"/>'+
    '<path id="walls" d="'+walls.join('')+'" stroke="black" stroke-width="4.5"/></g>'+
    mark(0,fox)+mark(cells.length-1,star)+'</svg>'
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
