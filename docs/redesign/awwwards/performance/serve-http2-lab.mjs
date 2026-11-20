/** Local measurement transport. Run from a private, indexable production build. */
import { readFileSync } from 'node:fs';
import { createSecureServer } from 'node:http2';
import { brotliCompressSync, constants } from 'node:zlib';

const [certificate, privateKey, originPort = '3117', listenPort = '3123'] = process.argv.slice(2);
if (!certificate || !privateKey) throw new Error('Supply a local test certificate and its key');
const origin = `http://127.0.0.1:${Number(originPort)}`;
const cache = new Map();
const server = createSecureServer({ cert: readFileSync(certificate), key: readFileSync(privateKey) });

server.on('stream', async (stream, request) => {
  try {
    const path = request[':path'];
    if (!path?.startsWith('/') || path.startsWith('//') || request[':method'] !== 'GET') {
      stream.respond({ ':status': 400 });
      stream.end();
      return;
    }
    if (!cache.has(path)) {
      const response = await fetch(origin + path, { redirect: 'manual' });
      const type = response.headers.get('content-type') || 'application/octet-stream';
      const headers = { ':status': response.status, 'content-type': type, 'cache-control': response.headers.get('cache-control') || 'no-cache' };
      let bytes = Buffer.from(await response.arrayBuffer());
      if (/text|json|javascript|svg/.test(type)) {
        bytes = brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } });
        headers['content-encoding'] = 'br';
      }
      headers['content-length'] = bytes.length;
      cache.set(path, { bytes, headers });
    }
    if (stream.destroyed) return;
    const { bytes, headers } = cache.get(path);
    stream.respond(headers);
    stream.end(bytes);
  } catch {
    if (!stream.destroyed) stream.close();
  }
});
server.listen(Number(listenPort), '127.0.0.1');
