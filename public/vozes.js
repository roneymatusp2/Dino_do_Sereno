(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const api = '/api/narracao/';
  const featuredVoice = {id:'4dlXQwYXFHlCAUmQAu9j', name:'Zozo', accent:'Português do Brasil · voz de personagem'};
  let canManage = false, signedIn, keyState = '';
  let scenes = [], ready = new Set(), sample = null, secret = false;
  let sampleVoiceId = '', sampleVersion = Date.now();
  let operation = '', stopRequested = false, audio = null, loaded = false;
  const key = () => get('key').value.trim();
  const voice = () => get('manual').value.trim() || get('voice').value;
  const size = text => [...text].length;
  const number = n => n.toLocaleString('pt-BR');
  const outstanding = () => scenes.filter(s => !ready.has(s.id));
  function message(text, error = false) {
    get('status').textContent = text;
    get('status').classList.toggle('error',error);
  }
  function fillVoices(voices, selection) {
    const choices = [featuredVoice, ...voices.filter(v => v.id !== featuredVoice.id)];
    if (selection && !choices.some(v => v.id === selection)) {
      choices.push({id:selection, name:selection === sampleVoiceId ? 'Voz da amostra salva' : 'Voz selecionada'});
    }
    const picker = get('voice');
    picker.replaceChildren(...choices.map(v => {
      const option = document.createElement('option');
      option.value = v.id;
      option.textContent = (v.name || v.id) + (v.accent ? ' · ' + v.accent : '');
      return option;
    }));
    picker.value = selection || featuredVoice.id;
  }
  function paint() {
    const busy = Boolean(operation), authorized = canManage && Boolean(key() || secret);
    const sampleDone = Boolean(sample && ready.has(sample.id));
    const differentVoice = sampleDone && Boolean(voice()) && voice() !== sampleVoiceId;
    const canGenerate = loaded && authorized && Boolean(voice());
    const todo = outstanding();
    const done = scenes.length - todo.length;
    for (const id of ['key','manual','voice']) get(id).disabled = busy || !canManage;
    for (const id of ['voiceSetup','sampleGuide','sample','bulkSetup']) get(id).hidden = !canManage;
    get('ownerSignIn').hidden = !loaded || canManage || signedIn !== false;
    get('configIssue').hidden = !canManage || keyState !== 'invalidValue';
    get('intro').textContent = canManage ? 'Escolha a voz que vai apresentar a família ao Sereno durante a corrida.' : 'Ouça a voz que acompanha o dinossaurinho.';
    get('listen').hidden = !canManage && !sampleDone;
    get('load').disabled = busy || !authorized;
    get('sample').textContent = differentVoice ? 'Gerar nova amostra' : 'Gerar amostra';
    get('sample').disabled = busy || !canGenerate || !sample || (sampleDone && !differentVoice);
    get('listen').disabled = !sampleDone || operation === 'sample';
    get('bulk').disabled = busy || !canGenerate || !sampleDone || differentVoice || !todo.length;
    get('cancel').hidden = operation !== 'bulk';
    get('cancel').disabled = stopRequested;
    get('retry').disabled = busy;
    get('keyHint').textContent = secret ? '(opcional: o jogo já tem uma chave configurada)' : '';
    if (!loaded) return;
    get('sampleText').textContent = sample ? '“' + sample.text + '”' : 'Nenhuma cena disponível.';
    let sampleNote = '';
    if (!canManage) {
      sampleNote = sampleDone ? '' : 'A amostra estará aqui quando a primeira fala for gravada.';
    } else if (differentVoice) {
      sampleNote = 'Gerar a nova amostra usa créditos (' + number(size(sample.text)) + ' caracteres) e substitui somente a gravação desta cena.';
    } else if (sampleDone) {
      sampleNote = 'Amostra salva. Você pode ouvir esta gravação novamente sem usar créditos.';
    } else if (sample) {
      sampleNote = number(size(sample.text)) + ' caracteres para gerar a amostra.';
    }
    get('sampleNote').textContent = sampleNote;
    const totalCharacters = todo.reduce((total,s) => total + size(s.text), 0);
    get('remaining').textContent = done + ' de ' + scenes.length + ' falas prontas. ' +
      (todo.length ? 'Faltam ' + todo.length + (todo.length === 1 ? ' fala' : ' falas') + ' (' +
      number(totalCharacters) + ' caracteres). A voz selecionada será usada nas próximas gravações.' : 'Todas as gravações estão disponíveis no jogo.');
    get('progress').max = Math.max(1,scenes.length);
    get('progress').value = done;
  }
  async function request(endpoint, data) {
    const headers = {Accept:'application/json'};
    const options = {headers,credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'};
    if (data !== undefined) {
      if (!canManage) throw new Error('Entre com a conta que administra o jogo para configurar as vozes.');
      options.method='POST';
      headers['Content-Type']='application/json';
      if (key()) headers['X-Voice-Setup-Key'] = key();
      options.body = JSON.stringify(data);
    }
    const response = await fetch(api+endpoint,options);
    const result = await response.json().catch(() => null);
    if (!response.ok || !result || result.error) {
      throw new Error(result?.error || 'O jogo não conseguiu concluir o pedido. Atualize as cenas e tente de novo.');
    }
    return result;
  }
  async function readStatus() {
    const data = await request('status');
    if (!Array.isArray(data.scenes) || !Array.isArray(data.ready)) throw new Error('A lista de cenas está indisponível.');
    scenes = data.scenes.filter(s => s && typeof s.id==='string' && typeof s.text==='string');
    ready = new Set(data.ready);
    const savedVoice = typeof data.sampleVoiceId === 'string' ? data.sampleVoiceId : '';
    if (savedVoice !== sampleVoiceId) sampleVersion = Date.now();
    sampleVoiceId = savedVoice;
    const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    sample = scenes.find(s => normalize(s.id)==='familia') ||
             scenes.find(s => normalize(s.title).includes('papai, mamae')) || scenes[0];
    canManage = data.canManage === true;
    signedIn = data.signedIn;
    keyState = data.keyState;
    secret = canManage && data.secretConfigured === true;
    if (!canManage) get('key').value = '';
    if (canManage && !get('voice').value) fillVoices([], sampleVoiceId);
    loaded = true;
    paint();
  }
  function textError(err) {
    return err instanceof TypeError ? 'Falha de conexão com o jogo.' : String(err?.message || 'Falha ao concluir o pedido.');
  }
  async function run(which, work) {
    if (operation) return;
    operation = which;
    stopRequested = false;
    paint();
    try { await work(); }
    catch(error) {
      const reason = textError(error);
      const generating = which==='bulk' || which==='sample';
      if (generating) {
        try { await readStatus(); } catch { loaded=false; }
      }
      get('retry').hidden = false;
      message(reason + (generating ? ' As falas salvas continuam disponíveis. Confira o progresso antes de retomar.' : ''), true);
    } finally {
      operation='';stopRequested=false;paint();
    }
  }
  function refresh() {
    return run('status',async () => {
      await readStatus();
      get('retry').hidden=true;
      message(scenes.length ? '' : 'As falas aparecerão aqui quando as cenas estiverem disponíveis.');
    });
  }
  get('load').onclick = () => run('list',async () => {
    message('Buscando suas vozes…');
    const data = await request('voices',{});
    const voices = (Array.isArray(data.voices)?data.voices:[]).filter(v => v && typeof v.id==='string');
    fillVoices(voices, get('voice').value || sampleVoiceId);
    get('voicesNotice').textContent = voices.length ? '' : 'Você também pode escolher outra voz pelo ID.';
    message('');
  });
  get('manual').oninput=() => { if(get('manual').value.trim()) get('manualArea').open=true;paint(); };
  get('voice').onchange=() => {get('manual').value='';paint();};
  get('key').oninput=paint;
  async function generate(scene, voiceId, replaceSample = false) {
    if (ready.has(scene.id) && !replaceSample) return;
    const params = {id:scene.id,voiceId};
    if (replaceSample) params.replaceSample=true;
    const result = await request('generate',params);
    if (result.ready!==true) throw new Error('O áudio dessa cena ainda não foi confirmado.');
    ready.add(scene.id);
    if (scene.id===sample?.id) {
      sampleVoiceId = typeof result.voiceId==='string' ? result.voiceId : voiceId;
      sampleVersion = Date.now();
    }
    paint();
  }
  get('sample').onclick=() => run('sample',async () => {
    const chosen = voice(), replaceSample = Boolean(sample && ready.has(sample.id));
    if (!sample || !chosen || (replaceSample && sampleVoiceId===chosen)) return;
    audio?.pause();
    message('Gerando a amostra…');
    await generate(sample,chosen,replaceSample);
    await readStatus();
    if (sampleVoiceId!==chosen) {
      message('Esta cena já tem uma gravação com outra voz. Ouça a amostra salva ou gere uma nova amostra com a voz escolhida.');
      return;
    }
    message('A amostra está pronta para ouvir.');
  });
  get('listen').onclick=() => {
    if (!sample || !ready.has(sample.id)) return;
    audio?.pause();
    audio=new Audio(api+'audio/'+encodeURIComponent(sample.id)+'?v='+sampleVersion);
    audio.play().catch(()=>message('Não foi possível ouvir a gravação. Tente novamente.',true));
  };
  get('bulk').onclick=() => run('bulk',async () => {
    if (!sample || !ready.has(sample.id) || !voice()) return;
    const chosen = voice();
    await readStatus();
    const todo = outstanding();
    if (todo.length && (!ready.has(sample.id) || sampleVoiceId!==chosen)) {
      message('Gere uma amostra com a voz escolhida antes das falas restantes.');
      return;
    }
    for (const scene of todo) {
      if (stopRequested) break;
      message('Gravando “'+(scene.title || scene.id)+'”…');
      await generate(scene,chosen);
    }
    message(outstanding().length ? 'Geração interrompida. Você pode retomar a partir da próxima fala.' : 'Tudo pronto! As vozes já estão disponíveis no jogo.');
  });
  get('cancel').onclick=() => {stopRequested=true;paint();message('A gravação em andamento será concluída.');};
  get('retry').onclick=refresh;
  window.addEventListener('pagehide',()=>{get('key').value='';stopRequested=true;audio?.pause();});
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  refresh();
})();
