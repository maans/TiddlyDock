/** Delivered in the browser document only; never added as a persisted tiddler. */
function dockBrowserScript_() {return '('+dockBrowserRuntime_.toString()+')();';}
function dockBrowserRuntime_() {
  'use strict';
  var context=window.__TIDDLYDOCK_CONTEXT__;
  if (!context || window.__TIDDLYDOCK_STARTED__) return;
  window.__TIDDLYDOCK_STARTED__=true;
  var tries=0;
  function ready() {
    if (window.$tw && $tw.wiki && $tw.saverHandler && $tw.boot &&
        $tw.boot.executedStartupModules && $tw.boot.executedStartupModules.startup) {start();return;}
    if (++tries<2400) setTimeout(ready,25);
    else {
      var error=document.createElement('p');error.textContent='TiddlyDock kunne ikke starte autogemning. Genindlæs siden.';
      error.style.cssText='position:fixed;bottom:0;background:#fff0ed;color:#842014;padding:12px;z-index:2147483640';
      document.body.appendChild(error);
    }
  }
  function start() {
    var baseSha=context.baseSha;
    var toolbar=document.createElement('div');
    toolbar.style.cssText='position:fixed;top:8px;right:8px;z-index:2147483640;display:flex;gap:12px;padding:8px 12px;border:1px solid #d5e0dc;border-radius:12px;background:#fffffff2;box-shadow:0 3px 16px #163c3312;font:12px system-ui';
    var link=document.createElement('a');link.textContent='Filer';link.title='Åbn en anden fil';
    link.href=context.appUrl+(context.appUrl.indexOf('?')<0?'?':'&')+'choose=1';link.target='_top';
    link.style.cssText='color:#184450;text-decoration:none';toolbar.appendChild(link);
    var entry=document.createElement('a');entry.id='dockCompanionLink';entry.textContent='Opretter genvej …';entry.style.cssText=link.style.cssText;
    toolbar.appendChild(entry);document.body.appendChild(toolbar);
    if(window.__TIDDLYDOCK_UPDATE_COMPANION__)window.__TIDDLYDOCK_UPDATE_COMPANION__(window.__TIDDLYDOCK_COMPANION__);
    var wiki = $tw.wiki;
    // Do NOT touch TiddlyWiki's manual Save button (method="save" -> disk).
    // Prevent its *own* autosave from triggering a download after every edit.
    $tw.config.disableAutoSave = true;

    var editSeq = 0, savedSeq = 0, busy = false, due = false,
        blocked = false, retryCount = 0, lastAckAt = 0, idleTimer = null,
        retryTimer = null, lastEditAt = 0, waitMs = Math.max(800,Math.min(5000,context.waitMs || 1000)),
        busyStartedAt = 0, lastDurationMs = 0, clockTimer = null,
        lastFailure = '', statusKind = 'idle';

    // The host's legacy ETA waits for an observable busy -> idle transition.
    // Back-to-back acknowledged saves can remain busy between its polls, so
    // that counter incorrectly adds several requests together. Hide only that
    // known duplicate; the status below uses each request's actual start time.
    var legacyEtaStyle = document.createElement('style');
    legacyEtaStyle.id = 'olav-drive-save-compat';
    legacyEtaStyle.textContent = '#olav-save-eta{display:none!important}';
    (document.head || document.body).appendChild(legacyEtaStyle);

    var indicator = document.createElement('div');
    indicator.id = 'tiddlydock-save-status';
    indicator.setAttribute('role', 'status');
    indicator.setAttribute('aria-live', 'polite');
    indicator.style.cssText =
      'position:fixed;bottom:12px;right:12px;max-width:min(370px,calc(100vw - 24px));' +
      'z-index:2147483640;padding:6px 10px;border-radius:6px;font:12px/1.35 system-ui,sans-serif;' +
      'background:#f4f4f4;color:#333;border:1px solid #ccc;' +
      'pointer-events:none;';
    document.body.appendChild(indicator);
    var loadTimings=window.__TIDDLYDOCK_LOAD_TIMINGS__;
    if(loadTimings) {
      loadTimings.totalMs=Date.now()-loadTimings.startedAt;
      loadTimings.bootMs=Date.now()-loadTimings.bootStartedAt;
      delete loadTimings.startedAt;delete loadTimings.bootStartedAt;
      indicator.setAttribute('data-tiddlydock-load-timings',JSON.stringify(loadTimings));
    }

    function status(kind, message) {
      if (indicator.textContent !== message) indicator.textContent = message;
      if (kind === 'error' || kind === 'conflict') {
        indicator.style.background = '#fff0ed'; indicator.style.color = '#842014';
        indicator.style.borderColor = '#e5a89e';
      } else if (kind === 'saving' || kind === 'pending' || kind === 'unconfirmed') {
        indicator.style.background = '#fff8e8'; indicator.style.color = '#633c00';
        indicator.style.borderColor = '#dec37a';
      } else {
        indicator.style.background = '#edf7ef'; indicator.style.color = '#185c28';
        indicator.style.borderColor = '#9bceaa';
      }
    }

    function renderStatus() {
      if (blocked) {
        statusKind = 'conflict';
        status(statusKind, 'Gemmekonflikt: ' + lastFailure + ' Luk ikke siden.');
      } else if (lastFailure) {
        statusKind = 'error';
        status(statusKind, 'Kunne ikke gemme på Drev: ' + lastFailure +
          (hasContentChanges() ? '. Prøver igen.' : '.'));
      } else if (busy) {
        var elapsed = Math.max(0, Math.floor((Date.now() - busyStartedAt) / 1000));
        statusKind = elapsed >= 90 ? 'unconfirmed' : 'saving';
        status(statusKind, (statusKind === 'unconfirmed' ?
          'Afventer bekræftelse fra Drev · ' : 'Gemmer på Drev · ') + elapsed + ' s');
      } else if (!context.canEdit) {
        statusKind = 'read-only';
        status(statusKind, 'Læseadgang · Gem henter en lokal kopi');
      } else if (hasContentChanges()) {
        statusKind = 'pending';
        status(statusKind, 'Ændringer afventer gemning');
      } else {
        statusKind = lastAckAt ? 'saved' : 'idle';
        status(statusKind, lastAckAt ? 'Gemt på Drev ✓' : 'Ingen ændringer at gemme');
      }
    }

    function startClock() {
      if (clockTimer === null) clockTimer = setInterval(renderStatus, 1000);
    }
    function finishCall() {
      lastDurationMs = Math.max(0, Date.now() - busyStartedAt);
      busy = false;
      busyStartedAt = 0;
      if (clockTimer !== null) clearInterval(clockTimer);
      clockTimer = null;
    }

    // Drafts and navigation state are not changes to the shared wiki.
    // Keep references to immutable TiddlyWiki tiddlers: this avoids copying
    // the large repertoire/plugins, and permits exact field comparisons.
    var knownDraftTitles = Object.create(null);
    function isTransient(title, current, previous) {
      if (title === '$:/StoryList' || title === '$:/HistoryList' ||
          title === '$:/isEncrypted' || title === '$:/UploadName' ||
          title.indexOf('$:/state/') === 0 || title.indexOf('$:/temp/') === 0) return true;
      function isDraft(t) { return !!(t && t.fields && t.fields['draft.of']); }
      if (isDraft(current) || isDraft(previous)) knownDraftTitles[title] = true;
      return !!knownDraftTitles[title];
    }
    function sameValue(a,b) {
      if (a === b) return true;
      if (Array.isArray(a) && Array.isArray(b)) {
        return a.length === b.length && a.every(function (value,i) {return sameValue(value,b[i]);});
      }
      if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
      return false;
    }
    function sameContent(a,b) {
      if (a === b) return true;
      if (!a || !b) return false;
      // modified and modifier are bookkeeping, not a content edit.
      if (typeof a.isEqual === 'function') return a.isEqual(b,['modified','modifier']);
      var af = a.fields || {}, bf = b.fields || {};
      var keys = Object.keys(af).filter(function(k){return k !== 'modified' && k !== 'modifier';});
      var otherKeys = Object.keys(bf).filter(function(k){return k !== 'modified' && k !== 'modifier';});
      return keys.length === otherKeys.length && keys.every(function(k){return Object.prototype.hasOwnProperty.call(bf,k) && sameValue(af[k],bf[k]);});
    }
    function snapshot() {
      var map = Object.create(null);
      wiki.each(function (tiddler,title) {
        if (!isTransient(title,tiddler,null)) map[title] = tiddler;
      });
      return map;
    }
    var persisted = snapshot(), observed = Object.assign(Object.create(null), persisted),
        dirty = Object.create(null);
    function hasContentChanges() {return Object.keys(dirty).length > 0;}
    function rebuildDirty() {
      var current = snapshot(), names = Object.create(null);
      Object.keys(persisted).forEach(function(title){names[title] = true;});
      Object.keys(current).forEach(function(title){names[title] = true;});
      dirty = Object.create(null);
      Object.keys(names).forEach(function(title){
        if (!sameContent(current[title],persisted[title])) dirty[title] = true;
      });
    }
    function hasUnsaved() {return hasContentChanges() || busy || blocked;}
    function clearNativeDirtyWhenClean() {
      if (hasUnsaved()) return;
      // The core saver may otherwise show a false unload-warning merely
      // because an unmodified draft was opened and closed.
      var coreSaver = $tw.saverHandler;
      if (coreSaver && coreSaver.numChanges > 0) {
        coreSaver.numChanges = 0;
        if (typeof coreSaver.updateDirtyStatus === 'function') coreSaver.updateDirtyStatus();
      }
    }
    function cancelIdle() {
      if (idleTimer !== null) clearTimeout(idleTimer);
      idleTimer = null;due = false;
    }
    // The prompt is browser-controlled; on iPad it cannot be guaranteed.
    window.addEventListener('beforeunload', function (e) {
      if (hasUnsaved()) { e.preventDefault(); e.returnValue = ''; }
    });

    function currentHtml() {
      var template = '$:/core/save/all';
      var html = wiki.renderTiddler('text/plain', template);
      if (!html || html.indexOf('tiddlywiki-tiddler-store') < 0) {
        throw new Error('Kunne ikke danne den samlede wiki.');
      }
      return html;
    }

    function toBase64(bytes) {
      var out = [], chunk = 32768;
      for (var i = 0; i < bytes.length; i += chunk) {
        out.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)));
      }
      return btoa(out.join(''));
    }

    async function packHtml(html) {
      if (window.CompressionStream && window.TextEncoder && window.Blob && window.Response) {
        try {
          var utf8 = new TextEncoder().encode(html);
          var stream = new Blob([utf8]).stream().pipeThrough(new CompressionStream('gzip'));
          var compressed = new Uint8Array(await new Response(stream).arrayBuffer());
          return {encoding: 'gzip-base64', data: toBase64(compressed)};
        } catch (e) {
          console.warn('Gzip ikke tilgængelig; bruger ukomprimeret overførsel', e);
        }
      }
      return {encoding: 'plain', data: html};
    }

    function cancelRetry() {
      if (retryTimer !== null) clearTimeout(retryTimer);
      retryTimer = null;
    }

    function retryAfterFailure(message) {
      retryCount += 1;
      lastFailure = message;
      renderStatus();
      cancelRetry();
      retryTimer = setTimeout(function () {
        retryTimer = null;
        if (!blocked && hasUnsaved()) { due = true; flush(); }
      }, Math.min(60000, 10000 * Math.pow(2, Math.min(3, retryCount - 1))));
    }

    function scheduleIdle() {
      if (idleTimer !== null) clearTimeout(idleTimer);
      lastEditAt = Date.now();
      due = false;
      idleTimer = setTimeout(function () {
        idleTimer = null;
        due = true;
        flush();
      }, waitMs);
    }

    function afterCall(result, seq, sentSnapshot, phases) {
      finishCall();
      if (!result || !result.ok) {
        if (result && result.error === 'CONFLICT') {
          blocked = true;
          lastFailure = String(result.message || 'Ændringerne er ikke gemt.');
          renderStatus();
        } else retryAfterFailure('Ingen bekræftelse fra Apps Script');
        return;
      }
      if (!/^[0-9a-f]{64}$/.test(String(result.baseSha || ''))) {
        retryAfterFailure('Ugyldig bekræftelse fra Google Drev');
        return;
      }
      phases.rpcMs=Date.now()-phases.rpcStartedAt;
      delete phases.rpcStartedAt;
      phases.totalMs=phases.idleMs+lastDurationMs;
      phases.server=result.metrics && result.metrics.timings || null;
      indicator.setAttribute('data-tiddlydock-timings',JSON.stringify(phases));
      baseSha = result.baseSha;
      lastAckAt = Date.now(); // Only a verified Drive ACK counts as saved.
      savedSeq = Math.max(savedSeq, seq);
      // The server has acknowledged the exact state that was rendered.
      // A newer change made while uploading remains dirty and will follow.
      persisted = sentSnapshot;
      rebuildDirty();
      retryCount = 0;
      cancelRetry();
      if (!hasUnsaved()) {
        clearNativeDirtyWhenClean();
        renderStatus();
      } else {
        renderStatus();
        if (due) flush(); // Last edit has already been idle for the idle interval.
      }
    }

    async function flush() {
      if (!due || busy || blocked || !hasContentChanges() || !context.canEdit) return;
      due = false;
      busy = true;
      busyStartedAt = Date.now();
      // A failure remains visible through edits and redraws. Only beginning
      // the next real attempt replaces it with an in-progress status.
      lastFailure = '';
      var seq = editSeq;
      var sentSnapshot;
      renderStatus();
      startClock();
      try {
        // Capture the data state synchronously with serialization.
        // If another edit happens during compression/upload it is sent later.
        sentSnapshot = snapshot();
        var phases={idleMs:Math.max(0,busyStartedAt-lastEditAt)},stepAt=Date.now();
        var html = currentHtml();
        phases.serializeMs=Date.now()-stepAt;stepAt=Date.now();
        var payload = await packHtml(html);
        phases.compressMs=Date.now()-stepAt;phases.rpcStartedAt=Date.now();
        payload.baseSha = baseSha;
        window.google.script.run
          .withSuccessHandler(function (result) { afterCall(result, seq, sentSnapshot,phases); })
          .withFailureHandler(function (error) {
            finishCall();
            retryAfterFailure(String(error && error.message || error));
          }).dockSaveSession(Object.assign(payload,{session:context.session}));
      } catch (error) {
        finishCall();
        retryAfterFailure(String(error && error.message || error));
      }
    }

    wiki.addEventListener('change', function (changes) {
      if (blocked) return;
      var realChanges = false;
      $tw.utils.each(changes, function (change, title) {
        if (!change.normal) return;
        var tiddler = wiki.getTiddler(title), before = persisted[title];
        if (isTransient(title,tiddler,before)) return;
        var previousObserved = observed[title];
        if (tiddler) observed[title] = tiddler;
        else delete observed[title];
        // A widget can write the same source fields again while the first
        // edit is awaiting its ACK. That is not another edit or debounce.
        if (sameContent(tiddler, previousObserved)) return;
        var wasDirty = !!dirty[title];
        var isDirty = !sameContent(tiddler,before);
        if (isDirty) dirty[title] = true;
        else delete dirty[title];
        // Every further *content* edit resets the idle clock.
        if (isDirty || wasDirty) realChanges = true;
      });
      // Reverting to the last acknowledged value during an upload still
      // changes the state being uploaded. Queue it after that request's ACK.
      if (realChanges && (hasContentChanges() || busy)) {
        editSeq += 1;
        cancelRetry();
        renderStatus();
        scheduleIdle();
      } else if (!hasContentChanges() && !busy) {
        // Cancelled draft, unchanged Done, or a full manual revert.
        cancelIdle();
        cancelRetry();
        retryCount = 0;
        clearNativeDirtyWhenClean();
        renderStatus();
      }
    });

    renderStatus();
    // An inspectable status is useful for diagnosing browser behavior.
    window.tiddlyDockState = function () {
      return {editSeq: editSeq, savedSeq: savedSeq, busy: busy,
              pending: hasContentChanges(), blocked: blocked, lastEditAt: lastEditAt,
              dirtyCount: Object.keys(dirty).length, lastAckAt: lastAckAt,
              busyStartedAt: busyStartedAt, lastDurationMs: lastDurationMs,
              status: statusKind, lastError: lastFailure, fileId: context.fileId, waitMs:waitMs};
    };
  }
  ready();
}
