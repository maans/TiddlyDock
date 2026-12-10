/**
 * V4 browser-UI. Only embedded in the served copy of MusikWiki – never written
 * into the shared Drive file on a GET and never changes the native saver.
 */
function olavEtaStyles_() {
  return '<style id="olav-ui-eta-css">' +
    '#olav-wiki-boot-overlay{position:fixed;inset:0;z-index:2147483645;' +
    'display:flex;align-items:center;justify-content:center;padding:16px;' +
    'background:#f6faf8;color:#184450;font:16px/1.5 system-ui,-apple-system,sans-serif}' +
    '#olav-wiki-boot-overlay .olav-boot-card{background:white;border:1px solid #d5e0dc;' +
    'border-radius:14px;max-width:460px;width:100%;padding:22px;box-shadow:0 6px 25px #1232}' +
    '#olav-wiki-boot-overlay h2{margin:0 0 8px;font-size:1.35rem}' +
    '#olav-boot-elapsed{font-variant-numeric:tabular-nums}' +
    '#olav-save-eta{position:fixed;z-index:2147483641;right:14px;bottom:65px;' +
    'width:min(355px,calc(100vw - 28px));box-sizing:border-box;padding:11px 13px;' +
    'background:#f7fbfa;color:#174e50;border:1px solid #83aba8;border-radius:9px;' +
    'font:13px/1.5 system-ui,-apple-system,sans-serif;box-shadow:0 2px 10px #0002;' +
    'font-variant-numeric:tabular-nums;pointer-events:none}' +
    '#olav-save-eta[hidden]{display:none}' +
    '#olav-save-eta .olav-eta-track{height:5px;border-radius:10px;background:#d6e7e5;' +
    'overflow:hidden;margin-top:7px}' +
    '#olav-save-eta .olav-eta-track span{height:100%;display:block;background:#23807b;' +
    'width:0;transition:width .25s linear;border-radius:10px}' +
    '@media(prefers-reduced-motion:reduce){#olav-save-eta .olav-eta-track span{transition:none}}' +
    '</style>';
}

function olavEtaMarkup_() {
  return '<div id="olav-wiki-boot-overlay" role="status" aria-live="polite">' +
    '<div class="olav-boot-card"><h2>Starter MusikWiki …</h2>' +
    '<div>Indlæser repertoire, noder og værktøjer.</div>' +
    '<p id="olav-boot-elapsed">Forløbet: 0 sek.</p></div></div>';
}

function olavEtaScript_() {
  return String.raw`(function () {
  'use strict';
  var bootAt = Date.now();
  var busyWas = false, busyAt = 0, pendingWas = false,
      recentSavedUntil = 0, lastSeenAck = 0;
  var targetMs = 60000; // Startskøn: cirka 60 sekunder for selve gemningen.
  var recordKey = 'olav-musikwiki-save-ms-v4.1';
  try {var old = Number(localStorage.getItem(recordKey));if (old > 3000 && old < 120000) targetMs = old;} catch (_) {}
  function bootTick() {
    var splash = document.getElementById('olav-wiki-boot-overlay');
    if (!splash) return;
    var rendered = document.querySelector('.tc-page-container');
    if (rendered && document.readyState === 'complete') {
      splash.remove();
      return;
    }
    var timer = document.getElementById('olav-boot-elapsed');
    if (!timer) return;
    var seconds = Math.floor((Date.now() - bootAt) / 1000);
    timer.textContent = 'Forløbet: ' + seconds + ' sek.' +
      (seconds > 25 ? ' · Fortsat i gang …' : '');
  }
  function panel() {
    var node = document.getElementById('olav-save-eta');
    if (node || !document.body) return node;
    node = document.createElement('div');
    node.id = 'olav-save-eta';
    node.hidden = true;
    node.setAttribute('role','status');
    node.setAttribute('aria-live','polite');
    var label = document.createElement('div'); label.id = 'olav-save-eta-label';
    var track = document.createElement('div'); track.className = 'olav-eta-track';
    var bar = document.createElement('span'); bar.id = 'olav-save-eta-bar';
    track.appendChild(bar);
    node.appendChild(label); node.appendChild(track);
    document.body.appendChild(node);
    return node;
  }
  function format(seconds) {return Math.max(0, Math.ceil(seconds)) + ' sek.';}
  function updateSave() {
    if (typeof window.olavAutosaveState !== 'function') return;
    var s = window.olavAutosaveState(), now = Date.now();
    var node = panel(); if (!node) return;
    var label = document.getElementById('olav-save-eta-label');
    var bar = document.getElementById('olav-save-eta-bar');
    if (busyWas && !s.busy && !s.blocked && s.lastAckAt && s.lastAckAt !== lastSeenAck) {
      lastSeenAck = s.lastAckAt;
      var actual = now - busyAt;
      if (actual > 1000 && actual < 120000) {
        targetMs = Math.round(targetMs * 0.6 + actual * 0.4);
        try {localStorage.setItem(recordKey, String(targetMs));} catch (_) {}
      }
      if (!s.pending) recentSavedUntil = now + 5000;
    }
    if (s.blocked) {
      node.hidden = false;
      label.textContent = 'GEMMEKONFLIKT – ændringer er ikke gemt på Drev.';
      bar.style.width = '100%';
    } else if (s.busy) {
      if (!busyWas) busyAt = now;
      var elapsed = now - busyAt;
      var left = targetMs - elapsed;
      node.hidden = false;
      label.textContent = left > 0 ?
        'Gemmer på Google Drev · ca. ' + format(left / 1000) + ' tilbage' :
        'Gemmer stadig · ' + format(elapsed / 1000) + ' gået (over skønnet)';
      bar.style.width = Math.min(95, Math.max(2, 95 * elapsed / targetMs)) + '%';
    } else if (s.pending) {
      var remain = 8000 - (now - (s.lastEditAt || now));
      node.hidden = false;
      label.textContent = remain > 0 ?
        'Automatisk gemning starter om ' + format(remain / 1000) :
        'Forbereder gemning på Google Drev …';
      bar.style.width = Math.min(95, Math.max(2, 95 * (8000 - Math.max(0,remain)) / 8000)) + '%';
    } else if (now < recentSavedUntil && pendingWas) {
      node.hidden = false;
      label.textContent = 'Gemt på Google Drev ✓';
      bar.style.width = '100%';
    } else {
      node.hidden = true;
    }
    busyWas = !!s.busy;
    pendingWas = !!s.pending;
  }
  // Siden må aldrig hænge på en uendelig spinner ved en JS-fejl.
  setInterval(function () {bootTick();updateSave();}, 250);
  window.addEventListener('load', function () {setTimeout(bootTick, 100);});
})();`;
}
