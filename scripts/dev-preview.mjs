// Use a separate loopback origin for HMR so the production worker cannot intercept it.
import {build,createServer,preview} from 'vite';

const args=process.argv.slice(2);
if(args.length>1 || (args.length===1 && args[0]!=='--fast')){
 console.error('Usage: node scripts/dev-preview.mjs [--fast]');
 process.exit(2);
}
const host='127.0.0.1';
if(args[0]==='--fast'){
 const server=await createServer({server:{host,port:5174,strictPort:true}});
 await server.listen();
 server.printUrls();
}else{
 await build();
 const server=await preview({preview:{host,port:5173,strictPort:true}});
 server.printUrls();
}
