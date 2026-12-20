import {paint,fox,star} from './sprites.mjs'
import {random} from './valley.mjs'

const glyphs={
 H:[51,51,51,63,51,51,51], A:[30,51,51,63,51,51,51],
 R:[62,51,51,62,60,54,51], D:[62,51,51,51,51,51,62],
 M:[99,119,127,107,99,99,99], Z:[63,3,6,12,24,48,63], E:[63,48,48,62,48,48,63]
}
export function logo(canvas) {
  const c=canvas.getContext('2d')
  for(const [offset,pad,color] of [[6,4,'#1e2641'],[3,3,'#68363a'],[0,3,'#1e2641'],[1,0,'#ba5630'],[0,0,null]]) {
    let x=5
    for(const [i,char] of [...'HARDMAZE'].entries()) {
      const width=char==='M'?7:6
      glyphs[char].forEach((row,y)=>{
        for(let j=0;j<width;j++) if(row & 1<<(width-1-j)) {
          c.fillStyle=color || (i<4 ? ['#fffef2','#fff9d9','#fde4a8'] : ['#fff695','#ffdc34','#ffab17'])[y===0?0:y<4?1:2]
          c.fillRect(x+j*4-pad,4+y*4+offset-pad,4+2*pad,4+2*pad)
        }
      })
      x+=(width+1)*4+(i===3?4:0)
    }
  }
}

function block(c,x,y,w,h,color) {
  c.fillStyle=color
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}

// @big_o {"function":"art.terrain","id":"walls","n":"cells","work":"wall segments","model":"O(n)"}
export function terrain({n,cells}) {
  const tile=288/n, rng=random(87)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=320
  const c=canvas.getContext('2d')
  const rect=(...args)=>block(c,...args)
  rect(5,3,310,317,'#19283b')
  rect(1,10,318,306,'#19283b')
  rect(4,11,312,303,'#77432f')
  rect(7,14,306,303,'#523037')
  for(let x=6;x<310;x+=11) {
    rect(x,303,10,10+rng(3),'#985331')
    rect(x+2,307,6,3+rng(4),'#c5783a')
  }
  rect(5,9,310,299,'#b97638')
  rect(8,6,304,303,'#e5a44b')
  rect(11,11,298,294,'#ffe7aa')
  for(let i=0;i<500;i++) {
    const x=16+rng(285),y=16+rng(285)
    rect(x,y,1+rng(3),1,rng(2)?'#f5d494':'#fff3c4')
  }
  const walls=[]
  for(let i=0;i<n*n;i++) {
    const x=16+(i%n)*tile, y=16+Math.floor(i/n)*tile
    if(!(cells[i]&1)) walls.push([x,y,tile,0])
    if(!(cells[i]&8)) walls.push([x,y,0,tile])
  }
  walls.push([16,304,288,0],[304,16,0,288])
  // Paint all stones of one layer together so joints have no seams.
  const r=n===6?6:n===9?4:3
  for(const [radius,dy,color] of [[r+1,3,'#e3ae65'],[r+1,1,'#183643'],
    [r,1,'#165447'],[r,-1,'#23834a'],[r-1,-2,'#69bb37'],[r-2,-3,'#a1da3a']]) {
    for(const [x,y,w,h] of walls) rect(x-radius,y-radius+dy,w+radius*2,h+radius*2,color)
  }
  for(const [x,y,w,h] of walls) {
    for(let j=0;j<w+h;j+=5) {
      const a=x+(w?j:rng(r)-r/2), b=y+(h?j:rng(r)-r/2)-3
      rect(a,b,rng(2)+1,2,rng(2)?'#65b436':'#dbf66c')
      if(r>=4 && !rng(22)) {
        const petal=rng(2)?'#fffde0':'#ff8874'
        rect(a-2,b,5,1,petal)
        rect(a,b-2,1,5,petal)
        rect(a,b,1,1,'#ff9b26')
      }
    }
  }
  return canvas
}

function sprite(c,rows,x,y,size) {
  const u=size/15
  c.save()
  c.translate(x-size/2,y-rows.length*u/2)
  c.scale(u,u)
  paint(rows,(x,y,color)=>block(c,x,y,1,1,color))
  c.restore()
}

// @big_o {"function":"art.render","id":"trail","n":"steps in trail","work":"segments","model":"O(n)"}
export function render(canvas,ground,{n},trail) {
  const c=canvas.getContext('2d'), step=288/n
  c.imageSmoothingEnabled=false
  c.setTransform(2,0,0,2,0,0)
  c.drawImage(ground,0,0)
  const pos=i=>[16+(i%n+.5)*step,16+(Math.floor(i/n)+.5)*step]
  c.lineCap=c.lineJoin='round'
  c.beginPath()
  for(const i of trail) c.lineTo(...pos(i))
  for(const [width,color] of [[.3,'#af5428'],[.22,'#ff9020'],[.08,'#ffda48']]) {
    c.lineWidth=width*step
    c.strokeStyle=color
    c.stroke()
  }
  for(const i of trail) {
    const [x,y]=pos(i)
    block(c,x-1,y-1,2,2,'#fffce6')
  }
  const [gx,gy]=pos(n*n-1)
  if(trail.at(-1)!==n*n-1) {
    sprite(c,star,gx,gy,step*.60)
    for(const [u,v] of [[-.28,-.31],[.3,-.23],[-.37,.14],[.29,.27]]) {
      const x=gx+step*u, y=gy+step*v
      block(c,x-2,y,5,1,'#ffac13')
      block(c,x,y-2,1,5,'#ffac13')
      block(c,x,y,1,1,'white')
    }
  }
  const [x,y]=pos(trail.at(-1))
  block(c,x-step*.23,y+step*.23,step*.46,step*.06,'#d79652')
  sprite(c,fox,x,y,step*.65)
}
