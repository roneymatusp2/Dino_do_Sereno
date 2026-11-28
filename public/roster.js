/* Cadastro único canônico de personagens jogáveis do Dino do Sereno.
 * Reúne as 3 categorias do seletor ("Com quem você quer brincar?"):
 *   - dinos  (4 espécies: mascote, triceratopo, estegossauro, diplodoco)
 *   - family (28 pessoas identificadas nas 36 fotos da família, 1 opção única por pessoa)
 *   - robo   (robô aspirador sozinho)
 * Expõe window.SerenoRoster (compatível com browser e validação estática em Node).
 */
(() => {
  'use strict';

  const F = 'assets/familia/';
  const N = 'assets/familia-novos/';
  const J = 'assets/familia-jogavel/';
  const D = 'assets/dinos/';
  const G = 'assets/gatos/';

  const DEFAULT_ID = 'mascote';
  const STORAGE_KEY = 'serenoPersonagem';
  const LEGACY_DINO_KEY = 'dinoEspecie';

  const CATEGORIES = Object.freeze([
    { id: 'dinos',  label: 'Dinossauros',    icon: D + 'mascote-portrait.webp' },
    { id: 'family', label: 'Família',        icon: F + 'rubia-retrato.webp' },
    { id: 'robo',   label: 'Robô aspirador', icon: G + 'aspirador.webp' }
  ]);

  const dinos = [
    {
      id: 'mascote', category: 'dinos', name: 'Dinossaurinho', desc: 'O mascote da trilha',
      portrait: D + 'mascote-portrait.webp', body: D + 'mascote-runner.webp',
      gait: 'dino', heightScale: 1.0, sceneNames: []
    },
    {
      id: 'triceratopo', category: 'dinos', name: 'Tricerátopo', desc: 'Gola larga e três chifres',
      portrait: D + 'triceratopo-portrait.webp', body: D + 'triceratopo-runner.webp',
      gait: 'dino', heightScale: 1.0, sceneNames: []
    },
    {
      id: 'estegossauro', category: 'dinos', name: 'Estegossauro', desc: 'Placas nas costas',
      portrait: D + 'estegossauro-portrait.webp', body: D + 'estegossauro-runner.webp',
      gait: 'dino', heightScale: 1.0, sceneNames: []
    },
    {
      id: 'diplodoco', category: 'dinos', name: 'Diplodoco', desc: 'Pescoço bem comprido',
      portrait: D + 'diplodoco-portrait.webp', body: D + 'diplodoco-runner.webp',
      gait: 'dino', heightScale: 1.0, sceneNames: []
    }
  ];

  // Todas as 28 pessoas identificadas nas Levas 1–3 (fotos 01–36), 1 opção única por pessoa.
  // Mamãe e Sereno em destaque no topo, seguidos do Papai; formas de tratamento da família preservadas.
  const family = [
    {
      id: 'mamae', category: 'family', name: 'Mamãe', featured: true,
      portrait: F + 'rubia-retrato.webp', body: F + 'rubia-corpo.webp',
      gait: 'adult', heightScale: 1.00,
      sceneNames: ['Rúbia', 'Família', 'MamaeColo', 'Parque'],
      tint: ['#d97d93', '#3b2c27', '#f0c4a6']
    },
    {
      id: 'sereno', category: 'family', name: 'Sereno', featured: true,
      portrait: F + 'sereno-retrato.webp', body: F + 'sereno-corpo.webp',
      gait: 'toddler', heightScale: 0.78,
      sceneNames: ['Sereno', 'Família', 'Bisa', 'MamaeColo', 'Parque', 'WaniaErasmo'],
      tint: ['#d9dcdc', '#7a5236', '#f1c4a2']
    },
    {
      id: 'papai', category: 'family', name: 'Papai',
      portrait: F + 'roney-retrato.webp', body: F + 'roney-corpo.webp',
      gait: 'adult', heightScale: 1.04,
      sceneNames: ['Roney', 'Família', 'Livro', 'Quintal'],
      tint: ['#3e4756', '#4a3529', '#dda884']
    },
    {
      id: 'vovo-erasmo', category: 'family', name: 'Vovô Erasmo',
      portrait: F + 'vovo-lago-retrato.webp', body: F + 'vovo-lago-corpo.webp',
      gait: 'elder', heightScale: 1.02,
      sceneNames: ['Vovô', 'Avós', 'Bisa', 'WaniaErasmo'],
      tint: ['#34405e', '#c9c9c4', '#d9a483']
    },
    {
      id: 'vovo-wania', category: 'family', name: 'Vovó Wania',
      portrait: F + 'vovo-12-retrato.webp', body: F + 'vovo-12-corpo.webp',
      gait: 'elder', heightScale: 0.97,
      sceneNames: ['Vovó', 'Avós', 'WaniaErasmo', 'AriWaniaIlde'],
      tint: ['#d9c9ad', '#3a3134', '#e3b08f']
    },
    {
      id: 'vovo-humberto', category: 'family', name: 'Vovô Humberto',
      portrait: F + 'humberto-retrato.webp', body: F + 'humberto-corpo.webp',
      gait: 'elder', heightScale: 1.02,
      sceneNames: ['Musica', 'Livro'],
      tint: ['#5c6d7a', '#d2cfc5', '#e1b18f']
    },
    {
      id: 'vovo-ines', category: 'family', name: 'Vovó Inês',
      portrait: F + 'vovo-ines-retrato.webp', body: F + 'vovo-ines-corpo.webp',
      gait: 'elder', heightScale: 0.96,
      sceneNames: ['Inês', 'Quintal'],
      tint: ['#afb1ad', '#d9ccac', '#ecc2a3']
    },
    {
      id: 'bisa', category: 'family', name: 'Bisa',
      portrait: F + 'bisa-retrato.webp', body: F + 'bisa-corpo.webp',
      gait: 'elder', heightScale: 0.94,
      sceneNames: ['Bisa'],
      tint: ['#c9a9b4', '#e6e0d4', '#e9bfa0']
    },
    {
      id: 'dindo-rodolfo', category: 'family', name: 'Dindo Rodolfo',
      portrait: F + 'rodolfo-retrato.webp', body: F + 'rodolfo-corpo.webp',
      gait: 'adult', heightScale: 1.02,
      sceneNames: ['Rodolfo', 'Dindos', 'Quintal'],
      tint: ['#dba842', '#483b36', '#d99f7f']
    },
    {
      id: 'dinda-daiane', category: 'family', name: 'Dinda Daiane',
      portrait: F + 'daiane-retrato.webp', body: F + 'daiane-corpo.webp',
      gait: 'adult', heightScale: 0.98,
      sceneNames: ['Dindos'],
      tint: ['#494943', '#4b3830', '#edb78f']
    },
    {
      // Tia Nika é a tia ruiva (mesma pessoa que tia Veronica na foto 16) — opção única no seletor.
      // Pode continuar encontrando o primo Mário tocando ('Musica' fora de sceneNames).
      id: 'tia-nika', category: 'family', name: 'Tia Nika',
      portrait: F + 'tia-veronica-retrato.webp', body: F + 'tia-veronica-corpo.webp',
      gait: 'adult', heightScale: 0.98,
      sceneNames: ['Veronica', 'Quintal', 'TiaNikaViolao'],
      tint: ['#403c3f', '#9e533c', '#e6b494']
    },
    {
      id: 'tia-wanessa', category: 'family', name: 'Tia Wanessa',
      portrait: F + 'tia-wanessa-retrato.webp', body: F + 'tia-wanessa-corpo.webp',
      gait: 'adult', heightScale: 0.98,
      sceneNames: ['Wanessa', 'Quintal', 'WanessaUlisses'],
      tint: ['#454147', '#383338', '#dfac8e']
    },
    {
      id: 'tio-ulisses', category: 'family', name: 'Tio Ulisses',
      portrait: N + 'tio-ulisses-retrato.webp', body: N + 'tio-ulisses-corpo.webp',
      gait: 'adult', heightScale: 1.03,
      sceneNames: ['WanessaUlisses'],
      tint: ['#2c2c30', '#5a4a40', '#e2ad8c']
    },
    {
      id: 'til-ilde', category: 'family', name: 'Til Ilde',
      portrait: F + 'til-ilde-retrato.webp', body: F + 'til-ilde-corpo.webp',
      gait: 'elder', heightScale: 1.02,
      sceneNames: ['Tio', 'LelaIlde', 'AriWaniaIlde'],
      tint: ['#7893b1', '#e1d9ca', '#c5997c']
    },
    {
      id: 'tia-lela', category: 'family', name: 'Tia Lela',
      portrait: N + 'tia-lela-retrato.webp', body: N + 'tia-lela-corpo.webp',
      gait: 'elder', heightScale: 0.96,
      sceneNames: ['LelaIlde'],
      tint: ['#a9c8e2', '#e8dcc0', '#f0c4a6']
    },
    {
      id: 'tio-bruno', category: 'family', name: 'Tio Bruno',
      portrait: F + 'tio-bruno-retrato.webp', body: F + 'tio-bruno-corpo.webp',
      gait: 'adult', heightScale: 1.03,
      sceneNames: ['BrunoPaula'],
      tint: ['#f8efdc', '#6c5143', '#edb793']
    },
    {
      id: 'tia-paula', category: 'family', name: 'Tia Paula',
      portrait: F + 'tia-paula-retrato.webp', body: F + 'tia-paula-corpo.webp',
      gait: 'adult', heightScale: 0.96,
      sceneNames: ['BrunoPaula'],
      tint: ['#fdf3da', '#4a3934', '#efbd9a']
    },
    {
      id: 'tio-lucas', category: 'family', name: 'Tio Lucas',
      portrait: F + 'lucas-retrato.webp', body: J + 'tio-lucas-solo-corpo.webp',
      fallbackBody: F + 'lucas-tom-corpo.webp',
      gait: 'adult', heightScale: 1.03,
      sceneNames: ['Lucas'],
      tint: ['#4a635a', '#4a362b', '#e2ad8c']
    },
    {
      id: 'tio-fabio', category: 'family', name: 'Tio Fábio',
      portrait: N + 'tio-fabio-retrato.webp', body: N + 'tio-fabio-corpo.webp',
      gait: 'adult', heightScale: 1.04,
      sceneNames: ['FabioAline'],
      tint: ['#a8dcc0', '#4b3a2f', '#ecbc9a']
    },
    {
      id: 'tia-aline', category: 'family', name: 'Tia Aline',
      portrait: N + 'tia-aline-retrato.webp', body: N + 'tia-aline-corpo.webp',
      gait: 'adult', heightScale: 0.99,
      sceneNames: ['FabioAline'],
      tint: ['#d9c58e', '#6b4d36', '#eec1a0']
    },
    {
      id: 'tio-ari', category: 'family', name: 'Tio Ari',
      portrait: N + 'tio-ari-retrato.webp', body: N + 'tio-ari-corpo.webp',
      gait: 'elder', heightScale: 1.02,
      sceneNames: ['AriWaniaIlde'],
      tint: ['#a9cbe6', '#5b4536', '#dca582']
    },
    {
      id: 'primo-mario', category: 'family', name: 'Primo Mário',
      portrait: F + 'mario-retrato.webp', body: F + 'mario-corpo.webp',
      gait: 'adult', heightScale: 1.01,
      sceneNames: ['Musica'],
      tint: ['#e596ad', '#48352c', '#e6b593']
    },
    {
      id: 'belinha', category: 'family', name: 'Belinha',
      portrait: N + 'belinha-retrato.webp', body: N + 'belinha-corpo.webp',
      gait: 'kid', heightScale: 0.84,
      sceneNames: ['BelinhaBia'],
      tint: ['#2f3f6e', '#593c2a', '#f0c4a0']
    },
    {
      id: 'prima-bia', category: 'family', name: 'Prima Bia',
      portrait: N + 'prima-bia-retrato.webp', body: N + 'prima-bia-corpo.webp',
      gait: 'adult', heightScale: 0.96,
      sceneNames: ['BelinhaBia'],
      tint: ['#4a4d55', '#4b3328', '#e6b896']
    },
    {
      id: 'prima-valentina', category: 'family', name: 'Prima Valentina',
      portrait: N + 'valentina-retrato.webp', body: N + 'valentina-corpo.webp',
      gait: 'kid', heightScale: 0.78,
      sceneNames: ['Primas'],
      tint: ['#7da3c8', '#b88c58', '#f2c9a8']
    },
    {
      id: 'prima-isabela', category: 'family', name: 'Prima Isabela',
      portrait: N + 'isabela-retrato.webp', body: N + 'isabela-corpo.webp',
      gait: 'kid', heightScale: 0.86,
      sceneNames: ['Primas'],
      tint: ['#f4f1ea', '#b98d5c', '#f1c7a4']
    },
    {
      id: 'julia', category: 'family', name: 'Júlia',
      portrait: J + 'julia-retrato.webp', body: J + 'julia-corpo.webp',
      fallbackPortrait: F + 'julia-cora-retrato.webp', fallbackBody: F + 'julia-cora-corpo.webp',
      gait: 'adult', heightScale: 0.99,
      sceneNames: ['Parque'],
      tint: ['#6e7c58', '#4f3a2e', '#ecc1a0']
    },
    {
      id: 'cora', category: 'family', name: 'Cora',
      portrait: J + 'cora-retrato.webp', body: J + 'cora-corpo.webp',
      fallbackPortrait: F + 'julia-cora-retrato.webp', fallbackBody: F + 'julia-cora-corpo.webp',
      gait: 'toddler', heightScale: 0.76,
      sceneNames: ['Parque'],
      tint: ['#d4584e', '#61412f', '#f1c7a6']
    }
  ];

  // Robô aspirador sozinho — a cena Gatinhos segue separada como encontro na pista.
  const robo = {
    id: 'robo-aspirador', category: 'robo', name: 'Robô aspirador', desc: 'Limpa a trilha sozinho',
    portrait: G + 'aspirador.webp', body: G + 'aspirador.webp',
    gait: 'robo', heightScale: 0.72, sceneNames: []
  };

  const all = [...dinos, ...family, robo];
  const BY_ID = new Map(all.map(entry => [entry.id, entry]));

  // Apelidos/chaves legadas mapeados para o ID canônico (evita quebra caso exista algum valor antigo)
  const ALIASES = {
    rubia: 'mamae',
    'rúbia': 'mamae',
    roney: 'papai',
    veronica: 'tia-nika',
    'verônica': 'tia-nika',
    'tia-veronica': 'tia-nika',
    'tio-ilde': 'til-ilde',
    valentina: 'prima-valentina',
    isabela: 'prima-isabela',
    mario: 'primo-mario',
    lucas: 'tio-lucas',
    rodolfo: 'dindo-rodolfo',
    daiane: 'dinda-daiane',
    humberto: 'vovo-humberto',
    ines: 'vovo-ines',
    'inês': 'vovo-ines',
    wania: 'vovo-wania',
    erasmo: 'vovo-erasmo',
    robo: 'robo-aspirador',
    aspirador: 'robo-aspirador'
  };

  function isValid(id) {
    return typeof id === 'string' && BY_ID.has(id);
  }

  function normalizeId(id) {
    if (typeof id !== 'string') return DEFAULT_ID;
    const raw = id.trim();
    if (BY_ID.has(raw)) return raw;
    const low = raw.toLowerCase();
    if (BY_ID.has(low)) return low;
    if (ALIASES[low] && BY_ID.has(ALIASES[low])) return ALIASES[low];
    return DEFAULT_ID;
  }

  function get(id) {
    if (typeof id !== 'string') return null;
    const raw = id.trim();
    if (BY_ID.has(raw)) return BY_ID.get(raw);
    const low = raw.toLowerCase();
    if (BY_ID.has(low)) return BY_ID.get(low);
    if (ALIASES[low]) return BY_ID.get(ALIASES[low]) || null;
    return null;
  }

  function resolve(id) {
    return BY_ID.get(normalizeId(id));
  }

  function getByCategory(cat) {
    if (cat === 'dinos') return dinos;
    if (cat === 'family') return family;
    if (cat === 'robo') return [robo];
    return all;
  }

  function isDino(id) {
    const e = get(id);
    return Boolean(e && e.category === 'dinos');
  }

  function isFamily(id) {
    const e = get(id);
    return Boolean(e && e.category === 'family');
  }

  function isRobo(id) {
    const e = get(id);
    return Boolean(e && e.category === 'robo');
  }

  // Verdadeiro quando o personagem escolhido pelo jogador participa do encontro `sceneName`.
  function conflictsWithScene(playerId, sceneName) {
    if (!sceneName) return false;
    const e = get(playerId);
    if (!e || !e.sceneNames || !e.sceneNames.length) return false;
    return e.sceneNames.includes(sceneName);
  }

  function filterCompatibleScenes(playerId, list) {
    if (!Array.isArray(list)) return [];
    return list.filter(item => {
      const name = typeof item === 'string' ? item : item && item.name;
      return !conflictsWithScene(playerId, name);
    });
  }

  function getStorage(customStorage) {
    if (customStorage) return customStorage;
    try {
      return typeof globalThis !== 'undefined' ? globalThis.localStorage : null;
    } catch (_) {
      return null;
    }
  }

  // Carrega escolha salva e migra automaticamente saves antigos (`dinoEspecie`).
  function loadChoice(customStorage) {
    const store = getStorage(customStorage);
    if (!store || typeof store.getItem !== 'function') return DEFAULT_ID;
    try {
      const saved = store.getItem(STORAGE_KEY);
      if (saved && get(saved)) return normalizeId(saved);
      const legacy = store.getItem(LEGACY_DINO_KEY);
      if (legacy && get(legacy)) {
        const migrated = normalizeId(legacy);
        try { if (typeof store.setItem === 'function') store.setItem(STORAGE_KEY, migrated); } catch (_) {}
        return migrated;
      }
    } catch (_) {}
    return DEFAULT_ID;
  }

  function saveChoice(id, customStorage) {
    const canonical = normalizeId(id);
    const store = getStorage(customStorage);
    if (store && typeof store.setItem === 'function') {
      try {
        store.setItem(STORAGE_KEY, canonical);
        if (isDino(canonical)) store.setItem(LEGACY_DINO_KEY, canonical);
      } catch (_) {}
    }
    return canonical;
  }

  function assetPaths(id) {
    const e = get(id);
    if (!e) return [];
    const out = [];
    if (e.portrait) out.push(e.portrait);
    if (e.body && e.body !== e.portrait) out.push(e.body);
    return out;
  }

  function preload(idsOrCategory) {
    const loader = typeof globalThis !== 'undefined' ? globalThis.SerenoAssets : null;
    if (!loader || typeof loader.preload !== 'function') return Promise.resolve([]);
    let items;
    if (!idsOrCategory) items = all;
    else if (typeof idsOrCategory === 'string') {
      items = (idsOrCategory === 'dinos' || idsOrCategory === 'family' || idsOrCategory === 'robo')
        ? getByCategory(idsOrCategory)
        : [resolve(idsOrCategory)];
    } else if (Array.isArray(idsOrCategory)) {
      items = idsOrCategory.map(x => (typeof x === 'string' ? get(x) : x)).filter(Boolean);
    } else {
      items = [idsOrCategory];
    }
    const paths = [];
    const seen = new Set();
    for (const item of items) {
      for (const p of [item.portrait, item.body]) {
        if (p && !seen.has(p)) { seen.add(p); paths.push(p); }
      }
    }
    return loader.preload(paths);
  }

  function preloadPortraits() {
    const loader = typeof globalThis !== 'undefined' ? globalThis.SerenoAssets : null;
    if (!loader || typeof loader.preload !== 'function') return Promise.resolve([]);
    const paths = [...new Set(all.map(e => e.portrait).filter(Boolean))];
    return loader.preload(paths);
  }

  function validate() {
    const seen = new Set();
    const duplicateIds = [];
    const missingFields = [];
    const forbiddenNames = [];
    const forbiddenRe = /\b(r[uú]bia|roney|ver[oô]nica)\b/i;
    for (const e of all) {
      if (seen.has(e.id)) duplicateIds.push(e.id);
      seen.add(e.id);
      if (!e.id || !e.category || !e.name || !e.portrait || !e.body || !e.gait || !Array.isArray(e.sceneNames)) {
        missingFields.push(e.id || '(sem id)');
      }
      if (forbiddenRe.test(e.name)) forbiddenNames.push(`${e.id}:${e.name}`);
    }
    return {
      ok: duplicateIds.length === 0 && missingFields.length === 0 && forbiddenNames.length === 0 && dinos.length === 4 && family.length === 28,
      dinoCount: dinos.length,
      familyCount: family.length,
      roboCount: 1,
      totalCount: all.length,
      duplicateIds,
      missingFields,
      forbiddenNames
    };
  }

  const api = {
    DEFAULT_ID,
    STORAGE_KEY,
    LEGACY_DINO_KEY,
    CATEGORIES,
    dinos,
    family,
    robo,
    all,
    isValid,
    normalizeId,
    get,
    resolve,
    getByCategory,
    isDino,
    isFamily,
    isRobo,
    conflictsWithScene,
    filterCompatibleScenes,
    loadChoice,
    saveChoice,
    assetPaths,
    preload,
    preloadPortraits,
    validate
  };

  if (typeof window !== 'undefined') window.SerenoRoster = api;
  if (typeof globalThis !== 'undefined') globalThis.SerenoRoster = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
