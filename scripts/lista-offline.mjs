import {createHash} from 'node:crypto';
import {readFile, readdir} from 'node:fs/promises';

// Tudo o que o jogo precisa para abrir sem internet, com uma marca do conteúdo de cada arquivo.
// Ficam de fora o próprio sw.js, esta lista e a página de vozes, que só funciona com servidor.
const FORA = /^(sw\.js|offline\.json|vozes\..+)$|zone\.identifier$|(^|\/)\.|(^|\/)Thumbs\.db$/i;

export async function listaOffline(raiz = 'public') {
  const arquivos = {};
  async function andar(pasta, prefixo) {
    const itens = (await readdir(pasta, {withFileTypes: true})).sort((a, b) => (a.name < b.name ? -1 : 1));
    for (const item of itens) {
      const rel = prefixo + item.name;
      if (item.isDirectory()) await andar(pasta + '/' + item.name, rel + '/');
      else if (item.isFile() && !FORA.test(rel)) {
        const conteudo = await readFile(pasta + '/' + item.name);
        arquivos[rel] = createHash('sha256').update(conteudo).digest('hex').slice(0, 10);
      }
    }
  }
  await andar(raiz, '');
  return JSON.stringify({arquivos}, null, 1) + '\n';
}
