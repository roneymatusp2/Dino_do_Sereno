import {link, mkdir, rm, stat, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {scenes} from '../worker/falas.mjs';

const nomeVoz = 'Zozo';
const idVoz = '4dlXQwYXFHlCAUmQAu9j';
const endpoint = 'https://api.elevenlabs.io/v1/text-to-speech/' + idVoz + '?output_format=mp3_44100_128';
const diretorioPadrao = fileURLToPath(new URL('../audio/', import.meta.url));

async function existe(arquivo) {
  try { return (await stat(arquivo)).isFile(); }
  catch (erro) {
    if (erro.code === 'ENOENT') return false;
    throw erro;
  }
}
function respostaMp3(bytes) {
  return bytes.length >= 4 && bytes.length <= 8 * 1024 * 1024 &&
    (bytes.toString('ascii',0,3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0));
}
async function concluir(pronto, destino) {
  // A publicação por hard link é atômica e preserva qualquer MP3 já existente.
  try { await link(pronto,destino); }
  catch (erro) {
    if (erro.code !== 'EEXIST') throw erro;
  }
}
export async function gravarCena(cena, {diretorio=diretorioPadrao, chave, requisitar=fetch} = {}) {
  if (!scenes.some(item=>item.id===cena.id && item.text===cena.text)) throw new Error('Cena fora do roteiro do jogo.');
  await mkdir(diretorio,{recursive:true});
  const destino = join(diretorio,cena.id + '.mp3');
  if (await existe(destino)) return 'já estava gravada';
  if (!chave) throw new Error('Configure ELEVENLABS_API_KEY no ambiente deste terminal.');

  const reserva = join(diretorio,'.gravando-' + cena.id);
  const pronto = join(reserva,'recebido.mp3');
  try { await mkdir(reserva); }
  catch (erro) {
    if (erro.code !== 'EEXIST') throw erro;
    if (await existe(destino)) return 'já estava gravada';
    if (await existe(pronto)) {
      try { await concluir(pronto,destino); }
      catch (err) {
        if (err.code !== 'ENOENT' || !await existe(destino)) throw err;
      }
      return 'recuperada da gravação anterior';
    }
    throw new Error('A cena '+cena.id+' já tem uma geração em andamento ou interrompida. Consulte o LEIA-ME antes de tentar novamente.');
  }
  let limpar = false;
  try {
    if (await existe(destino)) { limpar=true; return 'já estava gravada'; }
    const resposta = await requisitar(endpoint,{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(120000),
      headers:{'xi-api-key':chave, 'content-type':'application/json', accept:'audio/mpeg'},
      body:JSON.stringify({text:cena.text, model_id:'eleven_multilingual_v2',
        voice_settings:{stability:.50, similarity_boost:.78, style:.24, speed:.96, use_speaker_boost:true}})
    });
    if (!resposta.ok) {
      limpar = [400,401,402,403,404,422,429].includes(resposta.status);
      const motivo = {401:'Confira a chave.',402:'Confira os créditos.',403:'Confira as permissões e o acesso à voz.',
        404:'Confira se Zozo está disponível em sua biblioteca ElevenLabs.',429:'Aguarde antes de tentar novamente.'};
      throw new Error('ElevenLabs retornou HTTP '+resposta.status+'. '+(motivo[resposta.status] || 'Confira o histórico da conta antes de tentar novamente.'));
    }
    const mime = (resposta.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!['audio/mpeg','audio/mp3'].includes(mime)) throw new Error('A ElevenLabs retornou conteúdo diferente de MP3.');
    const bytes = Buffer.from(await resposta.arrayBuffer());
    if (!respostaMp3(bytes)) throw new Error('O áudio recebido não tem um cabeçalho MP3 reconhecido.');
    const parcial = join(reserva,'em-escrita.mp3');
    await writeFile(parcial,bytes,{flag:'wx'});
    await link(parcial,pronto);
    await concluir(pronto,destino);
    limpar = true;
    return 'salva';
  } finally {
    if (limpar) await rm(reserva,{recursive:true,force:true});
  }
}

async function principal() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && !['--todas','--ajuda'].includes(args[0]))) {
    throw new Error('Uso: node scripts/gerar-vozes.mjs [--todas | --ajuda]');
  }
  if (args[0] === '--ajuda') {
    console.log('Sem opção, gera a fala de papai e mamãe. --todas gera as falas restantes com a voz '+nomeVoz+'. Requer ELEVENLABS_API_KEY e utiliza créditos.');
    return;
  }
  const lista = args[0] === '--todas' ? scenes : [scenes[0]];
  for (const cena of lista) {
    const estado = await gravarCena(cena,{chave:process.env.ELEVENLABS_API_KEY?.trim()});
    console.log(cena.id+' · '+cena.title+' · '+estado);
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal().catch(erro=>{
    console.error(basename(process.argv[1])+': '+erro.message);
    process.exitCode=1;
  });
}
