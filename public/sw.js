/* Dino do Sereno sem internet (carro, avião, sítio).
 *
 * Com rede: a página e o código vêm do servidor, então um deploy aparece na abertura seguinte.
 * Imagens e falas saem do cache, porque um arquivo de assets/ que muda ganha outro nome.
 * Sem rede, ou com uma rede que não responde: tudo sai do cache.
 *
 * O cache guarda sempre uma versão inteira do jogo. A lista offline.json, gerada por scripts/build.mjs, diz o
 * que mudou; os arquivos novos são baixados à parte e só entram juntos, depois que o último chegou.
 * Os endereços são relativos a este arquivo e valem na raiz do Firebase e em /Dino_do_Sereno/ no GitHub Pages. */
'use strict';

const CACHE = 'dino-do-sereno-1';
const CHEGANDO = 'dino-do-sereno-chegando';
const LISTA = 'offline.json';
const PRAZO = 6000;          // ms até desistir de uma rede que não responde
const MODO_CACHE = 20000;    // ms em que o resto do código também sai do cache, para não misturar versões

const raiz = self.registration.scope;
const endereco = arquivo => new URL(arquivo, raiz).href;
let usarCacheAte = 0;
let atualizando = null;

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(atualizar());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // O GitHub Pages divide o mesmo domínio com outros projetos: apaga só os caches deste jogo
    for (const nome of await caches.keys()) {
      if (nome.startsWith('dino-do-sereno-') && nome !== CACHE && nome !== CHEGANDO) await caches.delete(nome);
    }
    await self.clients.claim();
  })());
});

// Uma falha aqui não atrapalha o jogo: a versão guardada continua inteira e a próxima abertura tenta de novo.
function atualizar() {
  if (!atualizando) atualizando = trocarVersao().catch(() => {}).finally(() => { atualizando = null; });
  return atualizando;
}

async function trocarVersao() {
  const resposta = await fetch(endereco(LISTA), { cache: 'no-cache' });
  if (!resposta.ok) return;
  const { arquivos } = await resposta.clone().json();
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(endereco(LISTA));
  const antes = guardada ? (await guardada.json()).arquivos : {};

  const mudaram = [];
  for (const [arquivo, marca] of Object.entries(arquivos)) {
    if (antes[arquivo] !== marca || !(await cache.match(endereco(arquivo)))) mudaram.push(endereco(arquivo));
  }

  await caches.delete(CHEGANDO);
  const chegando = await caches.open(CHEGANDO);
  const fila = mudaram.slice();
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (fila.length) {
      const url = fila.shift();
      const nova = await fetch(url, { cache: 'no-cache' });
      if (nova.status !== 200 || nova.redirected) throw new Error('faltou ' + url);
      await chegando.put(url, nova);
    }
  }));

  for (const url of mudaram) await cache.put(url, await chegando.match(url));
  for (const arquivo of Object.keys(antes)) {
    if (!(arquivo in arquivos)) await cache.delete(endereco(arquivo));
  }
  await cache.put(endereco(LISTA), resposta);
  await caches.delete(CHEGANDO);
}

// A pasta do jogo e o index.html são a mesma página; o que vem depois do ? não muda o arquivo
function guardado(request) {
  const url = new URL(request.url), pagina = url.origin + url.pathname;
  return caches.open(CACHE).then(cache => cache.match(pagina === raiz ? endereco('index.html') : pagina));
}

// Só conta como resposta o arquivo que chegou inteiro
async function baixar(request) {
  const resposta = await fetch(request);
  if (resposta.status >= 500) throw new Error('servidor fora do ar');
  await resposta.clone().arrayBuffer();
  return resposta;
}

function comPrazo(promessa) {
  return Promise.race([promessa, new Promise((_, falhar) => setTimeout(() => falhar(new Error('rede lenta')), PRAZO))]);
}

async function servidorPrimeiro(event) {
  const { request } = event;
  const pagina = request.mode === 'navigate';
  const copia = await guardado(request);
  if (!copia) {
    if (pagina) event.waitUntil(atualizar());   // a primeira gravação foi interrompida: completa agora
    return fetch(request);
  }
  if (!pagina && Date.now() < usarCacheAte) return copia;
  try {
    const resposta = await comPrazo(baixar(request));
    if (pagina) {
      usarCacheAte = 0;
      event.waitUntil(atualizar());
    }
    return resposta;
  } catch (_) {
    usarCacheAte = Date.now() + MODO_CACHE;
    return copia;
  }
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range') || !request.url.startsWith(raiz)) return;
  const caminho = request.url.slice(raiz.length);
  if (/^(api\/|vozes|offline\.json)/.test(caminho)) return;
  if (caminho.startsWith('assets/')) event.respondWith(guardado(request).then(copia => copia || fetch(request)));
  else event.respondWith(servidorPrimeiro(event));
});
