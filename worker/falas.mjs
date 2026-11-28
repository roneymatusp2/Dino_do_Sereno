const lines = [
  ['Papai, mamãe e Sereno', 'Oi, Sereno! Olha quem veio passear com você. O papai e a mamãe!'],
  ['O passeio dos gatinhos', 'Lá vão Montana e Nebraska de carona no aspirador. Espera, Tom! Tem lugar pra você!'],
  ['Vovó e vovô', 'Quem está acenando ali? É a vovó! E o vovô também!'],
  ['A família no quintal', 'Olha a turma no quintal! Achou a vovó Inês no meio de todo mundo?'],
  ['Til Ilde', 'Olha o chapéu do Til Ilde! Vamos dar um tchauzinho pra ele?'],
  ['Humberto e Mário', 'Escuta, Sereno... É o violão rosa do primo Mário! O vovô Humberto veio ouvir.'],
  ['Tio Lucas e Tom', 'O Tom se enroscou no colo do tio Lucas. Dá pra ouvir o ronrom?'],
  ['Bisa, vovô e Sereno', 'A Bisa mandou um beijo pra você, Sereno. Manda outro pra ela!'],
  ['Papai e vovô Humberto', 'Olha o livro que o papai trouxe! O vovô Humberto veio ver de pertinho.'],
  ['Rodolfo e Daiane', 'O dindo Rodolfo e a Daiane abriram os braços. Cabe um abraço do tamanho de um dinossauro!'],
  ['Bruno e Paula', 'O tio Bruno e a tia Paula estão olhando. Mostra como o dino pula, Sereno!'],
  ['Sereno', 'Quem é esse menino de camiseta de rinoceronte? É você, Sereno!'],
  ['Tom', 'Olha o Tom, de patinhas brancas. Viu a pintinha preta no focinho dele?'],
  ['Vovó Inês', 'A vovó Inês mandou um beijo. Pegou, Sereno?'],
  ['Dindo Rodolfo', 'O dindo Rodolfo levantou a mão. Toca aqui, Sereno!'],
  ['Montana', 'Lá vem a Montana. Olha as listrinhas na testa dela!'],
  ['Tia Wanessa', 'A tia Wanessa está dando tchau! Dá um tchauzinho também, Sereno!'],
  ['Tia Veronica', 'Olha os cachinhos da tia Verônica! Ela quer ver o dinossaurinho pular.'],
  ['Nebraska', 'A Nebraska chegou de mansinho. Achou a manchinha dourada no nariz dela?'],
  ['Papai', 'O papai está torcendo por você. Vai, dinossaurinho!'],
  ['Mamãe', 'Olha a mamãe! Ela veio te dar um beijo, Sereno.'],
  ['Vovô', 'Olha o vovô ali perto do lago! Ele viu o dinossaurinho passar.'],
  ['Vovó', 'A vovó te achou, Sereno! Ela está acenando ali na trilha.'],
  ['Nebraska de carona no Tom', 'Opa! Quem pegou carona no Tom? Foi a Nebraska!']
];
export const scenes = lines.map(([title, text], i) => ({
  id: 'corr-' + String(i + 1).padStart(2, '0'), title, text
}));
