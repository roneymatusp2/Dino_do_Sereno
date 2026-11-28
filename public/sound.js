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

  const GUITAR_ASSET = 'assets/audio/violao-do-mario.mp3';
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

  let readyClips = new Set();
  let sceneScripts = new Map();
  let statusRequest = null;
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
  }

  function unlock() {
    if (muted) return;
    try {
      if (!context || context.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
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

  function play(kind) {
    if (kind === 'pause') {
      stopVoice();
      stopGuitar();
    }
    if (kind === 'guitar') {
      playGuitar();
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

  function refreshClips() {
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
    if (STATIC_HOSTING || !id) {
      speakOnDevice(text, version);
      return;
    }
    if (statusRequest && !readyClips.has(id)) await statusRequest;
    if (version !== sceneVersion) return;
    const fallbackText = sceneScripts.get(id) || text;
    if (!readyClips.has(id) || !context || !voiceOutput) {
      speakOnDevice(fallbackText, version);
      return;
    }

    const request = new AbortController();
    voiceRequest = request;
    const timeout = setTimeout(() => request.abort(), 4000);
    try {
      const response = await window.fetch('/api/narracao/audio/' + id, {
        signal: request.signal, cache: 'no-cache'
      });
      if (!response.ok) throw new Error('Clip unavailable');
      const bytes = await response.arrayBuffer();
      if (version !== sceneVersion) return;
      const buffer = await context.decodeAudioData(bytes);
      if (version !== sceneVersion) return;
      if (request.signal.aborted || context.state !== 'running') throw new Error('Clip unavailable');
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(voiceOutput);
      source.onended = () => {
        source.disconnect();
        if (recording === source) recording = null;
        if (sceneVersion === version) setVoiceActive(false);
      };
      recording = source;
      setVoiceActive(true);
      source.start();
    } catch (_) {
      if (sceneVersion === version) speakOnDevice(fallbackText, version);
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
    stopVoice,
    getAudioState
  };
})();
