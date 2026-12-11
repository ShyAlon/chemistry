// Offline Firebase doubles, matching the existing browser-test build.
import {createServer} from 'vite';
process.env.BROWSER_TEST_STUB='1';
const server=await createServer({server:{host:'127.0.0.1'},optimizeDeps:{force:true}});
await server.listen();
console.log('Local development: mock authentication, storage and AI.');
server.printUrls();
