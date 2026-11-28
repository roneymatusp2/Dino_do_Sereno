const decodedGameAssets = new Map();

function decodeGameAsset(name, file) {
  if (file.encoding !== 'base64') return file.body;
  let bytes = decodedGameAssets.get(name);
  if (!bytes) {
    const raw = atob(file.body);
    bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    decodedGameAssets.set(name, bytes);
  }
  return bytes;
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith('/api/narracao/')) {
      return handleNarracao(request, env);
    }
    let name;
    if (path === '/') name = 'index.html';
    else if (/^\/vozes\/?$/.test(path)) name = 'vozes.html';
    else {
      try {
        name = decodeURIComponent(path.slice(1));
      } catch {
        return new Response('Página não encontrada.', {status: 404});
      }
    }
    const file = Object.hasOwn(gameFiles, name) ? gameFiles[name] : null;
    if (!file) return new Response('Página não encontrada.', {status: 404});
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
    }
    const headers = {
      'Content-Type': file.type,
      'Cache-Control': 'private, no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    };
    if (Number.isInteger(file.size)) {
      headers['Content-Length'] = String(file.size);
    }
    if (name === 'vozes.html') {
      headers['Cache-Control'] = 'private, no-store';
      headers['Content-Security-Policy'] = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; media-src 'self' blob:; base-uri 'none'; form-action 'self'";
    }
    const body = request.method === 'HEAD' ? null : decodeGameAsset(name, file);
    return new Response(body, {headers});
  }
};
