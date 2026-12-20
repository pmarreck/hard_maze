import {crc32,deflateSync} from 'node:zlib'
import {writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const dir=process.argv[2]+'/'
const {fox,paint}=await import(pathToFileURL(dir+'sprites.mjs'))
function word(n) {
  const b=Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
// @big_o {"function":"package.chunk","id":"png","n":"bytes","work":"bytes copied","model":"O(n)"}
function chunk(name,data) {
  const part=Buffer.concat([Buffer.from(name),data])
  return Buffer.concat([word(data.length),part,word(crc32(part))])
}
// @big_o {"function":"package.icon","id":"icon","n":"side pixels","work":"pixel writes","model":"O(n^2)"}
function icon(n) {
  const pixels=Buffer.alloc(n*(3*n+1))
  const tile=Array.from({length:24},()=>Array(24).fill('#108b75'))
  paint(fox,(x,y,color)=>tile[y+6][x+4]=color)
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const color=tile[Math.floor(y*24/n)][Math.floor(x*24/n)]
    pixels.writeUIntBE(parseInt(color.slice(1),16),y*(3*n+1)+1+3*x,3)
  }
  const header=Buffer.concat([word(n),word(n),Buffer.from([8,2,0,0,0])])
  writeFileSync(dir+'fox-'+n+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]))
}
for(const n of [32,180,192,512]) icon(n)
const files=readdirSync(dir).sort()
const hash=createHash('sha256')
for(const file of files) hash.update(file).update(readFileSync(dir+file))
const key=hash.digest('hex')
const build=JSON.parse(readFileSync(dir+'build.json','utf8'))
const label=build.revision==='unavailable'?'local-'+key.slice(0,6):build.revision
writeFileSync(dir+'index.html',readFileSync(dir+'index.html','utf8').replace('BUILD_LABEL',label))
writeFileSync(dir+'build.json',JSON.stringify({...build,label})+'\n')
// A deploy can change at the CDN while a client is downloading it. Pin
// each file so a partial or mixed release can never replace a working one.
const assets=Object.fromEntries(files.filter(f=>f!=='sw.js').map(file=>
  [file,'sha256-'+createHash('sha256').update(readFileSync(dir+file)).digest('base64')]))
const worker=readFileSync(dir+'sw.js','utf8')
writeFileSync(dir+'sw.js',worker.replace('ASSET_LIST',JSON.stringify(assets)).replace('BUILD_KEY',key))
