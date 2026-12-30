// serve-cors.mjs - LOCAL TESTING ONLY. Do not deploy.

// Serves a static folder and adds the same header Netlify already sends live:

//   Access-Control-Allow-Origin: *

// Usage: node serve-cors.mjs <folder> <port>

import http from 'node:http';

import { readFile, stat } from 'node:fs/promises';

import path from 'node:path';
 
const [dirArg, portArg] = process.argv.slice(2);

if (!dirArg || !portArg) {

  console.error('Usage: node serve-cors.mjs <folder> <port>');

  process.exit(1);

}

const root = path.resolve(dirArg);

const port = Number(portArg);

const types = {

  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',

  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',

  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',

  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',

  '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',

  '.conf': 'text/plain; charset=utf-8', '.hocon': 'text/plain; charset=utf-8',

  '.woff2': 'font/woff2'

};
 
http.createServer(async (req, res) => {

  res.setHeader('Access-Control-Allow-Origin', '*');

  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {

    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');

    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');

    res.writeHead(204);

    return res.end();

  }

  try {

    const rel = decodeURIComponent(new URL(req.url, 'http://local').pathname);

    let file = path.join(root, rel);

    if (file !== root && !file.startsWith(root + path.sep)) {

      res.writeHead(403); return res.end('Forbidden');

    }

    let s = await stat(file).catch(() => null);

    if (s && s.isDirectory()) {

      file = path.join(file, 'index.html');

      s = await stat(file).catch(() => null);

    }

    if (!s) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }

    const body = await readFile(file);

    res.writeHead(200, { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream' });

    res.end(req.method === 'HEAD' ? undefined : body);

  } catch {

    res.writeHead(500); res.end('Server error');

  }

}).listen(port, '127.0.0.1', () =>

  console.log(`Serving ${root} at http://127.0.0.1:${port} (CORS: *) - local testing only`));

 
