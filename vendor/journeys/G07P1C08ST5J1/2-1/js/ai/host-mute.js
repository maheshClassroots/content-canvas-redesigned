/**
 * host-mute.js — applet-side mute boot (canonical fleet copy).
 *
 * Load this FIRST in every MCP applet entry HTML (before audio/SFX scripts).
 * Cross-origin embeds (S3) cannot receive host-injected boot; this file ensures
 * sidebar mute silences iframe SFX via patched Audio APIs + postMessage listener.
 *
 * Host (ai-tutor) posts: host:mute, bridge mute, sim:hostState.audioMuted
 * Keep in sync with ai-tutor/src/utils/iframeMuteBoot.js IFRAME_MUTE_BOOT_SCRIPT.
 *
 * Golden reference: sims/CIRCLE-CHECK-3.2.
 * Contract: docs/SIMULATION_CONTRACT.md §7.11, MCP_APPLET_SPEC.md §2.7.
 */
(function () {
  'use strict';
  if (window.__MAX_MUTE_BOOT__) return;
  window.__MAX_MUTE_BOOT__ = true;

  var muted = false;
  var media = [];
  var contexts = [];

  function trackMedia(el) {
    if (!el || media.indexOf(el) !== -1) return;
    media.push(el);
    applyOne(el);
  }

  function applyOne(el) {
    try {
      if (typeof el.__maxVol !== 'number') el.__maxVol = el.volume;
      if (muted) {
        el.muted = true;
        el.volume = 0;
      } else {
        el.muted = false;
        el.volume = typeof el.__maxVol === 'number' ? el.__maxVol : 1;
      }
    } catch (e) { /* ignore */ }
  }

  function trackContext(ctx) {
    if (!ctx || contexts.indexOf(ctx) !== -1) return;
    contexts.push(ctx);
    try {
      if (muted && ctx.state === 'running') ctx.suspend();
      else if (!muted && ctx.state === 'suspended') ctx.resume();
    } catch (e) { /* ignore */ }
  }

  function cancelSpeech() {
    try {
      var syn = window.speechSynthesis;
      if (syn && syn.speaking) syn.cancel();
    } catch (e) { /* ignore */ }
  }

  function applyAll(next) {
    muted = !!next;
    window.__MAX_MUTED__ = muted;
    if (muted) cancelSpeech();
    try {
      document.querySelectorAll('audio, video').forEach(trackMedia);
    } catch (e) { /* ignore */ }
    for (var i = 0; i < media.length; i++) applyOne(media[i]);
    for (var j = 0; j < contexts.length; j++) {
      try {
        if (muted) contexts[j].suspend();
        else contexts[j].resume();
      } catch (e) { /* ignore */ }
    }
    try {
      window.dispatchEvent(new CustomEvent('max:mute', { detail: { muted: muted } }));
    } catch (e) { /* ignore */ }
  }

  // Patch HTMLMediaElement.play
  try {
    var proto = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
    if (proto && !proto.__maxPlayPatched) {
      var origPlay = proto.play;
      proto.play = function () {
        trackMedia(this);
        if (muted) {
          try { this.muted = true; this.volume = 0; } catch (e) { /* ignore */ }
        }
        return origPlay.apply(this, arguments);
      };
      proto.__maxPlayPatched = true;
    }
  } catch (e) { /* ignore */ }

  // Patch Audio constructor
  try {
    if (typeof window.Audio === 'function' && !window.Audio.__maxPatched) {
      var OrigAudio = window.Audio;
      function PatchedAudio(src) {
        var a = src != null ? new OrigAudio(src) : new OrigAudio();
        trackMedia(a);
        return a;
      }
      PatchedAudio.prototype = OrigAudio.prototype;
      PatchedAudio.__maxPatched = true;
      try { Object.defineProperty(PatchedAudio, 'name', { value: 'Audio' }); } catch (e) { /* ignore */ }
      window.Audio = PatchedAudio;
    }
  } catch (e) { /* ignore */ }

  // Patch speechSynthesis.speak
  try {
    var syn = window.speechSynthesis;
    if (syn && !syn.__maxSpeakPatched) {
      var origSpeak = syn.speak.bind(syn);
      syn.speak = function (utt) {
        if (muted) return;
        return origSpeak(utt);
      };
      syn.__maxSpeakPatched = true;
    }
  } catch (e) { /* ignore */ }

  // Track AudioContext create / resume
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC && !AC.__maxPatched) {
      var OrigAC = AC;
      var PatchedAC = function () {
        var ctx = new OrigAC();
        trackContext(ctx);
        return ctx;
      };
      PatchedAC.prototype = OrigAC.prototype;
      Object.keys(OrigAC).forEach(function (k) {
        try { PatchedAC[k] = OrigAC[k]; } catch (e) { /* ignore */ }
      });
      PatchedAC.__maxPatched = true;
      if (window.AudioContext) window.AudioContext = PatchedAC;
      if (window.webkitAudioContext) window.webkitAudioContext = PatchedAC;

      var origResume = OrigAC.prototype.resume;
      if (origResume) {
        OrigAC.prototype.resume = function () {
          trackContext(this);
          if (muted) return Promise.resolve();
          return origResume.apply(this, arguments);
        };
      }
    }
  } catch (e) { /* ignore */ }

  function onHostMessage(d) {
    if (!d || typeof d !== 'object') return false;
    if (d.type === 'host:mute') {
      applyAll(!!d.muted);
      return true;
    }
    if (d.type === 'mute' && (d.source === 'host' || d.muted !== undefined)) {
      applyAll(!!d.muted);
      return true;
    }
    if (d.type === 'sim:hostState' && d.audioMuted !== undefined) {
      applyAll(!!d.audioMuted);
      return true;
    }
    return false;
  }

  window.addEventListener('message', function (event) {
    onHostMessage(event && event.data);
  });

  window.__MAX_SET_MUTED__ = applyAll;
  window.__MAX_MUTED__ = false;
})();
