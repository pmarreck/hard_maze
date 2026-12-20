import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const types = {mjs:'text/javascript',js:'text/javascript',html:'text/html',css:'text/css',
  svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json',json:'application/json',txt:'text/plain'}

// @big_o {"function":"server.serve","id":"local","n":"asset bytes","work":"bytes served","model":"O(n)"}
export function serve(root,port,base='/',load=file=>readFile(root+'/'+file)) {
  const server=createServer(async (req,res)=>{
    const path=req.url.split('?')[0]
    if(!path.startsWith(base)) return res.writeHead(404).end()
    const file=path.slice(base.length)||'index.html'
    const type=types[file.split('.').at(-1)]
    if(type && /^[a-z0-9-]+\.[a-z]+$/i.test(file)) {
      try {
        const data=await load(file)
        res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'})
        return res.end(data)
      } catch {}
    }
    res.writeHead(404).end()
  })
  return new Promise((resolve,reject)=>server.on('error',reject)
    .listen(port,'127.0.0.1',()=>resolve(server)))
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const server=await serve('result',Number(process.argv[2]||4173))
  console.log('Play HardMaze at http://127.0.0.1:'+server.address().port+'/')
}
