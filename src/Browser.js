/** Delivered in the browser document only; never added as a persisted tiddler. */
function dockBrowserScript_() {return '('+dockBrowserRuntime_.toString()+')();';}
function dockBrowserRuntime_() {
  'use strict';
  var english={"TiddlyDock kunne ikke starte autogemning. Genindlæs siden.":"TiddlyDock could not start autosave. Reload the page.","Filer":"Files","Åbn en anden fil":"Open another file","Opretter genvej …":"Creating shortcut …","Gemmekonflikt: ":"Save conflict: "," Luk ikke siden.":" Do not close this page.","Kunne ikke gemme på Drev: ":"Could not save to Drive: ",". Prøver igen.":". Retrying.","Afventer bekræftelse fra Drev · ":"Awaiting confirmation from Drive · ","Gemmer på Drev · ":"Saving to Drive · ","Læseadgang · Gem henter en lokal kopi":"Read-only · Save downloads a local copy","Ændringer afventer gemning":"Changes waiting to save","Gemt på Drev ✓":"Saved to Drive ✓","Ingen ændringer at gemme":"No changes to save","Kunne ikke danne den samlede wiki.":"Could not generate the complete wiki.","Gzip ikke tilgængelig; bruger ukomprimeret overførsel":"Gzip unavailable; using uncompressed transfer","Ændringerne er ikke gemt.":"The changes have not been saved.","Ingen bekræftelse fra Apps Script":"No confirmation from Apps Script","Ugyldig bekræftelse fra Google Drev":"Invalid confirmation from Google Drive","Ugyldig oprettelse.":"Invalid creation request.","Drev har ikke bekræftet den oprettede wiki. Intet eksisterende indhold er overskrevet.":"Drive has not confirmed the created wiki. No existing content has been overwritten.","Drev har ikke bekræftet wikiens indhold. Genoptag oprettelsen.":"Drive has not confirmed the wiki content. Resume creation.","Drev kunne ikke bekræfte oprettelsen. Prøv igen (HTTP ":"Drive could not confirm creation. Try again (HTTP ","Wikien er for stor til oprettelse (maks. 40 MB).":"The wiki exceeds the creation limit (40 MB).","Drev er optaget. Prøv igen.":"Drive is busy. Try again.","Denne oprettelse har andre valg. Genoptag den oprindelige oprettelse.":"This creation has different choices. Resume the original creation.","Drev kunne ikke kontrollere oprettelsen (HTTP ":"Drive could not check creation (HTTP ","Du kan ikke oprette filer i den valgte mappe. Vælg en mappe med skriveadgang.":"You cannot create files in this folder. Choose a folder with write access.","Drev kunne ikke reservere en ny fil.":"Drive could not reserve a new file.","Drev har ikke bekræftet oprettelsen. Genoptag for at kontrollere samme fil (HTTP ":"Drive has not confirmed creation. Resume to check the same file (HTTP ","Vælg en Edition på Forge.":"Choose an Edition on Forge.","Ugyldigt Drive-fil-ID.":"Invalid Drive file ID.","Google Drev returnerede ugyldige filoplysninger.":"Google Drive returned invalid file metadata.","Google Drev bekræftede ikke den valgte HTML-fil.":"Google Drive did not confirm the selected HTML file.","Google Drev returnerede en tom HTML-fil.":"Google Drive returned an empty HTML file.","Ugyldigt wiki-dataformat.":"Invalid wiki data format.","Dette ligner ikke en komplet TiddlyWiki. Intet er skrevet.":"This does not look like a complete TiddlyWiki. Nothing has been written.","Ugyldig eller manglende åbningsversion. Genindlæs siden.":"Invalid or missing opening version. Reload the page.","Wikien er for stor til gemning (maks. 40 MB).":"The wiki exceeds the save limit (40 MB).","Google Drev er optaget. Prøv igen senere.":"Google Drive is busy. Try again later.","Du har ikke skriveadgang til den valgte fil. Hent din egen kopi med Gem-knappen.":"You do not have write access to this file. Download your own copy with Save.","Der ligger en nyere wiki på Drev. Intet er overskrevet. Hent din egen kopi med Gem-knappen.":"There is a newer wiki on Drive. Nothing has been overwritten. Download your own copy with Save.","Google Drev har ikke bekræftet det gemte indhold. Behold siden åben og hent en lokal kopi.":"Google Drive has not confirmed the saved content. Keep this page open and download a local copy.","Log ind med den Google-konto, der skal åbne wikien.":"Sign in with the Google account that should open the wiki.","Forbindelsen er optaget. Prøv igen.":"The connection is busy. Try again.","Ugyldig wiki-session. Genindlæs siden.":"Invalid wiki session. Reload the page.","Wiki-sessionen kunne ikke bekræftes. Genindlæs siden.":"The wiki session could not be verified. Reload the page.","Wiki-sessionen er udløbet eller tilhører en anden konto. Hent en lokal kopi, og genindlæs siden.":"The wiki session has expired or belongs to another account. Download a local copy and reload the page.","Mangler wiki-session.":"Missing wiki session.","Google-filvælgeren mangler opsætning. Du kan åbne en fil via dens link, hvis TiddlyDock allerede har adgang.":"Google Picker is not configured. You can open a file by its link if TiddlyDock already has access.","Wikien mangler et afsluttet head-element.":"The wiki is missing a closing head element.","HTML-filen er ikke gyldig UTF-8. Hent og konvertér en kopi før redigering.":"The HTML file is not valid UTF-8. Download and convert a copy before editing.","HTML-filen er større end TiddlyDocks nuværende grænse på 40 MB.":"The HTML file exceeds TiddlyDock's current 40 MB limit.","Drev har ikke bekræftet Åbn-dokumentet.":"Drive has not confirmed the Open document.","Drev kunne ikke kontrollere Åbn-dokumentet. Prøv igen.":"Drive could not check the Open document. Try again.","Drev kunne ikke afslutte kontrollen af Åbn-dokumentet.":"Drive could not finish checking the Open document.","Drev er optaget. Prøv genvejen igen.":"Drive is busy. Try the shortcut again.","Drev kunne ikke kontrollere Åbn-dokumentet.":"Drive could not check the Open document.","Åbn-dokumentet afventer bekræftelse fra Drev. Prøv genvejen igen.":"The Open document is awaiting confirmation from Drive. Try the shortcut again.","Drev kunne ikke oprette Åbn-dokumentet. Prøv genvejen igen.":"Drive could not create the Open document. Try the shortcut again."};
  english['Wikien blev ikke indlæst fuldstændigt. Automatisk gemning er slået fra. Genindlæs siden.']='The wiki did not load completely. Autosave is disabled. Reload the page.';
  english['Genindlæs wikien, så det nye plugin virker. TiddlyDock gemmer selv.']='Reload the wiki to use the new plugin. TiddlyDock saves by itself.';
  english['Alt er gemt. Tryk her for at genindlæse wikien']='Everything is saved. Tap here to reload the wiki';
  english['Der er rettelser, som ikke er gemt i wikien endnu. De forsvinder. Vil du genindlæse alligevel?']='Some edits are not saved in the wiki yet. They will be lost. Reload anyway?';
  english["{navn} har gemt en nyere udgave af wikien."]="{navn} saved a newer version of this wiki.";
  english["Der er gemt en nyere udgave af wikien på Drev."]="A newer version of this wiki has been saved on Drive.";
  english["Genindlæs siden, før du redigerer."]="Reload the page before you edit.";
  english["Genindlæs siden for at se den."]="Reload the page to see it.";
  english["Dine rettelser her kan ikke gemmes oven i den. Hent din egen kopi med Gem-knappen, før du genindlæser."]="Your changes here cannot be saved on top of it. Download your own copy with the Save button before you reload.";
  english["{navn} redigerer »{titel}« lige nu."]="{navn} is editing “{titel}” right now.";
  english["{navn} redigerer wikien lige nu."]="{navn} is editing this wiki right now.";
  english["Overvej kun at læse, til den anden er færdig. Ellers risikerer I, at den enes rettelser ikke kan gemmes."]="Consider only reading until they have finished. Otherwise one of you may be unable to save.";
  english["Du selv i en anden fane eller på en anden enhed"]="You, in another tab or on another device";
  english["Gør det færdigt der først. Ellers kan nogle af dine rettelser måske ikke gemmes."]="Finish there first. Otherwise some of your changes may not be saved.";
  english["En anden bruger"]="Another user";
  english["Genindlæs"]="Reload";
  english["Luk"]="Close";
  english["Jeg læser bare"]="I am only reading";
  english["Åben hos andre lige nu"]="Open for others right now";
  english["redigerer »{titel}«"]="editing “{titel}”";
  english["redigerer"]="editing";
  english["Andre personer: {antal}"]="Other people: {antal}";
  english["Dine andre faner: {antal}"]="Your other tabs: {antal}";
  english["Åben flere steder lige nu"]="Open in several places right now";
  english["1 uden navn"]="1 without a name";
  english["{antal} uden navn"]="{antal} without a name";
  english["1 læser"]="1 reader";
  english["{antal} læsere"]="{antal} readers";
  english["Dig selv · redigerer et andet sted"]="You · editing somewhere else";
  english["Dig selv · 1 anden fane eller enhed"]="You · 1 other tab or device";
  english["Dig selv · {antal} andre faner eller enheder"]="You · {antal} other tabs or devices";
  english["Vis mit navn og min mail for andre, der kan redigere wikien"]="Show my name and email to others who can edit this wiki";
  english['Overblik']='Overview';
  english['Dine wikier i TiddlyDock']='Your wikis in TiddlyDock';
  english['Kopiér link']='Copy link';
  english['Til wikien, fx i en mail']='To this wiki, e.g. for an email';
  english['Linket er kopieret ✓']='Link copied ✓';
  english['Modtageren skal have adgang til filen på Drev']='The recipient needs access to the file in Drive';
  english['Markér og kopiér linket her']='Select and copy the link here';
  english['Skjul TiddlyDock-værktøjer']='Hide TiddlyDock tools';
  english['Vis TiddlyDock-værktøjer']='Show TiddlyDock tools';
  function t(text){
    var language=window.__TIDDLYDOCK_LANGUAGE__||'en';
    if(window.$tw&&$tw.wiki&&$tw.wiki.getTiddlerText)language=/^\$:\/languages\/da(?:-|$)/i.test($tw.wiki.getTiddlerText('$:/language')||'')?'da':'en';
    if(language==='da')return text;
    if(english[text])return english[text];
    var key=Object.keys(english).find(function(key){return text.indexOf(key)===0;});
    return key?english[key]+text.slice(key.length):text;
  }
  var context=window.__TIDDLYDOCK_CONTEXT__;
  if (!context || window.__TIDDLYDOCK_STARTED__) return;
  window.__TIDDLYDOCK_STARTED__=true;
  // Install before TiddlyWiki startup. The authenticated session remains in
  // this closure; only scoped media reads are exposed, not the OAuth token.
  if(context.account && context.fileId && context.session){
    var mediaPickerReady;
    function loadMediaPicker(){
      if(!mediaPickerReady)mediaPickerReady=new Promise(function(resolve,reject){
        if(window.google.picker){resolve();return;}
        function loaded(){window.gapi.load('picker',{callback:resolve,onerror:reject,timeout:10000,ontimeout:reject});}
        if(window.gapi){loaded();return;}
        var script=document.createElement('script');script.src='https://apis.google.com/js/api.js';
        script.onload=loaded;script.onerror=reject;document.head.appendChild(script);
      }).catch(function(error){mediaPickerReady=null;throw error;});
      return mediaPickerReady;
    }
    window.tiddlyDockMedia=Object.freeze({
      scope:JSON.stringify(['tiddlydock-v1',context.account,context.fileId]),
      authorize:function(ref){
        if(!ref||!/^([A-Za-z0-9_-]{10,200})$/.test(ref.id||'')||
            !(ref.mime==='application/pdf'||/^audio\/[a-z0-9.+-]+$/i.test(ref.mime||'')))return Promise.reject(Error('Invalid media reference'));
        return Promise.all([loadMediaPicker(),new Promise(function(resolve,reject){
          window.google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).dockPickerConfig();
        })]).then(function(results){
          return new Promise(function(resolve,reject){
            var config=results[1],api=window.google.picker,view=new api.DocsView(api.ViewId.DOCS);
            // drive.file does not grant thumbnail access. Make the file list usable
            // in the nested Apps Script iframe and constrain it to the registered PDF.
            view.setMimeTypes(ref.mime).setMode(api.DocsViewMode.LIST).setFileIds(ref.id);
            var width=Math.max(300,Math.min(900,(window.innerWidth||900)-32));
            var height=Math.max(360,Math.min(650,(window.innerHeight||650)-32));
            new api.PickerBuilder().setSize(width,height).setTitle('Vælg den registrerede fil').addView(view).setAppId(config.projectNumber).setDeveloperKey(config.apiKey)
              .setOAuthToken(config.oauthToken).setOrigin((window.google.script.host&&window.google.script.host.origin)||window.location.origin)
              .setCallback(function(result){
                if(result.action===api.Action.CANCEL){reject(Error('Media selection cancelled'));return;}
                if(result.action!==api.Action.PICKED)return;
                var files=result[api.Response.DOCUMENTS]||[];
                if(files.some(function(file){return file[api.Document.ID]===ref.id;}))resolve();
                else reject(Error('Selected file does not match registered media'));
              }).build().setVisible(true);
          });
        });
      },
      read:function(ref){
        return new Promise(function(resolve,reject){
          if(!ref || !/^[A-Za-z0-9_-]{10,200}$/.test(ref.id||'') ||
             !/^[a-f0-9]{64}$/.test(ref.revision||'') ||
             !Number.isSafeInteger(ref.size)||ref.size<=0||ref.size>20000000||
             !(ref.mime==='application/pdf'||/^audio\/[a-z0-9.+-]+$/i.test(ref.mime||''))){
            reject(Error('Invalid media reference'));return;
          }
          window.google.script.run.withSuccessHandler(function(result){
            try{
              if(!result||result.revision!==ref.revision||result.mimeType!==ref.mime||result.size!==ref.size)throw Error('Media response mismatch');
              var raw=atob(result.base64);
              if(raw.length!==ref.size)throw Error('Media response size mismatch');
              var bytes=new Uint8Array(raw.length);
              for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
              resolve(new Blob([bytes],{type:ref.mime}));
            }catch(error){reject(error);}
          }).withFailureHandler(reject).dockReadMedia({session:context.session,fileId:ref.id,revision:ref.revision,mime:ref.mime,size:ref.size});
        });
      }
    });
  }

  var tries=0;
  function ready() {
    if (window.$tw && $tw.wiki && $tw.saverHandler && $tw.boot &&
        $tw.boot.executedStartupModules && $tw.boot.executedStartupModules.startup) {start();return;}
    if (++tries<2400) setTimeout(ready,25);
    else {
      var error=document.createElement('p');error.textContent=t("TiddlyDock kunne ikke starte autogemning. Genindlæs siden.");
      error.style.cssText='position:fixed;bottom:0;background:#fff0ed;color:#842014;padding:12px;z-index:2147483640';
      document.body.appendChild(error);
    }
  }
  function start() {
    var wiki=$tw.wiki;
    var missing=Array.isArray(context.sourceTiddlerTitles)?context.sourceTiddlerTitles.filter(function(title){return !wiki.tiddlerExists(title);}):[];
    if(missing.length) {
      // Do not install a save listener or serialize a partially loaded wiki.
      // The native Save button remains a local download, as before.
      $tw.config.disableAutoSave=true;
      var incomplete=document.createElement('div');incomplete.id='tiddlydock-save-status';
      incomplete.setAttribute('role','alert');
      incomplete.textContent=t('Wikien blev ikke indlæst fuldstændigt. Automatisk gemning er slået fra. Genindlæs siden.');
      incomplete.style.cssText='position:fixed;bottom:12px;right:12px;max-width:min(370px,calc(100vw - 24px));z-index:2147483640;padding:12px;border:1px solid #e5a89e;border-radius:6px;background:#fff0ed;color:#842014;font:14px/1.4 system-ui';
      document.body.appendChild(incomplete);
      window.tiddlyDockState=function(){return {status:'incomplete',blocked:true,pending:false,busy:false,fileId:context.fileId,missingTiddlerCount:missing.length};};
      return;
    }
    var audioCache=new Map();
    function fetchAudio(fileId){
      return new Promise(function(resolve,reject){
        window.google.script.run.withSuccessHandler(function(result){
          try{
            var raw=atob(result.base64),bytes=new Uint8Array(raw.length);
            for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
            resolve(new Blob([bytes],{type:result.mimeType}));
          }catch(error){reject(error);}
        }).withFailureHandler(reject).dockReadAudio({session:context.session,fileId:fileId});
      });
    }
    window.tiddlyDockCachedAudio=function(fileId){
      var entry=audioCache.get(fileId);
      return entry&&entry.blob;
    };
    window.tiddlyDockReadAudio=function(fileId){
      var entry=audioCache.get(fileId);
      if(entry)return entry.request;
      entry={};
      audioCache.set(fileId,entry);
      entry.request=fetchAudio(fileId).then(function(blob){
        entry.blob=blob;
        return blob;
      }).catch(function(error){
        audioCache.delete(fileId);
        throw error;
      });
      return entry.request;
    };
    var baseSha=context.baseSha;
    var toolbar=document.createElement('div');
    toolbar.id='tiddlydock-toolbar';
    var toolbarContent=document.createElement('div');
    toolbarContent.id='tiddlydock-toolbar-content';
    var toolbarToggle=document.createElement('button');
    toolbarToggle.type='button';
    toolbarToggle.setAttribute('aria-controls',toolbarContent.id);
    toolbarToggle.style.cssText='width:44px;height:44px;min-width:44px;min-height:44px;display:grid;place-items:center;border:1px solid #d5e0dc;border-radius:12px;padding:0;background:#fff;box-shadow:0 2px 6px #163c331f;cursor:pointer;';
    var dockIcon=document.createElement('img');
    dockIcon.src='https://raw.githubusercontent.com/maans/TiddlyDock/main/assets/tiddlydock-64.png';dockIcon.alt='';
    dockIcon.style.cssText='width:24px;height:24px;display:block;pointer-events:none;';
    toolbarToggle.appendChild(dockIcon);
    function setToolbarExpanded(expanded){
      if(expanded&&copyReady)copyReady();
      toolbarContent.hidden=!expanded;
      toolbarContent.style.display=expanded?'flex':'none';
      toolbarToggle.setAttribute('aria-expanded',String(expanded));
      toolbarToggle.title=t(expanded?'Skjul TiddlyDock-værktøjer':'Vis TiddlyDock-værktøjer');
      toolbarToggle.setAttribute('aria-label',toolbarToggle.title);
    }
    toolbarContent.style.cssText='position:absolute;top:calc(100% + 6px);left:0;box-sizing:border-box;width:max-content;min-width:min(250px,calc(100vw - 24px));max-width:min(360px,calc(100vw - 24px));max-height:calc(100vh - 65px);overflow:auto;flex-direction:column;align-items:stretch;gap:4px;padding:7px;border:1px solid #d5e0dc;border-radius:12px;background:#fff;box-shadow:0 6px 20px #163c3326;';
    toolbarToggle.onclick=function(){setToolbarExpanded(toolbarContent.hidden);};
    toolbar.appendChild(toolbarToggle);toolbar.appendChild(toolbarContent);
    toolbar.onkeydown=function(event){if(event.key==='Escape'&&!toolbarContent.hidden){setToolbarExpanded(false);toolbarToggle.focus();}};
    setToolbarExpanded(false);

    toolbar.style.cssText='position:fixed;top:max(6px,env(safe-area-inset-top));left:max(6px,env(safe-area-inset-left));z-index:2147483640;font:13px system-ui;color:#183d39;';
    // Every row has the look of the media entries. Only the copy button is
    // filled, so it is found at once however long the menu grows.
    var menuStyle=document.createElement('style');
    menuStyle.textContent='#tiddlydock-toolbar-content>a{display:flex;align-items:center;box-sizing:border-box;min-height:36px;margin:0 -2px;padding:6px 7px;border-radius:8px;color:#184450;text-decoration:none}'+
      '#tiddlydock-toolbar-content>a:hover{background:#eef5f2}'+
      '#tiddlydock-toolbar .dock-copy{display:flex;align-items:center;gap:10px;box-sizing:border-box;flex:none;width:100%;min-height:48px;margin:0 0 4px;padding:7px 11px;border:0;border-radius:8px;background:#184450;color:#fff;font:13px/1.35 system-ui;text-align:left;cursor:pointer}'+
      '#tiddlydock-toolbar .dock-copy:hover{background:#0f5b52}'+
      '#tiddlydock-toolbar .dock-copy:focus-visible{outline:3px solid #7fc4b4;outline-offset:1px}'+
      '#tiddlydock-toolbar .dock-copy svg{flex:none;width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}'+
      '#tiddlydock-toolbar .dock-copy b{display:block;font-weight:600}'+
      '#tiddlydock-toolbar .dock-copy small{display:block;font-size:11px;color:#d3e6e1}'+
      '#tiddlydock-toolbar .dock-link{box-sizing:border-box;width:100%;margin:0 0 4px;padding:7px 8px;border:1px solid #9bb8b0;border-radius:8px;background:#fff;color:#183d39;font:12px system-ui}';
    (document.head||document.body).appendChild(menuStyle);
    // The address for others: without the account that opened the wiki here.
    var shareUrl=context.appUrl.split(/[?#]/)[0]+'?fileId='+encodeURIComponent(context.fileId);
    // Mail programs may drop a bracket or apostrophe at the end of a link.
    function linkPart(text){return encodeURIComponent(text).replace(/[!'()*]/g,function(c){return '%'+c.charCodeAt(0).toString(16).toUpperCase();});}
    var copyButton=document.createElement('button'),copyTimer=null,linkField=null;
    copyButton.type='button';copyButton.id='tiddlydock-copy-link';copyButton.className='dock-copy';
    copyButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';
    var copyText=document.createElement('span'),copyTitle=document.createElement('b'),copyDetail=document.createElement('small');
    copyText.setAttribute('role','status');
    copyText.appendChild(copyTitle);copyText.appendChild(copyDetail);copyButton.appendChild(copyText);
    function copyLabel(title,detail){copyTitle.textContent=t(title);copyDetail.textContent=t(detail);}
    function copyReady(){copyLabel('Kopiér link','Til wikien, fx i en mail');}
    function copied(){
      if(linkField){linkField.parentNode.removeChild(linkField);linkField=null;}
      copyLabel('Linket er kopieret ✓','Modtageren skal have adgang til filen på Drev');
      clearTimeout(copyTimer);copyTimer=setTimeout(copyReady,6000);
    }
    // When the browser refuses both ways, the link itself is shown.
    function showLink(){
      clearTimeout(copyTimer);copyLabel('Kopiér link','Markér og kopiér linket her');
      if(!linkField){
        linkField=document.createElement('input');linkField.className='dock-link';linkField.readOnly=true;linkField.value=shareUrl;
        linkField.setAttribute('aria-label',t('Kopiér link'));
        copyButton.parentNode.insertBefore(linkField,copyButton.nextSibling);
      }
      linkField.focus();linkField.select();
    }
    function copyBySelection(){
      var field=document.createElement('textarea'),done=false;
      field.value=shareUrl;field.readOnly=true;field.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px;';
      document.body.appendChild(field);field.select();field.setSelectionRange(0,shareUrl.length);
      try{done=document.execCommand('copy');}catch(error){}
      document.body.removeChild(field);copyButton.focus();
      return done;
    }
    // Google's frame may refuse the clipboard; the older way needs the tap itself, so it goes first.
    copyButton.onclick=function(){
      if(copyBySelection()){copied();return;}
      if(window.navigator&&navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(shareUrl).then(copied,showLink);
      else showLink();
    };
    copyReady();toolbarContent.appendChild(copyButton);
    var link=document.createElement('a');link.id='tiddlydock-overview';
    // Not called "Files": that is what the entries below add to the wiki.
    function labelOverview(){
      link.textContent='';link.title=t("Åbn en anden fil");
      var words=part(link,'span','','');
      part(words,'span',t('Overblik'),'display:block');part(words,'span',t('Dine wikier i TiddlyDock'),'display:block;font-size:11px;color:#55706a');
    }
    labelOverview();
    link.href=context.appUrl+(context.appUrl.indexOf('?')<0?'?':'&')+'choose=1';link.target='_top';
    toolbarContent.appendChild(link);
    var entry=document.createElement('a');entry.id='dockCompanionLink';entry.textContent=t("Opretter genvej …");
    toolbarContent.appendChild(entry);
    // The launcher and menu overlay the wiki without changing its layout.
    document.body.insertBefore(toolbar,document.body.firstChild);
    var audioFolder=wiki.getTiddlerText('$:/config/TiddlyDock/AudioFolder','').trim();
    if(/^[A-Za-z0-9_-]{10,200}$/.test(audioFolder)){
      var audioButton=document.createElement('button');
      audioButton.type='button';
      audioButton.textContent='Vælg lydfiler på Drev';
      var audioStatus=document.createElement('span');
      audioStatus.setAttribute('role','status');
      toolbarContent.appendChild(audioButton);toolbarContent.appendChild(audioStatus);
      var pickerReady;
      var selectionKey=context.account&&'tiddlydock:audio-selection:'+JSON.stringify([context.account,context.fileId,audioFolder]);
      function audioSelection(files){
        var selected=new Map();
        files.forEach(function(file){
          if(file&&typeof file.id==='string'&&/^[A-Za-z0-9_-]{10,200}$/.test(file.id)){
            selected.set(file.id,{id:file.id,name:typeof file.name==='string'?file.name:''});
          }
        });
        return Array.from(selected.values());
      }
      function rememberedSelection(){
        if(!selectionKey)return [];
        try{
          var selection=JSON.parse(window.localStorage.getItem(selectionKey)||'[]');
          return Array.isArray(selection)?audioSelection(selection):[];
        }catch(error){return [];}
      }
      function rememberSelection(selection){
        if(!selectionKey)return;
        try{window.localStorage.setItem(selectionKey,JSON.stringify(selection));}catch(error){}
      }
      function preloadAudio(selection){
        var next=0,loaded=0,failed=[];
        function status(){
          audioStatus.textContent=loaded+' af '+selection.length+' lydfiler klar'+
            (failed.length?' · kunne ikke hentes: '+failed.join(', '):'')+
            (loaded+failed.length<selection.length?' · henter …':'.');
        }
        async function worker(){
          while(next<selection.length){
            var index=next++,file=selection[index];
            try{await window.tiddlyDockReadAudio(file.id);loaded++;}
            catch(error){failed.push(file.name||'Lydfil '+(index+1));}
            status();
          }
        }
        status();
        return Promise.all(Array.from({length:Math.min(3,selection.length)},worker));
      }
      function loadAudioPicker(){
        if(pickerReady)return pickerReady;
        pickerReady=new Promise(function(resolve,reject){
          var script=document.createElement('script');
          script.src='https://apis.google.com/js/api.js';
          script.onload=function(){window.gapi.load('picker',{callback:resolve,onerror:reject,timeout:10000,ontimeout:reject});};
          script.onerror=reject;document.head.appendChild(script);
        }).catch(function(error){pickerReady=null;throw error;});
        return pickerReady;
      }
      audioButton.onclick=function(){
        audioButton.disabled=true;audioStatus.textContent='Åbner filvælger …';
        Promise.all([loadAudioPicker(),new Promise(function(resolve,reject){
          window.google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).dockPickerConfig();
        })]).then(function(results){
          var config=results[1],api=window.google.picker;
          var view=new api.DocsView(api.ViewId.DOCS);
          view.setParent(audioFolder);
          view.setIncludeFolders(true);
          view.setMimeTypes('audio/mpeg,audio/mp3,audio/mp4,audio/wav,audio/x-wav,audio/aac,audio/ogg,audio/flac,audio/aiff,audio/x-aiff');
          new api.PickerBuilder().addView(view).enableFeature(api.Feature.MULTISELECT_ENABLED)
            .setAppId(config.projectNumber).setDeveloperKey(config.apiKey).setOAuthToken(config.oauthToken)
            .setOrigin((window.google.script.host&&window.google.script.host.origin)||window.location.origin)
            .setCallback(function(result){
              if(result.action===api.Action.PICKED){
                var files=result[api.Response.DOCUMENTS]||[];
                var picked=files.map(function(file){return {id:file[api.Document.ID],name:file.name};});
                var selection=audioSelection(remembered.concat(picked));
                remembered=selection;
                rememberSelection(selection);
                preloadAudio(selection).finally(function(){audioButton.disabled=false;});
                return;
              }else if(result.action===api.Action.CANCEL)audioStatus.textContent='';
              else return;
              audioButton.disabled=false;
            }).build().setVisible(true);
        }).catch(function(error){
          audioStatus.textContent='Filvælgeren kunne ikke åbnes. '+(error&&error.message||'');
          audioButton.disabled=false;
        });
      };
      var remembered=rememberedSelection();
      if(remembered.length){
        audioButton.disabled=true;
        preloadAudio(remembered).finally(function(){audioButton.disabled=false;});
      }
    }

    if(window.__TIDDLYDOCK_UPDATE_COMPANION__)window.__TIDDLYDOCK_UPDATE_COMPANION__(window.__TIDDLYDOCK_COMPANION__);
    // Keep the native download; supply a name instead of Google's iframe URL.
    ($tw.saverHandler.savers || []).forEach(function (saver) {
      if (!saver.info || saver.info.name !== 'download') return;
      var nativeDownload = saver.save;
      saver.save = function (text, method, callback, options) {
        var variables = options && options.variables || {};
        if (method === 'save' && !variables.filename) {
          var title = String(wiki.getTiddlerText('$:/SiteTitle', '') || '').trim();
          var name = (title || String(context.name || '')).replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_')
            .replace(/\.html?$/i, '').replace(/[. ]+$/g, '').trim() || 'wiki';
          options = Object.assign({}, options, {variables: Object.assign({}, variables, {filename: name + '.html'})});
        }
        return nativeDownload.call(this, text, method, callback, options);
      };
    });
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
      placePresence();
      if (blocked) {
        statusKind = 'conflict';
        status(statusKind, t("Gemmekonflikt: ") + lastFailure + t(" Luk ikke siden."));
      } else if (lastFailure) {
        statusKind = 'error';
        status(statusKind, t("Kunne ikke gemme på Drev: ") + lastFailure +
          (hasContentChanges() ? t(". Prøver igen.") : '.'));
      } else if (busy) {
        var elapsed = Math.max(0, Math.floor((Date.now() - busyStartedAt) / 1000));
        statusKind = elapsed >= 90 ? 'unconfirmed' : 'saving';
        status(statusKind, (statusKind === 'unconfirmed' ?
          t("Afventer bekræftelse fra Drev · ") : t("Gemmer på Drev · ")) + elapsed + ' s');
      } else if (!context.canEdit) {
        statusKind = 'read-only';
        status(statusKind, t("Læseadgang · Gem henter en lokal kopi"));
      } else if (hasContentChanges()) {
        statusKind = 'pending';
        status(statusKind, t("Ændringer afventer gemning"));
      } else {
        statusKind = lastAckAt ? 'saved' : 'idle';
        status(statusKind, lastAckAt ? t("Gemt på Drev ✓") : t("Ingen ændringer at gemme"));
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
    function rememberDraft(title) {
      knownDraftTitles[title] = true;
      try { knownDraftTitles[encodeURIComponent(title)] = true; } catch (_) {}
    }
    // A plugin may keep a system tiddler beside a draft, named by the draft's own
    // title ("$:/…/recording-sync/Draft%20of%20'X'"). It comes and goes with the
    // draft, so opening and cancelling an edit must not save the wiki.
    function belongsToDraft(title) {
      if (title.indexOf('$:/') !== 0) return false;
      for (var at = title.indexOf('/',3); at >= 0; at = title.indexOf('/',at + 1)) {
        if (knownDraftTitles[title.slice(at + 1)]) return true;
      }
      return false;
    }
    function isTransient(title, current, previous) {
      if (title === '$:/StoryList' || title === '$:/HistoryList' ||
          title === '$:/isEncrypted' || title === '$:/UploadName' ||
          title.indexOf('$:/state/') === 0 || title.indexOf('$:/temp/') === 0) return true;
      // Exactly as in the AniMus pack beside the wiki, so it is not saved in the wiki.
      if (current && $tw.animusPacks && $tw.animusPacks.held(title)) return true;
      function isDraft(t) { return !!(t && t.fields && t.fields['draft.of']); }
      if (isDraft(current) || isDraft(previous)) rememberDraft(title);
      return !!knownDraftTitles[title] || belongsToDraft(title);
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
      // Drafts first: what belongs to them may come earlier in the wiki.
      wiki.each(function (tiddler,title) {
        if (tiddler && tiddler.fields && tiddler.fields['draft.of']) rememberDraft(title);
      });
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
        throw new Error(t("Kunne ikke danne den samlede wiki."));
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
          console.warn(t("Gzip ikke tilgængelig; bruger ukomprimeret overførsel"), e);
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
          lastFailure = t(String(result.message || "Ændringerne er ikke gemt."));
          renderStatus();
          askPresence(true); // Who saved the newer version?
        } else retryAfterFailure(t("Ingen bekræftelse fra Apps Script"));
        return;
      }
      if (!/^[0-9a-f]{64}$/.test(String(result.baseSha || ''))) {
        retryAfterFailure(t("Ugyldig bekræftelse fra Google Drev"));
        return;
      }
      phases.rpcMs=Date.now()-phases.rpcStartedAt;
      delete phases.rpcStartedAt;
      phases.totalMs=phases.idleMs+lastDurationMs;
      phases.server=result.metrics && result.metrics.timings || null;
      indicator.setAttribute('data-tiddlydock-timings',JSON.stringify(phases));
      baseSha = result.baseSha;
      newer = null;drawPresence();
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
        payload.baseSha = baseSha;payload.hidden = presenceHidden;
        window.google.script.run
          .withSuccessHandler(function (result) { afterCall(result, seq, sentSnapshot,phases); })
          .withFailureHandler(function (error) {
            finishCall();
            retryAfterFailure(t(String(error && error.message || error)));
          }).dockSaveSession(Object.assign(payload,{session:context.session}));
      } catch (error) {
        finishCall();
        retryAfterFailure(t(String(error && error.message || error)));
      }
    }

    wiki.addEventListener('change', function (changes) {
      if(changes['$:/language']){
        labelOverview();
        if(window.__TIDDLYDOCK_UPDATE_COMPANION__)window.__TIDDLYDOCK_UPDATE_COMPANION__(window.__TIDDLYDOCK_COMPANION__);
        dressReloadBar();
        renderStatus();
        drawPresence();
      }
      noteDrafts(changes);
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
        wroteAt = Date.now();noteEditing();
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

    // Others with the same wiki open, and newer versions on Drive. Only notices:
    // whether a save is allowed is still decided by the version check when saving.
    var others=[],newer=null,presenceHidden=context.presenceHidden===true,wroteAt=0,touchedDrafts=Object.create(null),
        wasEditing=false,asking=false,askAgain=false,askChecked=false,askedAt=0,checkedAt=0,askFailures=0,closedNotice='',presenceTab='',
        presenceBox=null,presenceList=null,presenceNames=null,presenceCount=null;
    function noteDrafts(changes) {
      Object.keys(changes).forEach(function(title){
        var fields=(wiki.getTiddler(title)||{}).fields;
        if(fields&&fields['draft.of']){touchedDrafts[title]=true;rememberDraft(title);}
      });
      noteEditing();
    }
    // A draft opened in this page, or a change within five minutes. Old drafts
    // that happen to be stored in the wiki do not count.
    function editingNow() {
      var title=null;
      Object.keys(touchedDrafts).forEach(function(name){
        var fields=(wiki.getTiddler(name)||{}).fields;
        if(fields&&fields['draft.of'])title=String(fields['draft.of']);else delete touchedDrafts[name];
      });
      return title!==null?{title:title}:Date.now()-wroteAt<300000?{title:''}:null;
    }
    function noteEditing() {
      var now=!!editingNow();
      if(now&&!wasEditing){closedNotice='';drawPresence();askPresence(true);}
      wasEditing=now;
    }
    function askPresence(check) {
      if(!presenceTab)return;
      if(asking){askAgain=true;askChecked=askChecked||!!check;return;}
      var editing=context.canEdit&&editingNow(),asked=baseSha;
      asking=true;askedAt=Date.now();if(check)checkedAt=askedAt;
      function done(){asking=false;if(askAgain){var full=askChecked;askAgain=askChecked=false;askPresence(full);}}
      try {
        window.google.script.run.withSuccessHandler(function(result){
          askFailures=0;others=result&&result.others||[];
          // An answer from before or during our own save says nothing about it.
          if(!busy&&asked===baseSha&&(blocked||!lastFailure))newer=result&&result.newer||null;
          drawPresence();done();
        }).withFailureHandler(function(){askFailures++;done();}).dockPresence({session:context.session,tab:presenceTab,baseSha:asked,
          check:!!check,editing:!!editing,title:editing?editing.title:'',hidden:presenceHidden});
      } catch(error) {askFailures++;done();}
    }
    function fill(text,who,title) {return t(text).replace('{navn}',function(){return who;}).replace('{titel}',function(){return title;});}
    function nameOf(person) {return person.self?t('Du selv i en anden fane eller på en anden enhed'):person.person||person.name||t('En anden bruger');}
    function presenceNotice() {
      if(newer) {
        var first=newer.self||newer.name?fill('{navn} har gemt en nyere udgave af wikien.',nameOf(newer),''):t('Der er gemt en nyere udgave af wikien på Drev.');
        return {key:'newer '+newer.sha,who:newer,strong:true,reload:true,close:'Luk',text:first+' '+t(!context.canEdit?'Genindlæs siden for at se den.':
          hasUnsaved()?'Dine rettelser her kan ikke gemmes oven i den. Hent din egen kopi med Gem-knappen, før du genindlæser.':'Genindlæs siden, før du redigerer.')};
      }
      var writer=others.filter(function(x){return x.editing;})[0];
      if(!writer||!context.canEdit)return null;
      return {key:'editing '+writer.name+writer.self,who:writer,close:'Jeg læser bare',
        text:fill(writer.title?'{navn} redigerer »{titel}« lige nu.':'{navn} redigerer wikien lige nu.',nameOf(writer),writer.title)+' '+
          t(writer.self?'Gør det færdigt der først. Ellers kan nogle af dine rettelser måske ikke gemmes.':'Overvej kun at læse, til den anden er færdig. Ellers risikerer I, at den enes rettelser ikke kan gemmes.')};
    }
    function part(parent,tag,text,css) {
      var e=document.createElement(tag);if(text)e.textContent=text;if(css)e.style.cssText=css;parent.appendChild(e);return e;
    }
    // The name, as a link for writing to the person when the address is known. It opens
    // Gmail with the account used here, not whatever mail program the computer starts.
    // Without /u/ Gmail ignores the account and takes the first one signed in.
    function personName(parent,person,css) {
      var mail=person.name&&!person.self,e=part(parent,mail?'a':'span',nameOf(person),css);
      if(mail){e.href='https://mail.google.com/mail/u/?'+(context.account?'authuser='+encodeURIComponent(context.account)+'&':'')+'view=cm&fs=1&to='+encodeURIComponent(person.name);e.title=person.name;e.target='_blank';e.rel='noopener noreferrer';}
      return e;
    }
    function placePresence() {
      if(presenceBox)presenceBox.style.bottom=(24+(indicator.offsetHeight||28))+'px';
    }
    function drawPresence() {
      if(!presenceTab)return;
      var notice=presenceNotice();
      if(notice&&notice.key===closedNotice)notice=null;
      if(!notice){if(presenceBox)presenceBox.style.display='none';}
      else {
        if(!presenceBox){presenceBox=document.createElement('div');presenceBox.id='tiddlydock-presence';presenceBox.setAttribute('role','status');document.body.appendChild(presenceBox);}
        // Drawn again only when it says something else, so a button keeps its focus.
        var shown=notice.key+notice.text;
        if(presenceBox.getAttribute('data-shown')!==shown) {
          presenceBox.setAttribute('data-shown',shown);presenceBox.textContent='';
          presenceBox.style.cssText='position:fixed;right:12px;box-sizing:border-box;max-width:min(370px,calc(100vw - 24px));z-index:2147483640;padding:11px 13px;border-radius:10px;'+
            'font:14px/1.45 system-ui,sans-serif;box-shadow:0 4px 16px #0003;border:1px solid '+(notice.strong?'#dec37a;background:#fff8e8;color:#633c00':'#b9cdd6;background:#f3f8fb;color:#183d4c');
          var words=part(presenceBox,'div','','overflow-wrap:anywhere'),who=nameOf(notice.who),linked=notice.who.name&&notice.text.indexOf(who)===0;
          if(linked)personName(words,notice.who,'color:inherit;font-weight:600;text-decoration:underline');
          part(words,'span',linked?notice.text.slice(who.length):notice.text);
          var row=part(presenceBox,'div','','display:flex;gap:8px;margin-top:8px;flex-wrap:wrap'),look='box-sizing:border-box;min-height:36px;padding:7px 13px;border-radius:8px;font:14px/1.45 system-ui,sans-serif;text-decoration:none;cursor:pointer;';
          if(notice.reload) {
            var reload=part(row,'a',t('Genindlæs'),look+'background:#184450;color:#fff;border:1px solid #184450');
            reload.href=wikiUrl;reload.target='_top';
            reload.onclick=function(event){
              var draft=false;Object.keys(touchedDrafts).forEach(function(name){if(wiki.getTiddler(name))draft=true;});
              if((draft||hasUnsaved())&&!window.confirm(t('Der er rettelser, som ikke er gemt i wikien endnu. De forsvinder. Vil du genindlæse alligevel?')))event.preventDefault();
            };
          }
          var close=part(row,'button',t(notice.close),look+'background:#fff;color:#184450;border:1px solid #9bb8b0');
          close.type='button';close.onclick=function(){closedNotice=notice.key;drawPresence();};
        }
        presenceBox.style.display='block';placePresence();
      }
      // The discreet part: a number on the TiddlyDock button and the names in its menu.
      // One entry per person, however many tabs; the one being edited in counts.
      var people=[],own=others.filter(function(x){return x.self;}),ownEdit=own.filter(function(x){return x.editing;})[0];
      others.forEach(function(x){
        if(x.self)return;
        var at=people.map(function(y){return y.who;}).indexOf(x.who);
        if(at<0)people.push(x);else if(x.editing&&!people[at].editing)people[at]=x;
      });
      // The number: other people, plus one's own other tabs and devices.
      var total=people.length+own.length;
      presenceCount.textContent=total>99?'99+':String(total);presenceCount.style.display=total?'block':'none';
      presenceCount.title=t('Andre personer: {antal}').replace('{antal}',people.length)+' · '+t('Dine andre faner: {antal}').replace('{antal}',own.length);
      var scrolled=presenceNames?presenceNames.scrollTop:0;
      presenceList.textContent='';presenceNames=null;
      if(others.length) {
        part(presenceList,'b',t(people.length?'Åben hos andre lige nu':'Åben flere steder lige nu'),'display:block;font-weight:600;margin-bottom:2px');
        // Never taller than about six lines; the rest is reached by scrolling.
        presenceNames=part(presenceList,'div','','max-height:132px;overflow:auto;overscroll-behavior:contain');
        var oneLine='padding:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
        people.filter(function(x){return x.editing;}).forEach(function(x){
          var line=part(presenceNames,'div','',oneLine);personName(line,x,'color:#184450');
          var doing=fill(x.title?'redigerer »{titel}«':'redigerer','',x.title);part(line,'span',' · '+doing);line.title=nameOf(x)+' · '+doing;
        });
        var idle=people.filter(function(x){return !x.editing;}),named=idle.filter(function(x){return x.name;}),rest=part(presenceNames,'div','','overflow-wrap:anywhere'),
            unnamed=idle.filter(function(x){return !x.name&&x.canEdit;}).length,readers=idle.filter(function(x){return !x.canEdit;}).length,first=true;
        function comma(){if(!first)part(rest,'span',', ');first=false;}
        function count(n,one,many){if(n){comma();part(rest,'span',n===1?t(one):t(many).replace('{antal}',n));}}
        named.forEach(function(x){comma();personName(rest,x,'color:#184450');});
        count(unnamed,'1 uden navn','{antal} uden navn');count(readers,'1 læser','{antal} læsere');
        if(!first)rest.style.padding='2px 0';
        if(own.length)part(presenceNames,'div',ownEdit?t('Dig selv · redigerer et andet sted'):own.length===1?t('Dig selv · 1 anden fane eller enhed'):t('Dig selv · {antal} andre faner eller enheder').replace('{antal}',own.length),oneLine);
        presenceNames.scrollTop=scrolled;
      }
      if(!context.canEdit)return;
      var label=part(presenceList,'label','','display:flex;gap:7px;align-items:flex-start;margin-top:4px;font-size:12px;color:#55706a;cursor:pointer'),box=part(label,'input','','margin:2px 0 0');
      box.type='checkbox';box.checked=!presenceHidden;part(label,'span',t('Vis mit navn og min mail for andre, der kan redigere wikien'));
      box.onchange=function(){
        presenceHidden=!box.checked;
        window.google.script.run.withSuccessHandler(function(){}).withFailureHandler(function(){}).dockSetPresenceHidden({session:context.session,hidden:presenceHidden});
        askPresence(false);
      };
    }
    function startPresence() {
      if(!window.crypto||!crypto.getRandomValues||typeof window.google.script.run.dockPresence!=='function')return;
      // A reload is the same tab, not one more person. The number is handed over only
      // while the page closes, so a duplicated tab gets its own.
      var tabKey='tiddlydock:tab:'+context.fileId;
      try{presenceTab=sessionStorage.getItem(tabKey)||'';sessionStorage.removeItem(tabKey);}catch(error){}
      if(!/^[0-9a-f]{32}$/.test(presenceTab))presenceTab=Array.from(crypto.getRandomValues(new Uint8Array(16)),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');
      window.addEventListener('pagehide',function(){try{sessionStorage.setItem(tabKey,presenceTab);}catch(error){}});
      window.addEventListener('pageshow',function(){try{sessionStorage.removeItem(tabKey);}catch(error){}});
      presenceCount=part(toolbar,'span','','display:none;position:absolute;top:31px;left:32px;min-width:18px;height:18px;box-sizing:border-box;padding:0 5px;border-radius:9px;background:#23807b;color:#fff;font:600 11px/18px system-ui;text-align:center;pointer-events:none');
      presenceCount.id='tiddlydock-presence-count';
      presenceList=document.createElement('div');presenceList.id='tiddlydock-presence-list';presenceList.style.cssText='padding:5px;border-bottom:1px solid #e3ebe8;margin-bottom:4px';
      toolbarContent.insertBefore(presenceList,link);
      drawPresence();askPresence(false);
      setInterval(function(){
        noteEditing();
        if(document.hidden&&!wasEditing)return;
        var wait=(others.length&&!document.hidden?30000:60000)*Math.pow(2,Math.min(4,askFailures));
        if(Date.now()-askedAt>=wait)askPresence(Date.now()-checkedAt>300000);
      },10000);
      document.addEventListener('visibilitychange',function(){if(!document.hidden&&Date.now()-askedAt>15000)askPresence(true);});
    }

    // TiddlyWiki's own refresh button reloads the page. Here the wiki lies in
    // Google's frame, and reloading that alone leaves a blank page. Save first,
    // then open the same wiki again in the whole window.
    var reloadWanted=false,reloadButton=null,reloadTimer=null;
    var wikiUrl=context.appUrl+(context.appUrl.indexOf('?')<0?'?':'&')+'fileId='+encodeURIComponent(context.fileId);
    function openAgain() {
      reloadWanted=false;
      var again=document.createElement('a');
      again.href=wikiUrl+'&lang='+(t('Filer')==='Filer'?'da':'en');again.target='_top';
      document.body.appendChild(again);
      again.click();
      if(again.parentNode)again.parentNode.removeChild(again);
      // After a long save the browser may want a new tap before it leaves.
      setTimeout(function(){
        if(reloadButton)return;
        reloadButton=document.createElement('a');reloadButton.id='tiddlydock-reload';
        reloadButton.href=again.href;reloadButton.target='_top';
        reloadButton.textContent=t('Alt er gemt. Tryk her for at genindlæse wikien');
        reloadButton.style.cssText='position:fixed;bottom:52px;right:12px;z-index:2147483641;padding:12px 16px;border-radius:10px;background:#184450;color:#fff;font:15px system-ui,sans-serif;text-decoration:none;';
        document.body.appendChild(reloadButton);
      },4000);
    }
    function reloadWhenSaved() {
      if(reloadTimer!==null){clearTimeout(reloadTimer);reloadTimer=null;}
      if(!reloadWanted)return;
      // Nothing is thrown away when Drive refuses. The status tells why.
      if(blocked||lastFailure){reloadWanted=false;return;}
      if(!hasUnsaved()||!context.canEdit){openAgain();return;}
      if(!busy){cancelIdle();due=true;flush();}
      reloadTimer=setTimeout(reloadWhenSaved,250);
    }
    function reloadWiki() {
      if(reloadWanted)return;
      var drafts=false;
      wiki.each(function(tiddler){if(tiddler.fields&&tiddler.fields['draft.of'])drafts=true;});
      if((drafts||!context.canEdit&&hasContentChanges())&&!window.confirm(t('Der er rettelser, som ikke er gemt i wikien endnu. De forsvinder. Vil du genindlæse alligevel?')))return;
      reloadWanted=true;lastFailure='';reloadWhenSaved();
    }
    // The yellow bar after a plugin asks for save and reload. Saving is automatic
    // here, and the save button would only download a copy. Only the look is
    // changed: nothing is written in the wiki. Without write access it stays.
    var barStyle=null;
    function dressReloadBar() {
      if(!context.canEdit)return;
      if(!barStyle){barStyle=document.createElement('style');barStyle.id='tiddlydock-reload-bar';(document.head||document.body).appendChild(barStyle);}
      var bar='.tc-plugin-reload-warning';
      barStyle.textContent=bar+'{font-size:0;box-sizing:border-box;padding-left:56px;padding-right:56px}'+bar+' p{display:inline;margin:0}'+bar+'::before{font-size:1rem;content:"'+t('Genindlæs wikien, så det nye plugin virker. TiddlyDock gemmer selv.')+' "}'+
        bar+' button{font-size:1rem}'+bar+' button:has(.tc-image-save-button),'+bar+' button:has(.tc-image-save-button-dynamic){display:none}';
    }
    dressReloadBar();
    // TiddlyWiki adds its own listener late in startup. It must be replaced.
    function takeRefresh() {
      var root=$tw.rootWidget,name='tm-browser-refresh';
      if(!root||!root.eventListeners||!root.eventListeners[name])return false;
      delete root.eventListeners[name];root.addEventListener(name,function(){reloadWiki();return false;});
      return true;
    }
    if(!takeRefresh()){
      var refreshTries=150,refreshClock=setInterval(function(){if(takeRefresh()||--refreshTries<=0)clearInterval(refreshClock);},200);
    }
    // TiddlyWiki's own permalink and permaview copy the address of Google's inner
    // frame, which opens for nobody. The two buttons are the wiki's own; only the
    // address they make is TiddlyDock's. The wiki's settings for them still count.
    function takePermalink(name) {
      var root=$tw.rootWidget,setting='$:/config/Navigation/Permalinkview/';
      if(!root||!root.eventListeners||!root.eventListeners[name]||!$tw.utils.copyToClipboard)return false;
      function wanted(key){return wiki.getTiddlerText(setting+key,'yes').trim()==='yes';}
      delete root.eventListeners[name];root.addEventListener(name,function(event){
        var place={},param=event.paramObject||{},story=wiki.getTiddlerList('$:/StoryList');
        var title=event.param||event.tiddlerTitle||'';
        if(!title){
          var visited=wiki.getTiddlerData('$:/HistoryList',[]);
          title=visited.length?visited[visited.length-1].title:'';
          if(story.indexOf(title)<0)title='';
        }
        if(title)place.tiddler=title;
        if(name==='tm-permaview'&&story.length)place.story=$tw.utils.stringifyList(story);
        if(wanted('CopyToClipboard'))$tw.utils.copyToClipboard(shareUrl+Object.keys(place).map(function(key){return '&'+key+'='+linkPart(place[key]);}).join(''),
          {successNotification:param.successNotification,failureNotification:param.failureNotification});
        var history=window.google&&google.script&&google.script.history;
        if(wanted('UpdateAddressBar')&&history&&history.replace)history.replace({},Object.assign({fileId:context.fileId,lang:t('Filer')==='Filer'?'da':'en'},context.account?{authuser:context.account}:{},place),'');
        return false;
      });
      return true;
    }
    ['tm-permalink','tm-permaview'].forEach(function(name){
      if(takePermalink(name))return;
      var tries=150,clock=setInterval(function(){if(takePermalink(name)||--tries<=0)clearInterval(clock);},200);
    });
    renderStatus();
    startPresence();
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


