import { scenes } from './falas.mjs';

const sceneById = new Map(scenes.map(scene => [scene.id, scene]));
const prefix = 'sereno/narracao/v1/';
const voiceIdPattern = /^[A-Za-z0-9_-]{1,100}$/;
const clipKey = id => prefix + 'clips/' + id + '.mp3';
const json = (body, status = 200, extra = {}) => Response.json(body, {
  status, headers: { 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', ...extra }
});
class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function fail(status, message) { throw new RequestError(status, message); }

async function readSettings(request, optional) {
  if (optional && !request.body) return {};
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    fail(415, 'Envie as opções em JSON.');
  }
  if (Number(request.headers.get('content-length')) > 2048) fail(413, 'Solicitação muito grande.');
  const reader = request.body?.getReader();
  if (!reader) fail(400, 'Envie as opções da narração.');
  const decoder = new TextDecoder();
  let size = 0, value = '';
  try {
    for (;;) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      size += chunk.byteLength;
      if (size > 2048) {
        await reader.cancel();
        fail(413, 'Solicitação muito grande.');
      }
      value += decoder.decode(chunk, { stream: true });
    }
    const data = JSON.parse(value + decoder.decode());
    if (!data || typeof data !== 'object' || Array.isArray(data)) fail(400, 'Opções de narração inválidas.');
    return data;
  } catch (err) {
    if (err instanceof RequestError) throw err;
    fail(400, 'Opções de narração inválidas.');
  } finally { reader.releaseLock(); }
}

const legacySettingName = /^sk_[A-Za-z0-9_-]{25,509}$/;
function voiceConfiguration(env) {
  if (Object.hasOwn(env, 'ELEVENLABS_API_KEY')) {
    const value = env.ELEVENLABS_API_KEY;
    return typeof value === 'string' && /^[A-Za-z0-9_-]{20,512}$/.test(value)
      ? { state: 'configured', key: value } : { state: 'invalidValue' };
  }
  const names = Object.keys(env).filter(name => legacySettingName.test(name));
  if (!names.length) return { state: 'missing' };
  if (names.length === 1) {
    const value = env[names[0]];
    // The binding name is unprotected metadata; only a distinct secret value is eligible.
    if (typeof value === 'string' && value !== names[0] && legacySettingName.test(value)) {
      return { state: 'compatible', key: value };
    }
  }
  return { state: 'invalidValue' };
}

async function canManage(request, env) {
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  if (email && request.headers.get('oai-authenticated-user-id')?.trim() &&
      email === env.DINO_VOICE_OWNER_EMAIL?.trim().toLowerCase()) return true;
  const supplied = request.headers.get('X-Dino-Voice-Job');
  const expected = env.DINO_VOICE_JOB;
  if (typeof expected !== 'string' || !supplied || supplied.length !== expected.length) return false;
  const job = /^(\d{10})\.[a-fA-F0-9]{48,128}$/.exec(expected);
  if (!job || Number(job[1]) <= Math.floor(Date.now() / 1000)) return false;
  const encoder = new TextEncoder();
  const a = encoder.encode(expected), b = encoder.encode(supplied);
  if (a.byteLength !== b.byteLength) return false;
  if (typeof crypto.subtle.timingSafeEqual === 'function') return crypto.subtle.timingSafeEqual(a, b);
  // WebCrypto verifies the HMAC in runtimes without Workers' timingSafeEqual extension.
  const hmac = await crypto.subtle.importKey('raw', a, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign','verify']);
  const tag = await crypto.subtle.sign('HMAC', hmac, a);
  return crypto.subtle.verify('HMAC', hmac, tag, b);
}

function providerKey(request, env) {
  const key = voiceConfiguration(env).key || request.headers.get('X-Voice-Setup-Key');
  if (!key) fail(400, 'Informe uma chave da ElevenLabs para preparar as vozes.');
  if (typeof key !== 'string' || key.length > 512 || !/^[!-~]+$/.test(key)) fail(400, 'Chave da ElevenLabs inválida.');
  return key;
}

async function provider(path, key, options, audio = false) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), audio ? 60000 : 12000);
  try {
    const url = new URL(path, 'https://api.elevenlabs.io');
    if (url.origin !== 'https://api.elevenlabs.io') fail(500, 'Endereço de voz inválido.');
    const response = await fetch(url, {
      ...options, redirect: 'error', signal: ctl.signal,
      headers: { 'xi-api-key': key, accept: audio ? 'audio/mpeg' : 'application/json',
        ...(audio ? { 'content-type': 'application/json' } : {}) }
    });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) fail(403, 'A ElevenLabs recusou o acesso. Confira a chave e as permissões de voz.');
      if (response.status === 402) fail(402, 'A ElevenLabs informou que o saldo ou o plano não permite essa geração.');
      if (response.status === 429) fail(429, 'A ElevenLabs está limitando as solicitações. Tente novamente em instantes.');
      if (response.status === 404) fail(404, 'A voz selecionada não está disponível nesta conta.');
      fail(502, 'A ElevenLabs não conseguiu atender à solicitação.');
    }
    const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (audio) {
      if (!['audio/mpeg', 'audio/mp3'].includes(mime)) fail(502, 'A ElevenLabs não retornou um MP3.');
      const bytes = await response.arrayBuffer();
      if (!bytes.byteLength || bytes.byteLength > 8 * 1024 * 1024) fail(502, 'O áudio recebido tem tamanho inválido.');
      return bytes;
    }
    if (mime !== 'application/json') fail(502, 'A ElevenLabs não retornou a lista de vozes.');
    return await response.json();
  } catch (err) {
    if (err instanceof RequestError) throw err;
    fail(502, 'Não foi possível receber a resposta da ElevenLabs.');
  } finally { clearTimeout(timer); }
}

function languageRank(voice) {
  const labels = voice.labels || {};
  const info = [labels.locale, labels.language, labels.accent, labels.country, labels.dialect];
  for (const language of voice.verified_languages || []) info.push(language.locale, language.language, language.accent);
  if (voice.fine_tuning?.language) info.push(voice.fine_tuning.language);
  const tags = info.filter(v => typeof v === 'string').join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/\bpt[-_ ]br\b|\bbrasil\w*|\bbrazil\w*/.test(tags)) return 2;
  if (/\bpt\b|portugu[eê]s/.test(tags)) return 1;
  return 0;
}
async function listVoices(key) {
  const byId = new Map(), seenTokens = new Set();
  let token = '';
  for (let i = 0; i < 8; i++) {
    const query = new URLSearchParams({ page_size: '50' });
    if (token) query.set('next_page_token', token);
    const page = await provider('/v2/voices?' + query, key, { method: 'GET' });
    if (!Array.isArray(page.voices)) fail(502, 'A lista de vozes está incompleta.');
    for (const v of page.voices) {
      if (!v || typeof v.voice_id !== 'string' || !voiceIdPattern.test(v.voice_id) || typeof v.name !== 'string') continue;
      const rank = languageRank(v);
      byId.set(v.voice_id, { id: v.voice_id, name: v.name.slice(0, 120),
        accent: rank === 2 ? 'Português do Brasil' : rank === 1 ? 'Português' : String(v.labels?.accent || '').slice(0, 60), rank });
    }
    if (!page.has_more || typeof page.next_page_token !== 'string' || !page.next_page_token || seenTokens.has(page.next_page_token)) break;
    token = page.next_page_token; seenTokens.add(token);
  }
  return [...byId.values()].sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name, 'pt-BR'))
    .map(({ id, name, accent }) => ({ id, name, accent }));
}

async function lockClip(bucket, id) {
  const key = prefix + 'locks/' + id;
  const prior = await bucket.head(key);
  if (prior && Number(prior.customMetadata?.until || 0) > Date.now()) return null;
  const token = crypto.randomUUID();
  const lock = await bucket.put(key, token, {
    onlyIf: prior ? { etagMatches: prior.etag } : { etagDoesNotMatch: '*' },
    customMetadata: { until: String(Date.now() + 180000) }
  });
  return lock && { key, etag: lock.etag };
}

async function releaseClip(bucket, lock) {
  // Releasing by compare-and-swap prevents an old worker releasing a newer lease.
  await bucket.put(lock.key, crypto.randomUUID(), {
    onlyIf: { etagMatches: lock.etag }, customMetadata: { until: '0' }
  });
}

async function generate(request, env, settings) {
  const { id, voiceId, replaceSample } = settings;
  if (!sceneById.has(id) || typeof voiceId !== 'string' || !voiceIdPattern.test(voiceId) ||
      (replaceSample !== undefined && typeof replaceSample !== 'boolean') ||
      (replaceSample && id !== scenes[0]?.id) ||
      Object.keys(settings).some(k => !['id','voiceId','replaceSample'].includes(k))) fail(400, 'Cena ou voz inválida.');
  const cached = () => json({ ready: true, cached: true, id });
  const satisfied = existing => existing && (!replaceSample || existing.customMetadata?.voiceId === voiceId);
  const objectKey = clipKey(id);
  if (satisfied(await env.BUCKET.head(objectKey))) return cached();
  const key = providerKey(request, env);
  const lock = await lockClip(env.BUCKET, id);
  if (!lock) {
    if (satisfied(await env.BUCKET.head(objectKey))) return cached();
    return json({ error: 'Esta fala já está sendo preparada. Aguarde um instante.' }, 409, { 'retry-after': '4' });
  }
  let release = false;
  try {
    const previous = await env.BUCKET.head(objectKey);
    if (satisfied(previous)) { release = true; return cached(); }
    const audio = await provider('/v1/text-to-speech/' + voiceId + '?output_format=mp3_44100_128', key, {
      method: 'POST', body: JSON.stringify({ text: sceneById.get(id).text, model_id: 'eleven_multilingual_v2',
        voice_settings: { stability: 0.50, similarity_boost: 0.78, style: 0.24, speed: 0.96, use_speaker_boost: true } })
    }, true);
    // Keep the generated bytes while retrying a transient storage failure. Never call TTS twice.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await env.BUCKET.put(objectKey, audio, {
          onlyIf: previous ? { etagMatches: previous.etag } : { etagDoesNotMatch: '*' },
          httpMetadata: { contentType: 'audio/mpeg' }, customMetadata: { voiceId }
        });
        if (result) { release = true; return json({ ready: true, cached: false, id }); }
        const latest = await env.BUCKET.head(objectKey);
        if (satisfied(latest)) { release = true; return cached(); }
        if (latest?.etag !== previous?.etag) {
          release = true;
          fail(409, 'A amostra foi atualizada. Confira a voz atual antes de trocar novamente.');
        }
      } catch (err) {
        if (err instanceof RequestError) throw err;
        // Retry only the identical bytes.
      }
    }
    fail(503, 'O áudio foi gerado, mas não foi possível confirmar o salvamento.');
  } catch (err) {
    if (err instanceof RequestError && [401,402,403,404,409,429].includes(err.status)) release = true;
    throw err;
  } finally {
    // Keep ambiguous failures leased until expiry. A successful write can immediately be auditioned again.
    if (release) await releaseClip(env.BUCKET, lock).catch(() => {});
  }
}

async function serveAudio(request, bucket, id) {
  if (!sceneById.has(id)) fail(404, 'Fala não encontrada.');
  const key = clipKey(id);
  const metadata = await bucket.head(key);
  if (!metadata) fail(404, 'Esta fala ainda não foi preparada.');
  const headers = new Headers({ 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes',
    'cache-control': 'private, no-cache', 'x-content-type-options': 'nosniff', etag: metadata.httpEtag });
  const range = request.headers.get('range');
  let start = 0, end = metadata.size - 1;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && (match[1] || match[2])) {
      start = match[1] ? Number(match[1]) : Math.max(0, metadata.size - Number(match[2]));
      if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
    } else start = Infinity;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end) {
      headers.set('content-range','bytes */' + metadata.size);
      return new Response(null,{ status: 416, headers });
    }
    headers.set('content-range','bytes ' + start + '-' + end + '/' + metadata.size);
  }
  const length = end - start + 1;
  headers.set('content-length',String(length));
  if (request.method === 'HEAD') return new Response(null,{ status: range ? 206 : 200, headers });
  const obj = await bucket.get(key, range ? { range:{ offset:start, length } } : undefined);
  if (!obj) fail(404, 'Esta fala ainda não foi preparada.');
  return new Response(obj.body, { status: range ? 206 : 200, headers });
}

export async function handleNarracao(request, env) {
  try {
    const url = new URL(request.url);
    const base = '/api/narracao/';
    if (!url.pathname.startsWith(base)) fail(404, 'Rota não encontrada.');
    const route = url.pathname.slice(base.length);
    if (route === 'voices' || route === 'generate') {
      if (request.method !== 'POST') fail(405, 'Use POST para esta operação.');
      if (request.headers.get('origin') !== url.origin || !await canManage(request, env)) {
        fail(403, 'Somente o responsável pelo jogo pode preparar as gravações.');
      }
      const settings = await readSettings(request, route === 'voices');
      if (route === 'voices') return json({ voices: await listVoices(providerKey(request, env)) });
      return await generate(request, env, settings);
    }
    if (route === 'status' && request.method === 'GET') {
      const states = await Promise.all(scenes.map(scene => env.BUCKET.head(clipKey(scene.id))));
      const ready = scenes.filter((scene, i) => states[i]).map(scene => scene.id);
      const manager = await canManage(request, env);
      const config = manager ? voiceConfiguration(env) : null;
      return json({ ready, scenes, canManage: manager, signedIn: Boolean(request.headers.get('oai-authenticated-user-id')?.trim()),
        secretConfigured: Boolean(config?.key),
        ...(manager ? { keyState: config.state } : {}),
        sampleVoiceId: states[0]?.customMetadata?.voiceId || null });
    }
    if (route.startsWith('audio/') && ['GET','HEAD'].includes(request.method)) {
      return await serveAudio(request, env.BUCKET, route.slice(6));
    }
    fail(404, 'Rota não encontrada.');
  } catch (err) {
    if (err instanceof RequestError) return json({ error: err.message }, err.status);
    return json({ error: 'O estúdio de narração está temporariamente indisponível.' }, 503);
  }
}
