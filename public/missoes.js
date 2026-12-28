/* Desafios do passeio (window.SerenoMissoes): missões com figuras, estrelas, ovos que chocam filhotes,
 * figurinhas e a trilha que fica mais fácil ou mais difícil conforme quem joga.
 *
 * Aqui ficam só as regras e o que o aparelho guarda. Os desenhos estão em surpresas.js, o cartão da missão em
 * painel.js e o caderno em caderno.js. Ninguém perde: missão que não anda troca sozinha, ovo que passou volta
 * no intervalo seguinte e um tropeço só deixa a trilha mais calma. Folhas e limpezas do robô têm missões próprias.
 *
 * O jogo avisa o que aconteceu com hit(), e lê as novidades com drain(). */
(() => {
  'use strict';

  const SAVE_KEY = 'serenoCaderno';

  // A ordem em que os filhotes nascem. O Brigadeiro é a surpresa do fim.
  const BABIES = [
    { id: 'pipoca', name: 'Pipoca', species: 'mascote' },
    { id: 'pitanga', name: 'Pitanga', species: 'triceratopo' },
    { id: 'mirtilo', name: 'Mirtilo', species: 'estegossauro' },
    { id: 'caju', name: 'Caju', species: 'diplodoco' },
    { id: 'jujuba', name: 'Jujuba', species: 'mascote' },
    { id: 'kiwi', name: 'Kiwi', species: 'triceratopo' },
    { id: 'pacoca', name: 'Paçoca', species: 'estegossauro' },
    { id: 'limao', name: 'Limão', species: 'diplodoco' },
    { id: 'amora', name: 'Amora', species: 'triceratopo' },
    { id: 'pitaya', name: 'Pitaya', species: 'estegossauro' },
    { id: 'tapioca', name: 'Tapioca', species: 'diplodoco' },
    { id: 'brigadeiro', name: 'Brigadeiro', species: 'mascote' }
  ];

  const ANIMALS = [
    { id: 'tom', name: 'Tom', hint: 'O Tom espera na beira da trilha' },
    { id: 'montana', name: 'Montana', hint: 'A Montana passeia de aspirador' },
    { id: 'nebraska', name: 'Nebraska', hint: 'A Nebraska passeia de aspirador' },
    { id: 'jabuti', name: 'Jabuti', hint: 'O jabuti anda devagar no campo' },
    { id: 'coelhinho', name: 'Coelhinho', hint: 'O coelhinho gosta de sombra e calor' },
    { id: 'capivara', name: 'Capivara', hint: 'A capivara mora perto do lago' },
    { id: 'patinhos', name: 'Patinhos', hint: 'Os patinhos nadam no lago' },
    { id: 'sapinho', name: 'Sapinho', hint: 'O sapinho senta na folha do lago' },
    { id: 'bem-te-vi', name: 'Bem-te-vi', hint: 'O bem-te-vi pousa perto da água' },
    { id: 'tucano', name: 'Tucano', hint: 'O tucano pousa na floresta' },
    { id: 'corujinha', name: 'Corujinha', hint: 'A corujinha só aparece de noite' },
    { id: 'borboleta', name: 'Borboleta', hint: 'Uma borboleta vem a cada dez folhas ou limpezas' }
  ];

  const FEATS = [
    { id: 'estrela', name: 'Primeira missão', hint: 'Complete uma missão' },
    { id: 'bolhas', name: 'Bolhas', hint: 'Estoure uma bolha de sabão' },
    { id: 'pula-pula', name: 'Pula-pula', hint: 'Quique no cogumelo' },
    { id: 'tchibum', name: 'Tchibum!', hint: 'Pise numa poça' },
    { id: 'lago', name: 'Lago', hint: 'O lago fica depois da floresta' },
    { id: 'noite', name: 'Noite de lua', hint: 'Continue o passeio até anoitecer' },
    { id: 'natal', name: 'Natal', hint: 'O Natal aparece no meio do caminho' },
    { id: 'carnaval', name: 'Carnaval', hint: 'O Carnaval vem depois do Natal' },
    { id: 'arco-iris', name: 'Arco-íris', hint: 'Junte cinquenta folhas ou limpezas num passeio' },
    { id: 'm100', name: '100 metros', hint: 'Passe pela placa dos 100 metros' },
    { id: 'm500', name: '500 metros', hint: 'Passe pela placa dos 500 metros' },
    { id: 'm1000', name: '1000 metros', hint: 'Passe pela placa dos 1000 metros' }
  ];

  const PAGES = [
    { id: 'filhotes', title: 'Filhotes', items: BABIES },
    { id: 'bichos', title: 'Bichos', items: ANIMALS },
    { id: 'passeio', title: 'Passeio', items: FEATS }
  ];
  const STICKERS = new Map(PAGES.flatMap(page => page.items.map(item => [item.id, { ...item, page: page.id }])));
  const BABY_IDS = new Set(BABIES.map(b => b.id));

  const FRUITS = [
    { id: 'morango', many: 'morangos' }, { id: 'banana', many: 'bananas' }, { id: 'uva', many: 'uvas' },
    { id: 'laranja', many: 'laranjas' }, { id: 'melancia', many: 'melancias' }
  ];

  // goals: quantidade nas três fases. treat: o que precisa aparecer na pista para a missão andar.
  const KINDS = {
    folhas: { goals: [5, 7, 10], on: 'corrida', hit: 'folha', label: n => `Colha ${n} folhas` },
    limpar: { goals: [4, 6, 8], on: 'robo', hit: 'limpeza', label: n => `Limpe ${n} sujeirinhas` },
    bolhas: { goals: [3, 5, 8], hit: 'bolha', treat: 'bolha', label: n => `Estoure ${n} bolhas` },
    pular: { goals: [2, 3, 5], hit: 'pulo', label: n => `Pule ${n} obstáculos` },
    cogumelos: { goals: [1, 2, 3], hit: 'cogumelo', treat: 'cogumelo', label: n => n > 1 ? `Quique em ${n} cogumelos` : 'Quique num cogumelo' },
    frutas: { goals: [2, 3, 4], on: 'corrida', hit: 'fruta', treat: 'fruta', label: (n, fruit) => `Pegue ${n} ${FRUITS.find(f => f.id === fruit).many}` },
    pocas: { goals: [1, 2, 3], hit: 'poca', treat: 'poca', label: n => n > 1 ? `Pise em ${n} poças` : 'Pise numa poça' },
    alto: { goals: [1, 2, 3], on: 'corrida', hit: 'alta', label: n => n > 1 ? `Pegue ${n} folhas no alto` : 'Pegue uma folha no alto' },
    carinho: { goals: [1, 2, 3], touch: true, hit: 'carinho', label: n => n > 1 ? `Faça carinho em ${n} amigos` : 'Faça carinho num amigo' }
  };

  // As primeiras missões apresentam uma novidade de cada vez; cada coisa só entra na pista quando chega a sua vez.
  const LESSONS = {
    corrida: ['folhas', 'bolhas', 'pular', 'cogumelos', 'frutas', 'pocas', 'alto'],
    robo: ['limpar', 'bolhas', 'pular', 'cogumelos', 'limpar', 'pocas', 'pular']
  };
  const TREAT_LESSON = { bolha: 1, cogumelo: 3, fruta: 4, poca: 5 };

  const RULES = {
    // O primeiro filhote nasce em menos de um minuto e os seguintes vão se espaçando, para sempre faltar alguém amanhã
    STARS_FOR_EGG: [1, 2, 3, 3, 4, 4, 5, 5, 6],                // missões até cada ovo; o último valor se repete
    WARMTH: [8, 12, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36],   // coisas boas até cada ovo chocar
    NEXT_MISSION: 3.4,    // segundos entre uma missão e a seguinte
    STUCK: 75,            // segundos sem avanço até a missão trocar sozinha
    MAX_LEVEL: 4,
    HOPS_FOR_TRUNK: 3,    // pulos certos no passeio antes de aparecer um tronco que fecha as três faixas
    TRUNK_REST: 8         // fileiras sem esse tronco depois de uma trombada nele
  };
  const WARMS = new Set(['folha', 'limpeza', 'bolha', 'fruta', 'pulo', 'cogumelo', 'poca']);
  const MARKS = [[100, 'm100'], [500, 'm500'], [1000, 'm1000']];

  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const whole = (n, max) => (Number.isFinite(n) ? clamp(Math.floor(n), 0, max) : 0);

  // Lê o que foi salvo e descarta qualquer coisa estranha, para um arquivo antigo ou estragado nunca travar o jogo.
  function tidy(raw) {
    const from = raw && typeof raw === 'object' ? raw : {};
    const found = {};
    for (const [id, n] of Object.entries(from.figurinhas && typeof from.figurinhas === 'object' ? from.figurinhas : {})) {
      if (STICKERS.has(id) && n > 0) found[id] = whole(n, 9999) || 1;
    }
    const egg = from.ovo && typeof from.ovo === 'object' && BABY_IDS.has(from.ovo.filhote) ? from.ovo : null;
    const need = egg ? clamp(whole(egg.precisa, 40), 4, 40) : 0;
    return {
      v: 1,
      estrelas: whole(from.estrelas, 99999),
      casas: whole(from.casas, 9),
      chocados: whole(from.chocados, 99999),
      figurinhas: found,
      novas: (Array.isArray(from.novas) ? from.novas : []).filter((id, i, all) => found[id] && all.indexOf(id) === i),
      filhote: BABY_IDS.has(from.filhote) && found[from.filhote] ? from.filhote : null,
      ovo: egg ? { filhote: egg.filhote, comigo: Boolean(egg.comigo), calor: clamp(whole(egg.calor, 40), 0, need), precisa: need } : null,
      nivel: Number.isFinite(from.nivel) ? clamp(from.nivel, 0, RULES.MAX_LEVEL) : 0,
      recorde: whole(from.recorde, 9999999),
      cenas: (Array.isArray(from.cenas) ? from.cenas : []).filter((n, i, all) => typeof n === 'string' && n.length < 40 && all.indexOf(n) === i).slice(0, 80),
      carinho: Boolean(from.carinho)
    };
  }

  function create({ storage = null, random = Math.random } = {}) {
    let save = tidy(null);
    try { save = tidy(JSON.parse(storage?.getItem(SAVE_KEY) || 'null')); } catch (_) {}

    let events = [];
    let mission = null, upcoming = null, recent = [];
    let robo = false, touch = false;
    let wait = 0, idle = 0, running = false;
    let level = 0, hops = 0, trunkRest = 0, lastTreat = null, lastFruit = null, reached = 0;

    const emit = (type, detail = {}) => { events.push({ type, ...detail }); };
    const pick = list => list[Math.floor(random() * list.length)];

    function store() {
      if (running) save.nivel = Math.round(level * 100) / 100;
      try { storage?.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* Sem espaço ou em aba privada: vale só neste passeio. */ }
    }

    // --- Missões ---
    function fits(kind) {
      const rule = KINDS[kind];
      return (!rule.on || rule.on === (robo ? 'robo' : 'corrida')) && (!rule.touch || (touch && save.carinho));
    }

    function nextKind() {
      const lessons = LESSONS[robo ? 'robo' : 'corrida'];
      const at = save.estrelas + (mission ? 1 : 0);
      if (at < lessons.length) return lessons[at];
      const all = Object.keys(KINDS).filter(fits);
      const fresh = all.filter(kind => !recent.slice(-3).includes(kind));
      return pick(fresh.length ? fresh : all);
    }

    function makeMission(kind = nextKind()) {
      const stage = save.estrelas < LESSONS.corrida.length ? 0 : save.estrelas < 18 ? 1 : 2;
      const goal = KINDS[kind].goals[stage];
      let fruit = null;
      if (kind === 'frutas') {
        fruit = pick(FRUITS.filter(f => f.id !== lastFruit)).id;
        lastFruit = fruit;
      }
      return { kind, goal, done: 0, fruit, label: KINDS[kind].label(goal, fruit) };
    }

    function present(next, quiet = false) {
      mission = next;
      recent.push(next.kind);
      if (recent.length > 6) recent.shift();
      idle = 0;
      upcoming = null;
      upcoming = makeMission();
      emit('missao', { mission, quiet });
    }

    function complete() {
      const finished = mission;
      save.estrelas++;
      save.casas++;
      emit('estrela', { mission: finished, total: save.estrelas });
      stick('estrela');
      // A missão seguinte foi escolhida contando com esta estrela
      mission = null;
      wait = RULES.NEXT_MISSION;
      layEgg();
      store();
    }

    // --- Ovos e filhotes ---
    const starsForEgg = () => RULES.STARS_FOR_EGG[Math.min(save.chocados, RULES.STARS_FOR_EGG.length - 1)];

    function nextBaby() {
      const missing = BABIES.find(b => !save.figurinhas[b.id]);
      return missing ? missing.id : pick(BABIES.filter(b => b.id !== save.filhote)).id;
    }

    function layEgg() {
      if (save.ovo || save.casas < starsForEgg()) return;
      save.casas = 0;
      save.ovo = { filhote: nextBaby(), comigo: false, calor: 0, precisa: RULES.WARMTH[Math.min(save.chocados, RULES.WARMTH.length - 1)] };
      emit('ovo-na-trilha', { baby: save.ovo.filhote });
    }

    function catchEgg() {
      if (!save.ovo || save.ovo.comigo) return false;
      save.ovo.comigo = true;
      emit('ovo', { baby: save.ovo.filhote });
      store();
      return true;
    }

    function warmEgg() {
      const egg = save.ovo;
      if (!egg || !egg.comigo || egg.calor >= egg.precisa) return;
      egg.calor++;
      emit('calor', { ratio: egg.calor / egg.precisa, ready: egg.calor >= egg.precisa });
    }

    // O jogo chama hatch() quando a trilha está calma, sem ninguém falando
    function hatch() {
      const egg = save.ovo;
      if (!egg || !egg.comigo || egg.calor < egg.precisa) return null;
      const baby = STICKERS.get(egg.filhote);
      const first = !save.figurinhas[baby.id];
      save.ovo = null;
      save.chocados++;
      stick(baby.id, true);
      const before = save.filhote;
      save.filhote = baby.id;
      layEgg();
      store();
      emit('nasceu', { baby: baby.id, name: baby.name, first, before });
      return baby.id;
    }

    function choose(id) {
      if (id !== null && !(BABY_IDS.has(id) && save.figurinhas[id])) return false;
      save.filhote = id;
      store();
      return true;
    }

    // --- Figurinhas ---
    function stick(id, quiet = false) {
      if (!STICKERS.has(id)) return false;
      const first = !save.figurinhas[id];
      save.figurinhas[id] = (save.figurinhas[id] || 0) + 1;
      if (!first) return false;
      save.novas.push(id);
      if (!quiet) emit('figurinha', { id, name: STICKERS.get(id).name });
      store();
      return true;
    }

    function seen(id) {
      if (!save.novas.includes(id)) return;
      save.novas = save.novas.filter(n => n !== id);
      store();
    }

    function meet(scene) {
      if (typeof scene !== 'string' || save.cenas.includes(scene)) return false;
      save.cenas.push(scene);
      store();
      return true;
    }

    // --- O que aconteceu na pista ---
    function hit(type, detail = null) {
      if (type === 'bolha') stick('bolhas');
      else if (type === 'cogumelo') stick('pula-pula');
      else if (type === 'poca') stick('tchibum');
      else if (type === 'carinho' && !save.carinho) { save.carinho = true; store(); }
      if (WARMS.has(type)) warmEgg();
      if (!mission || KINDS[mission.kind].hit !== type) return false;
      if (mission.kind === 'frutas' && detail !== mission.fruit) return false;
      mission.done++;
      idle = 0;
      emit('progresso', { mission });
      if (mission.done >= mission.goal) complete();
      return true;
    }

    function travel(distance) {
      if (distance > save.recorde) save.recorde = Math.floor(distance);
      while (reached < MARKS.length && distance >= MARKS[reached][0]) stick(MARKS[reached++][1]);
    }

    // --- Dificuldade que acompanha quem joga: 0 é a trilha mais calma, 4 a mais movimentada ---
    const STEP = { pulou: .34, desviou: .14, bateu: -.8 };
    function feel(result, trunk = false) {
      level = clamp(level + (STEP[result] || 0), 0, RULES.MAX_LEVEL);
      if (result === 'pulou') hops++;
      if (result === 'bateu' && trunk) trunkRest = RULES.TRUNK_REST;
    }

    // Obstáculos de uma fileira. free: faixas onde cabe um obstáculo; no modo do robô a sujeira ocupa algumas.
    function planRow(index, free) {
      const single = { lanes: [pick(free)], wide: false };
      const calm = index < 2 || free.length < 3;
      // O tronco comprido só dá para passar pulando: espera a criança mostrar que já pula
      const trunk = level >= 2 && hops >= RULES.HOPS_FOR_TRUNK && trunkRest === 0;
      if (trunkRest > 0) trunkRest--;
      if (!calm && !robo && trunk && index % 4 === 3 && random() < .7) return { lanes: [-1, 0, 1], wide: true };
      if (!calm && level >= 1 && random() < Math.min(.55, .12 + level * .13)) {
        const open = pick(free);
        return { lanes: free.filter(l => l !== open), wide: false };
      }
      return single;
    }

    function rowGap() {
      const base = robo ? 24 : 17 - Math.max(0, level - 2) * .8;
      return base + random() * 4;
    }

    // O que vai no meio do intervalo depois de uma fileira: ovo, o que a missão pede ou uma surpresa.
    // eggAhead: já existe um ovo no caminho. Assim o ovo perdido volta logo, e a missão anda entre um e outro.
    function planTreat(eggAhead = false) {
      if (!running) return null;
      if (save.ovo && !save.ovo.comigo && !eggAhead) return { kind: 'ovo', baby: save.ovo.filhote };
      const open = Object.keys(TREAT_LESSON).filter(kind => save.estrelas >= TREAT_LESSON[kind] - 1 && (kind !== 'fruta' || !robo));
      const soon = !mission || mission.done * 2 >= mission.goal;   // a próxima missão já encontra o que precisa
      const needs = [];
      const now = mission && KINDS[mission.kind].treat, then = upcoming && KINDS[upcoming.kind].treat;
      if (now) needs.push(now, now);
      if (then && soon) needs.push(then);
      const wanted = needs.length ? pick(needs) : null;
      if (!wanted && (!open.length || random() > .62)) return null;
      const others = open.filter(kind => kind !== lastTreat);
      const kind = wanted && random() < .9 ? wanted : pick(others.length ? others : open);
      if (!kind) return null;
      lastTreat = kind;
      if (kind !== 'fruta') return { kind };
      const asked = (mission && mission.fruit) || (upcoming && soon && upcoming.fruit) || pick(FRUITS).id;
      return { kind, fruit: asked, decoy: random() < .6 ? pick(FRUITS.filter(f => f.id !== asked)).id : null };
    }

    // Folha extra no alto do obstáculo: de quatro em quatro fileiras, ou sempre que a missão pedir
    const highLeaf = index => index % 4 === 2 || [mission, upcoming].some(m => m && m.kind === 'alto');

    // --- Passeio ---
    function start(options = {}) {
      robo = Boolean(options.robo);
      touch = Boolean(options.touch);
      events = [];
      mission = null;
      upcoming = null;
      recent = [];
      lastTreat = null;
      reached = hops = trunkRest = 0;
      level = Math.min(2, save.nivel * .6);
      running = true;
      layEgg();
      // A primeira já vale desde a primeira folha e chega sem alarde, porque a família cumprimenta logo em seguida
      present(makeMission(), true);
    }

    function stop() {
      if (!running) return;
      store();
      running = false;
      mission = null;
      upcoming = null;
      events = [];
    }

    // busy: alguém está falando ou um filhote está nascendo. A missão nova espera a vez dela.
    function tick(dt, busy = false) {
      if (!running) return;
      if (!mission) {
        wait -= dt;
        if (wait <= 0 && !busy) present(upcoming && fits(upcoming.kind) ? upcoming : makeMission());
        return;
      }
      idle += dt;
      // Missão que não anda dá lugar a uma mais simples
      if (idle <= RULES.STUCK || busy) return;
      const easy = robo ? 'limpar' : 'folhas';
      present(makeMission(mission.kind === easy ? 'bolhas' : easy));
    }

    function setMode(options = {}) {
      if ('robo' in options) robo = Boolean(options.robo);
      if ('touch' in options) touch = Boolean(options.touch);
      if (!running) return;
      if (upcoming && !fits(upcoming.kind)) upcoming = makeMission();
      if (mission && !fits(mission.kind)) { mission = null; present(makeMission(), true); }
    }

    function drain() {
      const list = events;
      events = [];
      return list;
    }

    return {
      start, stop, tick, setMode, hit, travel, feel, planRow, rowGap, planTreat, highLeaf,
      catchEgg, hatch, choose, stick, seen, meet, drain, store,
      get mission() { return mission; },
      get stars() { return save.estrelas; },
      get slots() { return { filled: Math.min(save.casas, starsForEgg()), of: starsForEgg() }; },
      get egg() { return save.ovo; },
      get baby() { return save.filhote; },
      get level() { return level; },
      get record() { return save.recorde; },
      get fresh() { return save.novas.slice(); },
      count: id => save.figurinhas[id] || 0,
      met: scene => save.cenas.includes(scene),
      get scenes() { return save.cenas.length; }
    };
  }

  window.SerenoMissoes = { create, tidy, SAVE_KEY, PAGES, STICKERS, BABIES, FRUITS, KINDS, LESSONS, RULES };
})();
