// Gobble Run dev server: serves game/ on http://localhost:8080 so the game
// can be played and screenshotted in desktop Chrome. Static files only;
// nothing is executed server-side beyond this file itself.
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(join(fileURLToPath(import.meta.url), '..', 'game'));
const port = Number(process.env.PORT || 8080);

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

const server = createServer((request, response) => {
  const url = new URL(request.url || '/', 'http://localhost');
  const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = resolve(join(root, normalize(pathname)));
  if (!file.startsWith(root)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }
  const stream = createReadStream(file);
  stream.on('open', () => {
    response.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' });
    stream.pipe(response);
  });
  stream.on('error', () => {
    response.writeHead(404);
    response.end('Not found');
  });
});

server.listen(port, () => {
  console.log(`Gobble Run serving game/ at http://localhost:${port}`);
});
