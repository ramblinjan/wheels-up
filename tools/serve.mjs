import http from 'http';import fs from 'fs';import path from 'path';
const root=process.argv[2],port=+process.argv[3];const T={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.json':'application/json','.css':'text/css'};
http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(q.url.startsWith('/local/'))f='/home/user/lab/'+path.basename(q.url);if(f.endsWith('/'))f+='index.html';
fs.stat(f,(e,s)=>{if(e){r.writeHead(404);return r.end()}
r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','content-length':s.size,'cross-origin-opener-policy':'same-origin','cross-origin-embedder-policy':'credentialless'});fs.createReadStream(f).pipe(r)})}).listen(port)
