import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {scenes} from '../worker/falas.mjs';

const raiz = fileURLToPath(new URL('../', import.meta.url));
process.chdir(raiz);
await import('./build.mjs');
const codigo = await readFile('dist/server/index.js');
const {default: worker} = await import('data:text/javascript;base64,' + codigo.toString('base64'));

// O Worker usa o mesmo formato de MP3 na hospedagem e nesta cópia local.
const gravacoes = new Map();
for (const cena of scenes) {
  const arquivo = 'audio/' + cena.id + '.mp3';
  try {
    const info = await stat(arquivo);
    if (info.isFile() && info.size > 0) {
      gravacoes.set(cena.id, {arquivo, size:info.size, httpEtag:'"' + info.size + '-' + Math.floor(info.mtimeMs) + '"'});
    }
  } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
  }
}
function gravacao(chave) {
  const partes = /\/clips\/(corr-\d{2})\.mp3$/.exec(chave);
  return partes ? gravacoes.get(partes[1]) : undefined;
}
const arquivosDeAudio = {
  async head(chave) {
    return gravacao(chave) ?? null;
  },
  async get(chave, opcoes) {
    const arquivo = gravacao(chave);
    if (!arquivo) return null;
    const bytes = await readFile(arquivo.arquivo);
    const trecho = opcoes?.range;
    return {body:trecho ? bytes.subarray(trecho.offset, trecho.offset + trecho.length) : bytes};
  }
};

const porta = Number(process.env.PORT || 4173);
if (!Number.isInteger(porta) || porta < 1 || porta > 65535) throw new Error('PORT precisa ser uma porta válida.');
const origem = 'http://127.0.0.1:' + porta;
const servidor = http.createServer(async (entrada, saida) => {
  try {
    if (!['GET','HEAD'].includes(entrada.method)) {
      saida.writeHead(405, {'Allow':'GET, HEAD'});
      saida.end('A cópia local reproduz as gravações incluídas.');
      return;
    }
    const url = new URL(entrada.url, origem);
    const resposta = url.pathname === '/api/narracao/status'
      ? Response.json({scenes, ready:[...gravacoes.keys()], sampleVoiceId:null, canManage:false, secretConfigured:false}, {headers:{'Cache-Control':'no-store'}})
      : await worker.fetch(new Request(url, {method:entrada.method,
          headers:entrada.headers.range ? {Range:entrada.headers.range} : {}}), {BUCKET:arquivosDeAudio});
    saida.writeHead(resposta.status, Object.fromEntries(resposta.headers));
    if (entrada.method === 'HEAD') saida.end();
    else saida.end(Buffer.from(await resposta.arrayBuffer()));
  } catch (erro) {
    console.error('Falha ao servir o jogo:', erro.message);
    if (!saida.headersSent) saida.writeHead(500);
    saida.end();
  }
});
servidor.listen(porta, '127.0.0.1', () => {
  console.log('Abra ' + origem + ' no navegador. Para encerrar, use Ctrl+C.');
});
