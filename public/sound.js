/* Original marimba-like cues, nylon guitar phrase, and narration ducking for the forest trail. */
(() => {
  'use strict';

  // Each note is [offset in seconds, frequency in hertz, length in seconds].
  const cues = {
    start:  [[0, 392, .14], [.11, 494, .14], [.22, 587, .23]],
    jump:   [[0, 392, .1], [.06, 523, .14]],
    leaf:   [[0, 659, .11], [.075, 784, .17]],
    bump:   [[0, 247, .1], [.075, 220, .15]],
    family: [[0, 392, .14], [.12, 494, .15], [.25, 587, .28]],
    // Fallback voicing if the nylon guitar MP3 has not decoded yet.
    guitar: [[0, 196, .48], [.075, 293.66, .42], [.155, 392, .45],
             [.32, 493.88, .41], [.54, 440, .26], [.69, 392, .4]],
    cats:   [[0, 554, .11], [.12, 659, .13], [.29, 554, .14]],
    pause:  [[0, 440, .12], [.09, 330, .17]]
  };

  // Folhas seguidas sobem esta escala pentatônica; qualquer sequência soa como melodia.
  const LEAF_SCALE = [587.33, 659.26, 783.99, 880, 987.77, 1174.66, 1318.51, 1567.98];

  // Surpresas do passeio: [início, hertz, duração, volume, deslize, timbre].
  const gestures = {
    boa:      [[0, 1174.66, .08, .07], [.055, 1567.98, .14, .06]],
    festa:    [[0, 783.99, .16, .14], [.10, 987.77, .16, .13], [.20, 1174.66, .18, .12],
               [.33, 783.99, .46, .10], [.33, 1174.66, .46, .09], [.33, 1567.98, .52, .09]],
    arcoiris: [[0, 587.33, .13, .12], [.08, 659.26, .13, .12], [.16, 783.99, .13, .12], [.24, 880, .13, .11],
               [.32, 987.77, .13, .11], [.40, 1174.66, .14, .10], [.48, 1318.51, .14, .10],
               [.60, 783.99, .80, .09], [.60, 987.77, .80, .08], [.60, 1174.66, .85, .08], [.60, 1567.98, .90, .07]],
    carinho:  [[0, 587.33, .11, .12], [.08, 739.99, .11, .12], [.16, 880, .24, .12]],
    amigo:    [[0, 196, .17, .15, 1.42, 'triangle'], [.20, 261.63, .26, .15, 1.30, 'triangle']],
    capivara: [[0, 698.46, .10, .10, 1.16], [.13, 830.61, .15, .10, 1.10]],
    passaro:  [[0, 1864.66, .08, .055], [.13, 1760, .07, .05], [.23, 2489.02, .20, .06, .84]],
    coelhinho: [[0, 987.77, .07, .09, 1.10], [.10, 1174.66, .10, .09, 1.10]],

    // Desafios: missões, ovos, filhotes e o que aparece na pista
    missao:    [[0, 523.25, .12, .11], [.10, 659.26, .12, .11], [.20, 783.99, .20, .11]],
    estrela:   [[0, 659.26, .12, .13], [.09, 783.99, .12, .13], [.18, 987.77, .12, .12], [.28, 1318.51, .42, .11],
                [.28, 783.99, .42, .08], [.40, 1975.53, .30, .045]],
    bolha:     [[0, 523.25, .07, .13, 1.9], [.05, 1318.51, .08, .06, 1.3]],
    boing:     [[0, 220, .16, .15, 2.1, 'triangle'], [.13, 392, .20, .11, 1.45], [.30, 587.33, .18, .07, 1.2]],
    nham:      [[0, 440, .07, .13, .72, 'triangle'], [.10, 415.30, .07, .12, .72, 'triangle'], [.21, 783.99, .14, .09]],
    ovo:       [[0, 587.33, .09, .11, 1.12], [.11, 739.99, .09, .11, 1.12], [.23, 880, .22, .11]],
    nasceu:    [[0, 1174.66, .05, .07], [.09, 1396.91, .05, .07], [.20, 523.25, .14, .13], [.31, 659.26, .14, .13], [.42, 783.99, .14, .12],
                [.54, 1046.50, .55, .11], [.54, 659.26, .55, .08], [.54, 783.99, .55, .08], [.72, 1567.98, .40, .05]],
    marco:     [[0, 783.99, .10, .10], [.09, 1046.50, .24, .10]],
    figurinha: [[0, 987.77, .08, .09], [.07, 1318.51, .18, .08]],
    filhote:   [[0, 587.33, .10, .12, 1.35], [.13, 783.99, .14, .11, 1.25]],
    // Bichos da margem
    jabuti:    [[0, 174.61, .16, .15, 1.12, 'triangle'], [.22, 196, .22, .14, .90, 'triangle']],
    tucano:    [[0, 415.30, .10, .13, .80, 'triangle'], [.15, 415.30, .10, .13, .80, 'triangle'], [.30, 392, .15, .12, .78, 'triangle']],
    corujinha: [[0, 349.23, .20, .13, .94], [.28, 329.63, .11, .11, .97], [.42, 349.23, .30, .13, .90]],
    patinhos:  [[0, 466.16, .09, .11, .76, 'triangle'], [.15, 622.25, .07, .08, .80, 'triangle'], [.26, 659.26, .08, .08, .80, 'triangle']],
    sapinho:   [[0, 164.81, .10, .16, 1.55, 'triangle'], [.17, 185, .13, .15, 1.60, 'triangle']]
  };

  const GUITAR_ASSET = 'assets/audio/violao-do-mario.mp3';
  const STATIC_VOICE_MANIFEST = 'falas-manifest.json';
  const STATIC_VOICE_DIR = 'assets/audio/falas/';
  const STATIC_HOSTING = typeof window !== 'undefined' && typeof window.location === 'object' &&
    (window.location.hostname.endsWith('.github.io') ||
     window.location.hostname.endsWith('.web.app') ||
     window.location.hostname.endsWith('.firebaseapp.com') ||
     window.location.protocol === 'file:' ||
     /^\/Dino_do_Sereno(?:\/|$)/i.test(window.location.pathname || ''));
  const SFX_GAIN = 0.24;
  const GUITAR_GAIN = 0.42; // -21.4 LUFS MP3 -> gentle acoustic level unducked
  const VOICE_GAIN = 0.88;  // Keeps family narration clear above music and effects
  const DUCK_GAIN = 0.30;   // -10.5 dB smooth reduction on SFX + guitar while speaking
  const DUCK_ATTACK = 0.08;
  const DUCK_RELEASE = 0.35;

  let context = null;
  let duckBus = null;
  let output = null;
  let guitarOutput = null;
  let voiceOutput = null;
  let muted = false;
  let resumeRequest = null;
  let utterance = null;
  let speechFallbackTimer = null;
  let recording = null;
  let voiceRequest = null;
  let sceneVersion = 0;
  let voiceActive = false;
  let ducking = false;
  let duckTarget = 1.0;

  let guitarRawBytes = null;
  let guitarFetchPromise = null;
  let guitarBuffer = null;
  let guitarDecodePromise = null;
  let guitarSource = null;
  let guitarVersion = 0;
  const guitarNodes = new Set();
  let noiseBuffer = null;

  let readyClips = new Set();
  let staticReadyClips = new Set();
  let sceneScripts = new Map();
  let statusRequest = null;
  let staticManifestRequest = null;
  const voiceBufferCache = new Map();
  const preparingVoices = new Set();
  let lastVoiceSource = null;
  let lastVoiceClipId = null;
  const sounding = new Set();

  function setDucking(active) {
    const next = Boolean(active);
    ducking = next;
    duckTarget = next ? DUCK_GAIN : 1.0;
    if (!duckBus || !context) return;
    try {
      const now = context.currentTime;
      const param = duckBus.gain;
      if (typeof param.cancelScheduledValues === 'function') param.cancelScheduledValues(now);
      if (typeof param.setValueAtTime === 'function') param.setValueAtTime(param.value, now);
      if (typeof param.setTargetAtTime === 'function') {
        param.setTargetAtTime(duckTarget, now, next ? DUCK_ATTACK / 3 : DUCK_RELEASE / 3);
      } else {
        param.setValueAtTime(duckTarget, now);
      }
    } catch (_) {}
  }

  function clearSpeechTimer() {
    if (speechFallbackTimer) {
      clearTimeout(speechFallbackTimer);
      speechFallbackTimer = null;
    }
  }

  function setVoiceActive(active) {
    voiceActive = Boolean(active);
    setDucking(voiceActive);
  }

  function fetchGuitarBytes() {
    if (guitarRawBytes) return Promise.resolve(guitarRawBytes);
    if (guitarFetchPromise) return guitarFetchPromise;
    if (typeof window.fetch !== 'function') return Promise.resolve(null);
    guitarFetchPromise = window.fetch(GUITAR_ASSET, { cache: 'no-cache' })
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(buf => {
        if (buf && buf.byteLength > 0) guitarRawBytes = buf;
        return guitarRawBytes;
      })
      .catch(() => null)
      .finally(() => { guitarFetchPromise = null; });
    return guitarFetchPromise;
  }

  function decodeGuitar() {
    if (guitarBuffer) return Promise.resolve(guitarBuffer);
    if (!context || context.state === 'closed') return Promise.resolve(null);
    if (guitarDecodePromise) return guitarDecodePromise;
    const ctxRef = context;
    guitarDecodePromise = fetchGuitarBytes()
      .then(bytes => {
        if (!bytes || !ctxRef || ctxRef.state === 'closed') return null;
        return ctxRef.decodeAudioData(bytes.slice(0));
      })
      .then(decoded => {
        if (decoded && ctxRef === context) guitarBuffer = decoded;
        return guitarBuffer;
      })
      .catch(() => null)
      .finally(() => { guitarDecodePromise = null; });
    return guitarDecodePromise;
  }

  function preloadGuitar() {
    fetchGuitarBytes().then(() => {
      if (context && context.state !== 'closed') decodeGuitar();
    });
  }

  function stopGuitar() {
    guitarVersion++;
    if (guitarSource) {
      const prev = guitarSource;
      guitarSource = null;
      try { prev.stop(); } catch (_) {}
      try { prev.disconnect(); } catch (_) {}
    }
    for (const node of guitarNodes) {
      try { node.stop(); } catch (_) {}
      try { node.disconnect(); } catch (_) {}
    }
    guitarNodes.clear();
  }

  function unlock() {
    if (muted) return;
    try {
      if (!context || context.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        // No iPhone e no iPad, a voz da família sai mesmo com o aparelho no silencioso;
        // quem quer silêncio usa o botão de som do jogo.
        try { if (window.navigator.audioSession) window.navigator.audioSession.type = 'playback'; } catch (_) {}
        context = new Audio();

        duckBus = context.createGain();
        duckBus.gain.value = duckTarget;
        duckBus.connect(context.destination);

        output = context.createGain();
        output.gain.value = muted ? 0 : SFX_GAIN;
        output.connect(duckBus);

        guitarOutput = context.createGain();
        guitarOutput.gain.value = muted ? 0 : GUITAR_GAIN;
        guitarOutput.connect(duckBus);

        voiceOutput = context.createGain();
        voiceOutput.gain.value = muted ? 0 : VOICE_GAIN;
        voiceOutput.connect(context.destination);

        guitarBuffer = null;
        guitarDecodePromise = null;
        noiseBuffer = null;
        voiceBufferCache.clear();
        decodeGuitar();
      }
      if (context.state !== 'running' && !resumeRequest) {
        // Capture the user gesture before yielding to Safari's audio startup.
        resumeRequest = Promise.resolve(context.resume()).catch(() => {}).finally(() => {
          resumeRequest = null;
        });
      }
    } catch (_) { /* Audio is optional. */ }
  }

  function stopVoice() {
    // decodeAudioData cannot be aborted. Its result belongs to this scene only.
    sceneVersion++;
    clearSpeechTimer();
    if (voiceRequest) voiceRequest.abort();
    voiceRequest = null;
    if (recording) {
      const previous = recording;
      recording = null;
      try { previous.stop(); } catch (_) {}
    }
    if (utterance) {
      utterance = null;
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    setVoiceActive(false);
  }

  function setMuted(value) {
    muted = !!value;
    if (muted) {
      stopVoice();
      stopGuitar();
      for (const node of sounding) {
        try { node.stop(); } catch (_) {}
      }
    }
    if (context) {
      const now = context.currentTime;
      const setBus = (bus, val) => {
        if (!bus) return;
        try {
          bus.gain.cancelScheduledValues?.(now);
          bus.gain.setValueAtTime(val, now);
          bus.gain.value = val;
        } catch (_) {}
      };
      setBus(output, muted ? 0 : SFX_GAIN);
      setBus(guitarOutput, muted ? 0 : GUITAR_GAIN);
      setBus(voiceOutput, muted ? 0 : VOICE_GAIN);
    }
  }

  function tone(start, hz, duration, shape, volume, attack, glide) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(hz, start);
    if (glide) oscillator.frequency.exponentialRampToValueAtTime(hz * glide, start + duration);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(output);
    sounding.add(oscillator);
    oscillator.onended = () => {
      sounding.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + duration + .01);
  }

  function playSynthCue(kind) {
    const notes = Object.prototype.hasOwnProperty.call(cues, kind) && cues[kind];
    if (muted || !notes || !context || !output) return;
    if (context.state !== 'running' && !resumeRequest) return;
    try {
      const now = context.currentTime;
      for (const [offset, hz, duration] of notes) {
        const start = now + offset + .006;
        if (kind === 'guitar') {
          tone(start, hz, duration, 'triangle', .14, .006, 0);
          tone(start, hz * 2, duration * .48, 'sine', .035, .003, 0);
        } else {
          tone(start, hz, duration, 'sine', .17, .014, kind === 'jump' ? 1.07 : 0);
        }
      }
    } catch (_) { /* An interrupted route must never interrupt play. */ }
  }

  function playGesture(notes) {
    if (muted || !context || !output) return;
    if (context.state !== 'running' && !resumeRequest) return;
    try {
      const now = context.currentTime + .006;
      for (const [offset, hz, duration, volume, glide = 0, shape = 'sine'] of notes) {
        tone(now + offset, hz, duration, shape, volume, .012, glide);
      }
    } catch (_) { /* Audio must never interrupt play. */ }
  }

  function playLeaf(step) {
    const n = Math.max(0, Math.min(LEAF_SCALE.length - 2, step | 0));
    const volume = .17 - n * .009; // as notas agudas soam mais alto; o volume desce para equilibrar
    playGesture([[0, LEAF_SCALE[n], .11, volume], [.07, LEAF_SCALE[n + 1], .18, volume]]);
  }

  function startGuitarBuffer(buffer) {
    if (muted || !buffer || !context || !guitarOutput) return false;
    if (context.state !== 'running' && !resumeRequest) return false;
    try {
      stopGuitar();
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(guitarOutput);
      source.onended = () => {
        try { source.disconnect(); } catch (_) {}
        if (guitarSource === source) guitarSource = null;
      };
      guitarSource = source;
      source.start(context.currentTime + 0.008);
      return true;
    } catch (_) {
      return false;
    }
  }

  function playGuitar() {
    if (muted) return;
    if (!context || context.state === 'closed') unlock();
    if (!context || !guitarOutput) return;
    if (guitarBuffer) {
      if (startGuitarBuffer(guitarBuffer)) return;
    }
    const version = ++guitarVersion;
    const decode = decodeGuitar();
    let settled = false;
    const fallbackTimer = setTimeout(() => {
      if (settled || version !== guitarVersion || muted) return;
      settled = true;
      playSynthCue('guitar');
    }, 180);

    decode.then(buf => {
      if (settled) return;
      clearTimeout(fallbackTimer);
      settled = true;
      if (version !== guitarVersion || muted) return;
      if (!buf || !startGuitarBuffer(buf)) {
        playSynthCue('guitar');
      }
    });
  }

  function playNikaGuitar() {
    if (muted) return;
    if (!context || context.state === 'closed') unlock();
    if (!context || !guitarOutput) return;
    if (context.state !== 'running' && !resumeRequest) return;
    try {
      stopGuitar();
      // Original warm fingerpicked D-major / A7-resolve acoustic chord phrase
      // distinct from Primo Mário's G-major nylon guitar recording.
      const pluckNotes = [
        [0.00, 146.83, 0.95, 0.17], // D3 bass thumb
        [0.08, 220.00, 0.85, 0.14], // A3
        [0.16, 293.66, 0.80, 0.15], // D4
        [0.24, 369.99, 0.85, 0.16], // F#4
        [0.42, 440.00, 0.55, 0.15], // A4 melody
        [0.62, 369.99, 0.50, 0.13], // F#4
        [0.80, 329.63, 0.55, 0.13], // E4
        [0.98, 293.66, 0.90, 0.16], // D4
        [1.06, 440.00, 0.85, 0.13], // A4 warm ring
        [1.14, 587.33, 0.95, 0.12]  // D5 shimmer
      ];
      const now = context.currentTime + 0.01;
      for (const [offset, hz, duration, gain] of pluckNotes) {
        const start = now + offset;
        const osc = context.createOscillator();
        const overtone = context.createOscillator();
        const filter = context.createBiquadFilter();
        const env = context.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(hz, start);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(hz * 2, start);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(2600, hz * 5.2), start);
        filter.frequency.exponentialRampToValueAtTime(Math.max(420, hz * 1.6), start + duration);
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(gain, start + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        const overtoneGain = context.createGain();
        overtoneGain.gain.setValueAtTime(0.26, start);
        osc.connect(filter);
        overtone.connect(overtoneGain);
        overtoneGain.connect(filter);
        filter.connect(env);
        env.connect(guitarOutput);
        guitarNodes.add(osc);
        guitarNodes.add(overtone);
        sounding.add(osc);
        sounding.add(overtone);
        osc.onended = () => {
          guitarNodes.delete(osc);
          sounding.delete(osc);
          try { osc.disconnect(); filter.disconnect(); env.disconnect(); } catch (_) {}
        };
        overtone.onended = () => {
          guitarNodes.delete(overtone);
          sounding.delete(overtone);
          try { overtone.disconnect(); overtoneGain.disconnect(); } catch (_) {}
        };
        osc.start(start);
        osc.stop(start + duration + 0.02);
        overtone.start(start);
        overtone.stop(start + Math.min(duration * 0.65, 0.45) + 0.02);
      }
    } catch (_) { /* Audio must never interrupt play. */ }
  }

  // Ruído macio de base para o sopro do aspirador e para a água da poça
  function softNoise() {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(context.sampleRate * 0.34);
    noiseBuffer = context.createBuffer(1, len, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.85 * b0 + 0.15 * white;
      data[i] = b0 * 2.2;
    }
    return noiseBuffer;
  }

  // Sopro filtrado curto: [início, duração, volume, ataque, frequência inicial, frequência final, Q]
  function whoosh(now, [offset, duration, volume, attack, from, to, q]) {
    const start = now + offset, noise = context.createBufferSource();
    noise.buffer = softNoise();
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.setValueAtTime(q, start);
    band.frequency.setValueAtTime(from, start);
    band.frequency.exponentialRampToValueAtTime(to, start + duration * 0.83);
    const env = context.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(volume, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    noise.connect(band);
    band.connect(env);
    env.connect(output);
    sounding.add(noise);
    noise.onended = () => {
      sounding.delete(noise);
      try { noise.disconnect(); band.disconnect(); env.disconnect(); } catch (_) {}
    };
    noise.start(start);
    noise.stop(start + duration + 0.01);
  }

  // Aspirador: sopro de 170 ms e um brilho no fim. Poça: a água sobe, cai em gotas e termina num pingo.
  const AIR = {
    suction: { noise: [[0, .18, .24, .035, 420, 1180, 2.2]], notes: [[.09, 698.46, .08, .10, 1.12], [.15, 880, .11, .09]] },
    poca: { noise: [[0, .30, .30, .012, 1500, 480, .8], [.13, .20, .14, .02, 2100, 900, 1.2]],
      notes: [[.02, 261.63, .14, .11, 1.7], [.20, 783.99, .07, .06, 1.5], [.30, 1046.50, .08, .05, 1.4]] }
  };
  function playAir(kind) {
    if (muted) return;
    if (!context || context.state === 'closed') unlock();
    if (!context || !output) return;
    if (context.state !== 'running' && !resumeRequest) return;
    try {
      const now = context.currentTime + 0.005;
      for (const puff of AIR[kind].noise) whoosh(now, puff);
      for (const [offset, hz, duration, volume, glide = 0] of AIR[kind].notes) tone(now + offset, hz, duration, 'sine', volume, 0.01, glide);
    } catch (_) { /* Audio must never interrupt play. */ }
  }

  function play(kind, step) {
    if (kind === 'pause') {
      stopVoice();
      stopGuitar();
    }
    if (kind === 'leaf' && Number.isInteger(step)) {
      playLeaf(step);
      return;
    }
    if (Object.prototype.hasOwnProperty.call(gestures, kind)) {
      playGesture(gestures[kind]);
      return;
    }
    if (kind === 'guitar') {
      playGuitar();
      return;
    }
    if (kind === 'nikaGuitar') {
      playNikaGuitar();
      return;
    }
    if (Object.prototype.hasOwnProperty.call(AIR, kind)) {
      playAir(kind);
      return;
    }
    playSynthCue(kind);
  }

  function speakOnDevice(text, version) {
    if (muted || !text) return;
    try {
      const synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance) return;
      const matches = synth.getVoices().filter(v => /^pt[-_]BR(?:[-_]|$)/i.test(v.lang));
      const quality = v => {
        if (/premium|natural|neural|aprimorada?|aperfeiçoad[ao]|enhanced|melhorad[ao]/i.test(v.name)) return 2;
        return v.localService ? 1 : 0;
      };
      const voice = matches.sort((a, b) => quality(b) - quality(a))[0];
      const line = new window.SpeechSynthesisUtterance(String(text));
      if (voice) line.voice = voice;
      line.lang = 'pt-BR';
      line.rate = .92;
      line.volume = .90;

      const finish = () => {
        clearSpeechTimer();
        if (utterance === line) utterance = null;
        if (sceneVersion === version) setVoiceActive(false);
      };
      line.onend = line.onerror = finish;
      utterance = line;
      setVoiceActive(true);
      clearSpeechTimer();
      const estimatedMs = Math.min(7500, Math.max(2200, String(text).length * 75));
      speechFallbackTimer = setTimeout(finish, estimatedMs);
      synth.speak(line);
    } catch (_) {
      utterance = null;
      setVoiceActive(false);
    }
  }

  function refreshStaticClips() {
    if (staticManifestRequest || typeof window.fetch !== 'function') return staticManifestRequest;
    if (typeof window !== 'undefined' && window.location?.protocol === 'file:') return null;
    const request = new AbortController();
    const deadline = setTimeout(() => request.abort(), 3500);
    staticManifestRequest = window.fetch(STATIC_VOICE_MANIFEST, { signal: request.signal, cache: 'no-cache' })
      .then(async response => {
        if (!response.ok) return;
        const result = await response.json();
        if (Array.isArray(result?.clips)) {
          staticReadyClips = new Set(
            result.clips.filter(id => typeof id === 'string' && /^corr-\d{2}$/.test(id))
          );
        }
      })
      .catch(() => { /* Static clips remain optional and fall back cleanly to speechSynthesis. */ })
      .finally(() => { clearTimeout(deadline); staticManifestRequest = null; });
    return staticManifestRequest;
  }

  function refreshClips() {
    if (!staticReadyClips.size) refreshStaticClips();
    if (STATIC_HOSTING || statusRequest || typeof window.fetch !== 'function') return statusRequest;
    const request = new AbortController();
    const deadline = setTimeout(() => request.abort(), 3500);
    statusRequest = window.fetch('/api/narracao/status', { signal: request.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) return;
        const result = await response.json();
        if (Array.isArray(result.ready)) readyClips = new Set(result.ready);
        if (Array.isArray(result.scenes)) {
          sceneScripts = new Map(result.scenes
            .filter(scene => scene && typeof scene.id === 'string' &&
              typeof scene.text === 'string' && scene.text.trim())
            .map(scene => [scene.id, scene.text]));
        }
      })
      .catch(() => { /* The existing voice list still works offline. */ })
      .finally(() => { clearTimeout(deadline); statusRequest = null; });
    return statusRequest;
  }

  function startVoiceBuffer(buffer, version, sourceKind, id) {
    if (muted || !buffer || !context || !voiceOutput) return false;
    if (version !== sceneVersion || context.state !== 'running') return false;
    try {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(voiceOutput);
      source.onended = () => {
        try { source.disconnect(); } catch (_) {}
        if (recording === source) recording = null;
        if (sceneVersion === version) setVoiceActive(false);
      };
      recording = source;
      lastVoiceSource = sourceKind;
      lastVoiceClipId = id;
      setVoiceActive(true);
      source.start();
      return true;
    } catch (_) {
      return false;
    }
  }

  function rememberVoice(id, buffer) {
    voiceBufferCache.delete(id);
    voiceBufferCache.set(id, buffer);
    while (voiceBufferCache.size > 12) voiceBufferCache.delete(voiceBufferCache.keys().next().value);
  }

  // Busca e decodifica a próxima fala enquanto a pessoa ainda está longe, para a voz sair junto com o aceno.
  async function prepareVoice(id) {
    if (muted || typeof id !== 'string' || typeof window.fetch !== 'function') return;
    if (!context || context.state === 'closed' || voiceBufferCache.has(id) || preparingVoices.has(id)) return;
    const url = !STATIC_HOSTING && readyClips.has(id) ? '/api/narracao/audio/' + id
      : staticReadyClips.has(id) ? STATIC_VOICE_DIR + id + '.mp3' : null;
    if (!url) return;
    preparingVoices.add(id);
    const target = context;
    try {
      const response = await window.fetch(url);
      if (!response.ok) return;
      const buffer = await target.decodeAudioData(await response.arrayBuffer());
      if (target === context) rememberVoice(id, buffer);
    } catch (_) { /* speak() tenta de novo na hora certa. */ } finally {
      preparingVoices.delete(id);
    }
  }

  async function fetchAndDecodeVoice(url, cacheMode, version, request) {
    const response = await window.fetch(url, { signal: request.signal, cache: cacheMode });
    if (!response.ok) return null;
    const bytes = await response.arrayBuffer();
    if (version !== sceneVersion || !context || context.state === 'closed') return null;
    const buffer = await context.decodeAudioData(bytes);
    if (version !== sceneVersion) return null;
    return buffer;
  }

  async function speak(text, clipOrIndex) {
    stopVoice();
    if (muted || !text) return;
    const version = sceneVersion;
    let id = null;
    if (typeof clipOrIndex === 'string' && /^corr-\d{2}$/.test(clipOrIndex)) {
      id = clipOrIndex;
    } else if (Number.isInteger(clipOrIndex) && clipOrIndex >= 0) {
      id = 'corr-' + String(clipOrIndex + 1).padStart(2, '0');
    }
    if (!id) {
      lastVoiceSource = 'synth';
      lastVoiceClipId = null;
      speakOnDevice(text, version);
      return;
    }

    if (!context || context.state === 'closed') unlock();
    if (resumeRequest && context && context.state !== 'running') {
      await Promise.race([
        resumeRequest,
        new Promise(resolve => setTimeout(resolve, 150))
      ]);
      if (version !== sceneVersion || muted) return;
    }

    if (!STATIC_HOSTING && statusRequest && !readyClips.has(id)) await statusRequest;
    if (version !== sceneVersion || muted) return;
    if (staticManifestRequest && !staticReadyClips.has(id)) await staticManifestRequest;
    if (version !== sceneVersion || muted) return;

    const fallbackText = sceneScripts.get(id) || text;
    if (!context || !voiceOutput || context.state !== 'running') {
      lastVoiceSource = 'synth';
      lastVoiceClipId = id;
      speakOnDevice(fallbackText, version);
      return;
    }

    const cached = voiceBufferCache.get(id);
    if (cached && startVoiceBuffer(cached, version, 'cache', id)) {
      return;
    }

    const candidates = [];
    if (!STATIC_HOSTING && readyClips.has(id)) {
      candidates.push({ url: '/api/narracao/audio/' + id, cache: 'no-cache', kind: 'api' });
    }
    if (staticReadyClips.has(id)) {
      candidates.push({ url: STATIC_VOICE_DIR + id + '.mp3', cache: 'default', kind: 'static' });
    }
    if (!candidates.length) {
      lastVoiceSource = 'synth';
      lastVoiceClipId = id;
      speakOnDevice(fallbackText, version);
      return;
    }

    const request = new AbortController();
    voiceRequest = request;
    const timeout = setTimeout(() => request.abort(), 5000);
    try {
      for (const candidate of candidates) {
        if (version !== sceneVersion || request.signal.aborted) return;
        try {
          const buffer = await fetchAndDecodeVoice(candidate.url, candidate.cache, version, request);
          if (version !== sceneVersion) return;
          if (!buffer) continue;
          rememberVoice(id, buffer);
          if (!request.signal.aborted && startVoiceBuffer(buffer, version, candidate.kind, id)) {
            return;
          }
        } catch (_) {
          if (version !== sceneVersion) return;
        }
      }
      if (sceneVersion === version) {
        lastVoiceSource = 'synth';
        lastVoiceClipId = id;
        speakOnDevice(fallbackText, version);
      }
    } finally {
      clearTimeout(timeout);
      if (voiceRequest === request) voiceRequest = null;
    }
  }

  function getAudioState() {
    const sfx = output ? output.gain.value : (muted ? 0 : SFX_GAIN);
    const guitar = guitarOutput ? guitarOutput.gain.value : (muted ? 0 : GUITAR_GAIN);
    const voice = voiceOutput ? voiceOutput.gain.value : (muted ? 0 : VOICE_GAIN);
    const duck = duckBus ? duckBus.gain.value : duckTarget;
    return {
      muted,
      contextState: context ? context.state : 'uninitialized',
      guitarAsset: GUITAR_ASSET,
      guitarBytesLoaded: Boolean(guitarRawBytes),
      guitarDecoded: Boolean(guitarBuffer),
      guitarDuration: guitarBuffer ? guitarBuffer.duration : 0,
      guitarPlaying: Boolean(guitarSource),
      voiceActive,
      ducking,
      duckTarget,
      staticClipsCount: staticReadyClips.size,
      apiClipsCount: readyClips.size,
      cachedVoiceClips: [...voiceBufferCache.keys()],
      lastVoiceSource,
      lastVoiceClipId,
      gains: {
        voice,
        sfx,
        guitar,
        duck,
        effectiveSfx: sfx * duck,
        effectiveGuitar: guitar * duck,
        targetEffectiveGuitar: guitar * duckTarget
      }
    };
  }

  function stopAll() {
    stopVoice();
    stopGuitar();
  }

  refreshClips();
  preloadGuitar();
  window.addEventListener?.('pageshow', refreshClips);
  window.addEventListener?.('pagehide', stopAll);
  window.document?.addEventListener('visibilitychange', () => {
    if (window.document.hidden) stopAll();
    else refreshClips();
  });

  // Request the device's voice list before the first family encounter.
  try { window.speechSynthesis?.getVoices(); } catch (_) {}
  window.DinoSound = {
    unlock,
    setMuted,
    play,
    playGuitar,
    stopGuitar,
    preloadGuitar,
    speak,
    prepareVoice,
    isSpeaking: () => voiceActive,
    stopVoice,
    getAudioState
  };
})();
