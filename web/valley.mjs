// Low-resolution landscape. Compose for the viewport, keeping the valley
// centered and the foreground flowers around the edges on narrow screens.
export function random(seed) {
  return n=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return Math.floor(seed*n/4294967296)
  }
}

// @big_o {"function":"valley.draw","id":"scene","n":"columns","m":"rows","work":"pixels","model":"O(n*m)"}
export function draw(canvas) {
  const rng=random(91)
  const h=320, w=Math.ceil(innerWidth*h/innerHeight)
  canvas.width=w
  canvas.height=h
  const c=canvas.getContext('2d')
  function box(x,y,width,height,color) {
    c.fillStyle=color
    c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(width),Math.ceil(height))
  }
  const sky=c.createLinearGradient(0,0,0,175)
  ;['#3097eb','#56c4ff','#9ae6ff','#fff8d6'].forEach((color,i)=>sky.addColorStop(i/3,color))
  box(0,0,w,h,sky)
  function cloud(x,y,s) {
    const lobes=[[0,0,20,10],[15,-5,18,15],[34,-14,22,23],[55,-5,13,14],[70,0,14,8]]
    for(let i=-21;i<85;i++) {
      let top=10
      for(const [a,b,r,t] of lobes) if(Math.abs(i-a)<r)
        top=Math.min(top,b-t*Math.sqrt(1-((i-a)/r)**2))
      if(top>=9) continue
      const line=Math.floor(top/2)*2
      box(x+s*i,y+s*line,s,s*(10-line),'#fffde9')
      const shade=Math.max(line+4,5+3*Math.sin(i*.18))
      box(x+s*i,y+s*shade,s,s*(11-shade),'#caf3ff')
    }
    box(x-32*s,y+7*s,s*25,s*2,'#fffde9')
    box(x+55*s,y+13*s,s*39,s*2,'#e4faff')
  }
  for(let x=-20;x<w;x+=95+rng(70)) cloud(x,32+rng(46),.34+rng(28)/100)
  cloud(-18,104,1.25)
  cloud(w-63,98,1.1)
  for(let x=-55;x<w;x+=75) cloud(x,140+rng(15),.84+rng(60)/100)
  // Angular ridges with a snowy cap and diagonal shadow stripes.
  for(let layer=0;layer<2;layer++) {
    const light=layer?'#659ed1':'#92c5e6', dark=layer?'#5177b7':'#72a7da'
    for(let peak=-13;peak<w+80;peak+=62+rng(42)) {
      const y=layer?115+rng(32):92+rng(32)
      const slope=.9+rng(36)/100
      for(let x=Math.max(0,peak-105);x<Math.min(w,peak+105);x++) {
        const dx=x-peak
        const start=Math.floor(y+Math.abs(dx)*slope+2*Math.sin(dx*.42)+rng(2))
        for(let j=start;j<203;j++) {
          const deep=j-y
          const shade=dx>Math.floor(deep*.18+2*Math.sin(deep*.39))
            || (dx+deep*.58+Math.sin(j*.41)*2+190)%17<3
          const snow=deep<19+4*Math.sin(dx*.39)+4*Math.cos(dx*.79)+rng(3)
          box(x,j,1,1,snow?(shade?'#bbdeff':'#fffff4'):(shade?dark:light))
        }
      }
    }
  }
  function hill(base,amp,freq,color,edge) {
    for(let x=0;x<w;x++) {
      const y=base+amp*(.6*Math.sin(x/freq)+.4*Math.cos(x/freq*.65))+rng(2)
      box(x,y,1,h-y,color)
      box(x,y,1,2+rng(3),edge)
    }
  }
  hill(162,13,35,'#378da5','#58a9b8')
  function fir(x,y,size,palette) {
    const [shadow,mid,sun]=palette
    box(x-size*.04,y-size*.5,size*.08,size*.5,shadow)
    for(let t=0;t<4;t++) {
      const a=y-size+t*size*.157, r=size*(.11+.046*t)
      for(let j=0;j<=size*.36;j++) {
        const d=Math.floor(r*(j/(size*.36))**1.25)+rng(2)
        box(x-d,a+j,d*2+1,1,shadow)
        if(j<size*.29) box(x-d,a+j,d*1.45+1,1,mid)
        if(j<size*.24) box(x-d,a+j,d*.65+1,1,sun)
      }
    }
  }
  for(let x=0;x<w;x+=3) fir(x,191+rng(8),16+rng(26),['#236682','#267895','#3893a2'])
  hill(192,9,40,'#308b77','#65ba71')
  box(0,204,w,42,'#36bdd8')
  for(let i=0;i<w/2;i++) box(rng(w),204+rng(30),2+rng(16),1,rng(2)?'#7fe7ef':'#2ca7cc')
  hill(234,12,51,'#72c84b','#c2ed60')
  hill(260,10,23,'#56af41','#9fdb46')
  for(const side of [-1,1]) {
    const edge=side===-1?0:w
    for(let i=0;i<6;i++) {
      const d=13+i*12
      fir(edge-side*d,244+8*Math.sin(d*.1),Math.max(26,106-d)+rng(19),
          ['#124c57','#146463','#269374'])
    }
    fir(edge-side*4,269,151,['#123a4c','#165355','#218570'])
    fir(edge-side*39,273,93,['#123a4c','#16645a','#23926c'])
  }
  hill(277,17,44,'#409949','#7acd40')
  for(let i=0;i<w*1.8;i++) {
    const x=rng(w),y=246+rng(74)
    const leaf=rng(2)?'#a5df44':'#297b49'
    box(x,y,4,1,leaf)
    box(x+2,y-1,1,1,leaf)
    if(rng(6)===0) {
      box(x,y-4,1,5,'#226045')
      const bloom=['#ff7c72','#ffcf27','#fffaeb','#ff9ca2'][rng(4)]
      box(x-2,y-4,5,2,bloom)
      box(x-1,y-5,3,4,bloom)
      box(x,y-4,1,2,'#ffab29')
    }
  }
  for(let x=-6;x<w+10;x+=5) {
    const y=307+rng(12)-Math.max(0,30-Math.min(x,w-x)*.34)
    const color=['#166253','#19664f','#207848'][rng(3)]
    box(x-5,y,12,46,'#104657')
    box(x-7,y+3,16,43,color)
    box(x-4,y,10,5,'#329a52')
    box(x-3,y,4,2,'#75c441')
  }
  for(let i=0;i<w;i++) box(rng(w),313+rng(8),2+rng(5),2,'#124755')
}
