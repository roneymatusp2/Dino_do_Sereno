# Dino do Sereno

O dinossaurinho corre sozinho por uma trilha de três faixas. Sereno pode mudar de lado, pular obstáculos, colher folhas e encontrar a família. O álbum reúne as 24 cenas.

## Jogar no computador

1. Extraia o ZIP e abra a pasta `Dino_do_Sereno`.
2. Com Node.js 20 ou mais recente instalado, abra o terminal nessa pasta e execute:

   ```sh
   node scripts/jogar-local.mjs
   ```

3. Abra <http://127.0.0.1:4173/> no navegador e toque em **Jogar**. O comando compila a cópia local e inicia o servidor no computador. Use **Ctrl+C** no terminal para encerrar.

O jogo usa apenas os arquivos do pacote. Para testar mudanças nos desenhos, na mecânica ou nas falas, salve os arquivos, reinicie o servidor e recarregue a página. No iPad, abra a versão publicada no Safari: <https://dino-do-sereno-trilha.jubilantcapybara1.chatgpt.site/>.

## Comandos

| Ação | Tela | Controle PlayStation | Teclado |
| --- | --- | --- | --- |
| Começar | Jogar | ✕ | Espaço |
| Mudar de faixa | Setas laterais | Direcional ou analógico esquerdo | ← e → ou A e D |
| Pular | Pular ou toque na pista | ✕ | Espaço ou ↑ |
| Pausar e continuar | Pausar / Continuar | Options | P ou Esc |
| Ver a família | Botão do álbum | △ | Navegue até o botão do álbum com Tab |

Em **Pausa na trilha**, ligue **Movimento mínimo** para jogar com menos animação.

## Onde editar

| Pasta ou arquivo | Conteúdo |
| --- | --- |
| `public/game.js`, `track.js`, `input.js` | Corrida, cenário, toque, teclado e controle |
| `public/art.js`, `people.js`, `parentes.js`, `casais.js`, `encontros.js` | Desenhos do dinossaurinho, gatinhos e familiares no Canvas |
| `public/cast.js`, `album.js` | Elenco, legendas, retratos e álbum |
| `public/sound.js` | Efeitos do jogo, reprodução de MP3 e leitura do roteiro pelo aparelho |
| `public/index.html`, `style.css`, `album.css`, `icon.svg` | Tela principal, estilos e ícone |
| `public/vozes.html`, `vozes.js`, `vozes.css` | Página das gravações |
| `worker/falas.mjs` | Textos das 24 cenas em português do Brasil |
| `worker/narracao.mjs`, `index.mjs` | API de narração, armazenamento e publicação dos arquivos |
| `scripts/` | Compilação e servidor local |
| `.openai/hosting.json` | Configuração de hospedagem do projeto atual |
| `dist/` | Worker e manifesto compilados a partir deste código |

## Narração

Esta cópia inclui os 24 roteiros. A narração local usa a voz em português oferecida pelo navegador. A disponibilidade dessa voz depende do aparelho.

O servidor local reconhece arquivos de `audio/corr-01.mp3` a `audio/corr-24.mp3`, na ordem de `worker/falas.mjs`. Reinicie o servidor depois de acrescentar uma gravação. Para ouvir a primeira, abra <http://127.0.0.1:4173/vozes>.

Na hospedagem, os MP3 ficam no armazenamento R2 com a vinculação `BUCKET`. O servidor usa `ELEVENLABS_API_KEY` como segredo para gerar a narração. O proprietário autorizado pode escolher a voz em `/vozes`. O Worker usa o segredo `DINO_VOICE_OWNER_EMAIL` para identificar essa conta pelo login do Sites. Configure os valores no painel da hospedagem.

### Gerar as falas com Zozo no seu computador

Zozo é a voz de personagem escolhida para a narração. A [demonstração de Zozo no catálogo da ElevenLabs](https://storage.googleapis.com/eleven-public-prod/database/user/9BSPmhBJkheqxBPDvE6kddOa9rF3/voices/4dlXQwYXFHlCAUmQAu9j/RFEh6QLe3gyd8GbTvchG.mp3) mostra o timbre. No jogo, os MP3 usam as falas da família, começando por “O papai e a mamãe!”.

1. Defina a variável de ambiente `ELEVENLABS_API_KEY` no seu computador e abra um terminal que receba essa variável. A chave precisa permitir **Text to Speech** e a conta precisa ter acesso a Zozo. O script lê a chave na memória e usa créditos da assinatura apenas ao solicitar áudio.
2. Na pasta do jogo, execute `node scripts/gerar-vozes.mjs`. Isso grava a primeira cena em `audio/corr-01.mp3`. Abra o MP3 para ouvir papai e mamãe.
3. Para gerar todas as outras falas com a mesma voz, execute `node scripts/gerar-vozes.mjs --todas`. Os MP3 existentes são reaproveitados. Reinicie o servidor local para disponibilizar os novos áudios no jogo e no álbum.

Se a conexão cair depois de um pedido, o script preserva a reserva da cena na pasta `audio/.gravando-corr-XX/`. Uma execução seguinte recupera o MP3 se o recebimento foi concluído. Se ela informar “geração em andamento ou interrompida”, espere o outro processo terminar e confira o histórico da ElevenLabs. Caso exista áudio gerado, baixe-o com o nome `audio/corr-XX.mp3`. Só remova a pasta de reserva dessa cena se você confirmou que quer fazer uma nova geração e que nenhum processo está usando a pasta.

## Compilar só o jogo

Execute `node scripts/build.mjs` na raiz do projeto para reconstruir `dist/server/index.js` e `dist/.openai/hosting.json`. A pasta `public/` contém todos os desenhos e recursos gráficos utilizados em tempo de execução.
