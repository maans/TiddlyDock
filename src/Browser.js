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
  english["Henter andres rettelser ind …"]="Fetching other people's changes …";
  english["Dine rettelser ligger også som backup på Drev."]="Your changes are also kept as a backup on Drive.";
  english["Flere gemmer samtidig"]="Several people are saving at once";
  english["Wikien er lavet om og skal genindlæses, før dine rettelser kan komme med."]="The wiki has been rebuilt and must be reloaded before your changes can be added.";
  english["dig selv et andet sted"]="yourself elsewhere";
  english["min udgave"]="my version";
  english["{navn} er allerede ved at redigere »{titel}«."]="{navn} is already editing “{titel}”.";
  english["Redigerer du alligevel, bliver begge udgaver gemt, men I skal selv samle dem bagefter."]="If you edit anyway, both versions are kept, but you will have to put them together yourselves.";
  english["Luk min redigering"]="Close my edit";
  english["Redigér alligevel"]="Edit anyway";
  english["Du har allerede skrevet noget i kladden. Vil du kassere det?"]="You have already written something in the draft. Discard it?";
  english["Rettet af jer begge. Den andens udgave står i wikien, og din ligger ved siden af:"]="Changed by both of you. The other version is in the wiki, and yours lies beside it:";
  english["Den anden har også rettet den tiddler, du er i gang med. Din udgave bliver gemt ved siden af, hvis de ikke kan samles."]="The tiddler you are editing was also changed by the other person. If the two cannot be joined, yours is kept beside it.";
  english["Rettet: "]="Changed: ";
  english["Nye: "]="New: ";
  english["Slettet: "]="Deleted: ";
  english["I har rettet den samme tiddler."]="You have both changed the same tiddler.";
  english["Hentede 1 rettelse fra {navn}."]="Fetched 1 change from {navn}.";
  english["Hentede {antal} rettelser fra {navn}."]="Fetched {antal} changes from {navn}.";
  english["Hentede 1 rettelse fra Drev."]="Fetched 1 change from Drive.";
  english["Hentede {antal} rettelser fra Drev."]="Fetched {antal} changes from Drive.";
  english["Vis begge"]="Show both";
  english["Du havde også slettet disse. De er her stadig:"]="You had also deleted these. They are still here:";
  english["1 rettelse fra {tid} kom ikke med sidst."]="1 change from {tid} was not saved last time.";
  english["{antal} rettelser fra {tid} kom ikke med sidst."]="{antal} changes from {tid} were not saved last time.";
  english["Kassér"]="Discard";
  english["Se og hent ind"]="Review and import";
  english["Vil du kassere de rettelser, der ikke kom med?"]="Discard the changes that were not saved?";
  english["Du kan hente rettelserne ind uden at genindlæse."]="You can fetch the changes without reloading.";
  english["Hent ind"]="Fetch";
  english["Rettelser i hver jeres tiddlere bliver flettet."]="Changes in different tiddlers are merged.";
  english["Vælg den registrerede fil"]="Select the registered file";
  english["Vælg lydfiler på Drev"]="Select audio files on Drive";
  english["{antal} af {alle} lydfiler klar"]="{antal} of {alle} audio files ready";
  english[" · kunne ikke hentes: "]=" · could not be fetched: ";
  english[" · henter …"]=" · fetching …";
  english["Åbner filvælger …"]="Opening file picker …";
  english["Filvælgeren kunne ikke åbnes. "]="The file picker could not be opened. ";
  english["Lydfil "]="Audio file ";
  english["ikke gemte rettelser"]="unsaved changes";
  english["Google Drev afviste adgang til den valgte fil (HTTP "]="Google Drive refused access to the selected file (HTTP ";
  english["Google Drev afviste gemningen (HTTP "]="Google Drive refused the save (HTTP ";
  english["Google Drev afviste kontrollen (HTTP "]="Google Drive refused the check (HTTP ";
  english["Drev-filen er ikke en lydoptagelse."]="The Drive file is not an audio recording.";
  english["Lydfilen kan ikke hentes direkte. Brug Drev-afspilleren."]="The audio file cannot be fetched directly. Use the Drive player.";
  english["Lydfilen blev ændret under hentningen. Prøv igen."]="The audio file changed while it was being fetched. Try again.";
  english["Ugyldig mediereference."]="Invalid media reference.";
  english["Mediefilen matcher ikke den registrerede version."]="The media file does not match the registered version.";
  english["Mediefilen er ændret. Vælg den nye version."]="The media file has changed. Select the new version.";
  english["Mediefilen blev ændret under hentningen."]="The media file changed while it was being fetched.";
  english["Ugyldig forespørgsel."]="Invalid request.";
  english["Backuppen er for stor. Hent din egen kopi med Gem-knappen."]="The backup is too large. Download your own copy with the Save button.";
  english["Ugyldig backup."]="Invalid backup.";
  english["Drev kunne ikke gemme backuppen (HTTP "]="Drive could not save the backup (HTTP ";
  english["Backuppen findes ikke længere."]="The backup no longer exists.";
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
  english['Indsæt mine wikier']='Insert my wikis';
  english['Som en oversigt i denne wiki']='As an overview in this wiki';
  english['Henter listen fra Drev …']='Fetching the list from Drive …';
  english['Listen kunne ikke hentes. Prøv igen.']='The list could not be fetched. Try again.';
  english['Drev viste ikke alle filer. Prøv igen senere.']='Drive did not show every file. Try again later.';
  english['Vil du sætte {antal} filer ind i oversigten? Alle, der kan åbne denne wiki, kan se navnene og linkene.']='Add {antal} files to the overview? Everyone who can open this wiki will see the names and links.';
  english['{nye} nye, {rettet} opdateret']='{nye} new, {rettet} updated';
  english['Mine wikier']='My wikis';
  english['Åbn wikien']='Open the wiki';
  english['Senest åbnet']='Last opened';
  english['Note']='Note';
  english['Skriv en note']='Write a note';
  english['Åbn']='Open';
  english['Fjern tagget fra en wiki, hvis den ikke skal stå her. Andre wikier kan tilføjes i hånden: giv en tiddler samme tag og et felt, der hedder url.']='Remove the tag from a wiki to leave it out of this list. Other wikis can be added by hand: give a tiddler the same tag and a field called url.';
  english["Kommentarer"]="Comments";
  english["Føj til denne wiki"]="Add to this wiki";
  english["Skjult for dig"]="Hidden for you";
  english["Deaktiveret for alle"]="Disabled for everyone";
  english["Skjul kommentarer"]="Hide comments";
  english["Vis kommentarer"]="Show comments";
  english["Kun for dig"]="Only for you";
  english["Deaktivér kommentarer"]="Disable comments";
  english["Aktivér kommentarer"]="Enable comments";
  english["Afinstallér plugin"]="Uninstall plugin";
  english["For alle"]="For everyone";
  english["For alle · beskederne bevares"]="For everyone · messages are kept";
  english["Henter fra Forge …"]="Fetching from Forge …";
  english["Kunne ikke hentes fra Forge. Prøv igen."]="Could not be fetched from Forge. Try again.";
  english["Kræver TiddlyWiki {version} eller nyere"]="Requires TiddlyWiki {version} or later";
  english["Wikien har allerede et andet kommentarplugin"]="This wiki already has another comments plugin";
  english["Vil du føje kommentarer til wikien? Det gælder for alle, der bruger den. Wikien gemmes og genindlæses."]="Add comments to this wiki? It applies to everyone who uses it. The wiki is saved and reloaded.";
  english["Vil du aktivere kommentarer for alle? Wikien gemmes og genindlæses."]="Enable comments for everyone? The wiki is saved and reloaded.";
  english["Vil du deaktivere kommentarer for alle? Beskederne bevares. Wikien gemmes og genindlæses."]="Disable comments for everyone? The messages are kept. The wiki is saved and reloaded.";
  english["Vil du afinstallere kommentarer for alle? Beskederne bevares som almindelige tiddlere og kommer frem igen, hvis du installerer pluginet senere. Wikien gemmes og genindlæses."]="Uninstall comments for everyone? The messages are kept as ordinary tiddlers and come back if you install the plugin later. The wiki is saved and reloaded.";
  english["{navn} har skrevet en besked til »{titel}«."]="{navn} wrote a message on “{titel}”.";
  english["Der er en ny besked til »{titel}«."]="There is a new message on “{titel}”.";
  english["{antal} nye beskeder, senest til »{titel}«."]="{antal} new messages, most recently on “{titel}”.";
  english["Vis"]="Show";
  english["Se ændringer"]="See changes";
  english["Ikke nu"]="Not now";
  english["Download min kopi"]="Download my copy";
  english["{navn} har gemt en nyere udgave: 1 ændring."]="{navn} saved a newer version: 1 change.";
  english["{navn} har gemt en nyere udgave: {antal} ændringer."]="{navn} saved a newer version: {antal} changes.";
  english["Der er en nyere udgave på Drev: 1 ændring."]="There is a newer version on Drive: 1 change.";
  english["Der er en nyere udgave på Drev: {antal} ændringer."]="There is a newer version on Drive: {antal} changes.";
  english["Rettet af jer begge: "]="Edited by both of you: ";
  english["Begge udgaver bliver gemt."]="Both versions are kept.";
  english["Nye beskeder: "]="New messages: ";
  english["Dine egne ændringer bliver gemt på Drev, når du har hentet disse."]="Your own changes are saved on Drive once you have fetched these.";
  english["Ikke gemt på Drev · venter på dit svar"]="Not saved on Drive · waiting for your answer";
  english["Ikke gemt på Drev · se andres ændringer"]="Not saved on Drive · see the others’ changes";
  english["Andres ændringer er ikke hentet · se dem"]="Changes by others not fetched · see them";
  english["besked til »{titel}«"]="message on “{titel}”";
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
            new api.PickerBuilder().setSize(width,height).setTitle(t('Vælg den registrerede fil')).addView(view).setAppId(config.projectNumber).setDeveloperKey(config.apiKey)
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
      if(expanded&&drawComments&&commentsBox&&!commentsBusy){commentsOpen=false;drawComments();}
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
    // A press anywhere else closes the menu, also when the wiki itself stops the event.
    // A press inside a frame (a video, a PDF) is only seen as the page losing focus to it.
    if(document.addEventListener)document.addEventListener(window.PointerEvent?'pointerdown':'mousedown',function(event){
      if(!toolbarContent.hidden&&!toolbar.contains(event.target))setToolbarExpanded(false);
    },true);
    window.addEventListener('blur',function(){
      setTimeout(function(){var active=document.activeElement;if(!toolbarContent.hidden&&active&&active.tagName==='IFRAME')setToolbarExpanded(false);},0);
    });

    toolbar.style.cssText='position:fixed;top:max(6px,env(safe-area-inset-top));left:max(6px,env(safe-area-inset-left));z-index:2147483640;font:13px system-ui;color:#183d39;';
    // Every row has the look of the media entries. Only the copy button is
    // filled, so it is found at once however long the menu grows.
    var menuStyle=document.createElement('style');
    menuStyle.textContent='#tiddlydock-toolbar-content>a{display:flex;align-items:center;box-sizing:border-box;min-height:36px;margin:0 -2px;padding:6px 7px;border-radius:8px;color:#184450;text-decoration:none}'+
      '#tiddlydock-toolbar-content>a:hover{background:#eef5f2}'+
      '#tiddlydock-toolbar .dock-wikis{display:block;box-sizing:border-box;flex:none;min-height:36px;margin:0 -2px;padding:6px 7px;border:0;border-radius:8px;background:none;color:#184450;font:inherit;text-align:left;cursor:pointer}'+
      '#tiddlydock-toolbar .dock-wikis:hover{background:#eef5f2}'+
      '#tiddlydock-toolbar .dock-comments{position:relative;width:calc(100% + 4px);padding-right:28px}'+
      '#tiddlydock-toolbar .dock-comments[aria-expanded]::after{content:"";position:absolute;right:12px;top:50%;width:6px;height:6px;margin-top:-5px;border:solid #55706a;border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}'+
      '#tiddlydock-toolbar .dock-comments[aria-expanded="true"]::after{margin-top:-1px;transform:rotate(225deg)}'+
      '#tiddlydock-toolbar .dock-choices{margin:0 0 4px 7px;padding-left:6px;border-left:2px solid #d5e0dc}'+
      '#tiddlydock-toolbar .dock-choices .dock-wikis{width:calc(100% + 2px)}'+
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
    // The overview as ordinary tiddlers, so it also works without TiddlyDock. Only on request:
    // the wiki may be shared, and the list names the user's private files.
    var wikisButton=document.createElement('button'),wikisDetail='Som en oversigt i denne wiki',wikisBusy=false;
    wikisButton.type='button';wikisButton.id='tiddlydock-wikis';wikisButton.className='dock-wikis';
    function labelWikis(text){
      wikisButton.textContent='';
      part(wikisButton,'span',t('Indsæt mine wikier'),'display:block');part(wikisButton,'span',text||t(wikisDetail),'display:block;font-size:11px;color:#55706a');
    }
    function wikiDate(text){var date=new Date(text);return text&&!isNaN(date)?date.toISOString().replace(/\D/g,'').slice(0,17):'';}
    function insertWikis(items){
      var known=Object.create(null),overview='',added=0,changed=0,writes=[],taken=Object.create(null);
      wiki.each(function(tiddler,title){
        if(tiddler.fields['draft.of'])return;
        if(tiddler.fields['dock-file-id'])known[tiddler.fields['dock-file-id']]=title;
        if(tiddler.fields['dock-overview']==='yes')overview=title;
      });
      function free(wanted){
        var title=wanted,i=2;
        while(taken[title]||wiki.getTiddler(title))title=wanted+' ('+(i++)+')';
        taken[title]=true;return title;
      }
      if(!overview){
        overview=free(t('Mine wikier'));
        writes.push({title:overview,'dock-overview':'yes',text:
          '<table>\n<tr><th>Wiki</th><th>'+t('Åbn')+'</th><th>'+t('Senest åbnet')+'</th><th>'+t('Note')+'</th></tr>\n'+
          '<$list filter="[all[current]tagging[]!sort[dock-opened]]">\n<tr>\n<td><$link/></td>\n'+
          '<td><a href={{!!url}} target="_blank" rel="noopener">'+t('Åbn')+'</a></td>\n'+
          '<td><$view field="dock-opened" format="date" template="YYYY-0MM-0DD"/></td>\n'+
          '<td><$edit-text field="note" tag="input" placeholder="'+t('Skriv en note')+'"/></td>\n</tr>\n</$list>\n</table>\n\n'+
          t('Fjern tagget fra en wiki, hvis den ikke skal stå her. Andre wikier kan tilføjes i hånden: giv en tiddler samme tag og et felt, der hedder url.')});
      }
      items.forEach(function(x){
        var title=known[x.fileId],old=title&&wiki.getTiddler(title),opened=wikiDate(x.opened);
        if(!old){
          added++;
          writes.push({title:free(String(x.name).replace(/\.x?html?$/i,'').trim()||'Wiki'),tags:[overview],url:x.url,'dock-file-id':x.fileId,'dock-opened':opened,
            text:'[['+t('Åbn wikien')+'|'+x.url+']]'});
        }else if(old.fields.url!==x.url||opened&&opened!==old.fields['dock-opened']){
          // Title, text, tags and note belong to the user.
          changed++;writes.push({old:old,url:x.url,'dock-opened':opened||old.fields['dock-opened']||''});
        }
      });
      writes.forEach(function(fields){
        var old=fields.old;delete fields.old;
        wiki.addTiddler(old?new $tw.Tiddler(old,fields,wiki.getModificationFields()):new $tw.Tiddler(wiki.getCreationFields(),fields,wiki.getModificationFields()));
      });
      openTiddlers([overview]);
      return {added:added,changed:changed};
    }
    wikisButton.onclick=function(){
      if(wikisBusy)return;
      wikisBusy=true;labelWikis(t('Henter listen fra Drev …'));
      server('dockWikiList',{},function(result){
        wikisBusy=false;labelWikis();
        if(!result||!Array.isArray(result.items)){labelWikis(t('Listen kunne ikke hentes. Prøv igen.'));return;}
        if(!window.confirm(t('Vil du sætte {antal} filer ind i oversigten? Alle, der kan åbne denne wiki, kan se navnene og linkene.').replace('{antal}',result.items.length)))return;
        var done=insertWikis(result.items);
        labelWikis(result.complete?t('{nye} nye, {rettet} opdateret').replace('{nye}',done.added).replace('{rettet}',done.changed):t('Drev viste ikke alle filer. Prøv igen senere.'));
      },function(){wikisBusy=false;labelWikis(t('Listen kunne ikke hentes. Prøv igen.'));});
    };
    labelWikis();
    if(context.canEdit)toolbarContent.appendChild(wikisButton);
    // ---- Comments ----
    // The plugin is Forge's own and knows nothing about TiddlyDock. Here it is only fetched,
    // switched and hidden. Messages are ordinary tiddlers, saved and merged like all others.
    var COMMENTS='$:/plugins/huwiki/collaboration',COMMENTS_OFF='$:/config/Plugins/Disabled/'+COMMENTS,
        COMMENTS_URL='https://forge.xn--mns-ula.dk/plugins/collaboration/dist/plugin.json',
        commentsKey='tiddlydock:comments-hidden:'+context.account+':'+context.fileId,
        commentsBusy=false,commentsOpen=false,commentsHidden=false,commentsStyle=null,commentsShown='';
    try{commentsHidden=localStorage.getItem(commentsKey)==='yes';}catch(_){}
    var commentsBox=document.createElement('div'),commentsButton=document.createElement('button'),commentsChoices=document.createElement('div');
    commentsBox.id='tiddlydock-comments';commentsButton.type='button';commentsButton.className='dock-wikis dock-comments';
    commentsChoices.id='tiddlydock-comments-choices';commentsChoices.className='dock-choices';
    commentsBox.appendChild(commentsButton);commentsBox.appendChild(commentsChoices);
    function commentsState(){return !wiki.tiddlerExists(COMMENTS)?'none':wiki.getTiddlerText(COMMENTS_OFF,'no').trim()==='yes'?'off':'on';}
    function twoLines(button,title,detail){button.textContent='';part(button,'span',title,'display:block');return part(button,'span',detail,'display:block;font-size:11px;color:#55706a');}
    // Only in this page and this browser. Nothing is written in the wiki.
    function hideComments(){
      if(!commentsStyle){commentsStyle=document.createElement('style');commentsStyle.id='tiddlydock-comments-hidden';(document.head||document.body).appendChild(commentsStyle);}
      var tab='button[data-tab-title="'+COMMENTS+'/sidebar"]';
      commentsStyle.textContent=commentsHidden?'.hu-comments-segment,.hu-comments,.hu-comment-button,.hu-comment-compose,.hu-is-comment-header,.forge-comment-status,.forge-comment-notice,.forge-comment-badge,'+tab+'{display:none!important}':'';
      // Do not leave the sidebar on a tab that can no longer be seen.
      var chosen=commentsHidden&&document.querySelector(tab+'[aria-selected="true"]'),first=chosen&&chosen.parentNode.querySelector('button:not([data-tab-title="'+COMMENTS+'/sidebar"])');
      if(first)first.click();
    }
    function commentsChanged(change){
      change();commentsOpen=false;drawComments();
      // TiddlyWiki reports the change a moment later; then there is something to save first.
      setTimeout(reloadWiki,100);
    }
    function installComments(){
      if(Object.keys($tw.wiki.pluginInfo||{}).concat(wiki.allTitles()).some(function(title){return title==='$:/plugins/tiddlywiki/comments';})&&wiki.getTiddlerText('$:/config/Plugins/Disabled/$:/plugins/tiddlywiki/comments','no')!=='yes'){drawComments(t('Wikien har allerede et andet kommentarplugin'));return;}
      if(!window.confirm(t('Vil du føje kommentarer til wikien? Det gælder for alle, der bruger den. Wikien gemmes og genindlæses.')))return;
      var stop=window.AbortController?new AbortController():null,clock=setTimeout(function(){if(stop)stop.abort();},20000);
      commentsBusy=true;drawComments(t('Henter fra Forge …'));
      window.fetch(COMMENTS_URL,{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:stop?stop.signal:undefined}).then(function(answer){
        if(!answer.ok)throw Error('HTTP '+answer.status);return answer.json();
      }).then(function(plugin){
        if(!plugin||plugin.title!==COMMENTS||plugin['plugin-type']!=='plugin'||!plugin.version||!JSON.parse(plugin.text).tiddlers)throw Error('Unexpected plugin');
        var needs=String(plugin['core-version']||'').replace(/^\D*/,'');
        commentsBusy=false;
        if(needs&&!$tw.utils.checkVersions($tw.version,needs)){drawComments(t('Kræver TiddlyWiki {version} eller nyere').replace('{version}',needs));return;}
        if(commentsState()!=='none'){drawComments();return;} // Somebody else was first.
        commentsChanged(function(){wiki.deleteTiddler(COMMENTS_OFF);wiki.addTiddler(new $tw.Tiddler(plugin));});
      }).catch(function(){commentsBusy=false;drawComments(t('Kunne ikke hentes fra Forge. Prøv igen.'));}).then(function(){clearTimeout(clock);});
    }
    function toggleHidden(){
      commentsHidden=!commentsHidden;
      try{if(commentsHidden)localStorage.setItem(commentsKey,'yes');else localStorage.removeItem(commentsKey);}catch(_){}
      hideComments();drawComments();
    }
    function drawComments(message){
      var state=commentsState(),edit=context.canEdit;
      // A reader can only hide what is there.
      commentsBox.style.display=state==='none'&&!edit||state==='off'&&!edit?'none':'block';
      var folds=edit&&state!=='none';if(!folds)commentsOpen=false;
      var shown=[t('Kommentarer'),state,commentsHidden,commentsOpen,message||'',commentsBusy].join('|');
      if(shown===commentsShown)return;commentsShown=shown;
      var line=edit?twoLines(commentsButton,t('Kommentarer'),message||(state==='none'?t('Føj til denne wiki'):state==='off'?t('Deaktiveret for alle'):commentsHidden?t('Skjult for dig'):'')):twoLines(commentsButton,t(commentsHidden?'Vis kommentarer':'Skjul kommentarer'),t('Kun for dig'));
      line.setAttribute('role','status');
      commentsButton.disabled=commentsBusy;
      if(folds){commentsButton.setAttribute('aria-expanded',String(commentsOpen));commentsButton.setAttribute('aria-controls',commentsChoices.id);}
      else {commentsButton.removeAttribute('aria-expanded');commentsButton.removeAttribute('aria-controls');}
      var active=document.activeElement,focused=active&&active.parentNode===commentsChoices?active.getAttribute('data-choice'):null;
      commentsChoices.textContent='';commentsChoices.style.display=commentsOpen?'block':'none';
      if(!commentsOpen)return;
      function choice(id,title,detail,run){
        var b=part(commentsChoices,'button','','');b.type='button';b.className='dock-wikis';b.setAttribute('data-choice',id);twoLines(b,t(title),t(detail));b.onclick=run;
        if(focused===id)b.focus();
      }
      function ask(text,change){return function(){if(window.confirm(t(text)))commentsChanged(change);};}
      if(state==='on') {
        choice('hide',commentsHidden?'Vis kommentarer':'Skjul kommentarer','Kun for dig',toggleHidden);
        choice('switch','Deaktivér kommentarer','For alle · beskederne bevares',ask('Vil du deaktivere kommentarer for alle? Beskederne bevares. Wikien gemmes og genindlæses.',function(){wiki.addTiddler({title:COMMENTS_OFF,text:'yes'});}));
      } else choice('switch','Aktivér kommentarer','For alle',ask('Vil du aktivere kommentarer for alle? Wikien gemmes og genindlæses.',function(){wiki.deleteTiddler(COMMENTS_OFF);}));
      choice('remove','Afinstallér plugin','For alle · beskederne bevares',ask('Vil du afinstallere kommentarer for alle? Beskederne bevares som almindelige tiddlere og kommer frem igen, hvis du installerer pluginet senere. Wikien gemmes og genindlæses.',function(){wiki.deleteTiddler(COMMENTS);wiki.deleteTiddler(COMMENTS_OFF);}));
    }
    commentsButton.onclick=function(){
      if(commentsBusy)return;
      if(!context.canEdit){toggleHidden();return;}
      if(commentsState()==='none'){installComments();return;}
      commentsOpen=!commentsOpen;drawComments();
    };
    drawComments();if(commentsHidden)hideComments();toolbarContent.appendChild(commentsBox);
    var entry=document.createElement('a');entry.id='dockCompanionLink';entry.textContent=t("Opretter genvej …");
    toolbarContent.appendChild(entry);
    // The launcher and menu overlay the wiki without changing its layout.
    document.body.insertBefore(toolbar,document.body.firstChild);
    var audioFolder=wiki.getTiddlerText('$:/config/TiddlyDock/AudioFolder','').trim();
    if(/^[A-Za-z0-9_-]{10,200}$/.test(audioFolder)){
      var audioButton=document.createElement('button'),audioStatus=document.createElement('span');
      audioButton.type='button';audioButton.className='dock-wikis';
      part(audioButton,'span',t('Vælg lydfiler på Drev'),'display:block');
      audioButton.appendChild(audioStatus);audioStatus.style.cssText='display:block;font-size:11px;color:#55706a';
      audioStatus.setAttribute('role','status');
      // Forge's newer jukebox asks for the files itself, and only for those that are missing.
      // Files chosen earlier are still made ready below, without a row in the menu.
      if(wiki.getTiddlerText('$:/plugins/huwiki/repertoire/jukebox.js','').indexOf('huwrep-media-juke-grant')<0)toolbarContent.appendChild(audioButton);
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
          audioStatus.textContent=t('{antal} af {alle} lydfiler klar').replace('{antal}',loaded).replace('{alle}',selection.length)+
            (failed.length?t(' · kunne ikke hentes: ')+failed.join(', '):'')+
            (loaded+failed.length<selection.length?t(' · henter …'):'.');
        }
        async function worker(){
          while(next<selection.length){
            var index=next++,file=selection[index];
            try{await window.tiddlyDockReadAudio(file.id);loaded++;}
            catch(error){failed.push(file.name||t('Lydfil ')+(index+1));}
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
        audioButton.disabled=true;audioStatus.textContent=t('Åbner filvælger …');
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
          audioStatus.textContent=t('Filvælgeren kunne ikke åbnes. ')+t(String(error&&error.message||''));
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

    var USER_NAME='$:/status/UserName';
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

    function status(kind, message, run) {
      if (indicator.textContent !== message || !run !== !indicator.firstElementChild) {
        indicator.textContent = '';
        if (run) {
          var open = part(indicator, 'button', message, 'margin:-6px -10px;padding:6px 10px;border:0;background:none;color:inherit;font:inherit;text-align:left;text-decoration:underline;cursor:pointer;pointer-events:auto');
          open.type = 'button'; open.onclick = run;
        } else indicator.textContent = message;
      }
      if (kind === 'error' || kind === 'conflict') {
        indicator.style.background = '#fff0ed'; indicator.style.color = '#842014';
        indicator.style.borderColor = '#e5a89e';
      } else if (kind === 'saving' || kind === 'pending' || kind === 'unconfirmed' || kind === 'waiting') {
        indicator.style.background = '#fff8e8'; indicator.style.color = '#633c00';
        indicator.style.borderColor = '#dec37a';
      } else {
        indicator.style.background = '#edf7ef'; indicator.style.color = '#185c28';
        indicator.style.borderColor = '#9bceaa';
      }
    }

    function renderStatus() {
      placePresence();
      if (merging) {
        statusKind = 'merging';
        status('saving', t("Henter andres rettelser ind …"));
      } else if (blocked) {
        statusKind = 'conflict';
        status(statusKind, t("Gemmekonflikt: ") + lastFailure + (backupOnDrive ? ' ' + t("Dine rettelser ligger også som backup på Drev.") : t(" Luk ikke siden.")));
      } else if (lastFailure) {
        statusKind = 'error';
        status(statusKind, t("Kunne ikke gemme på Drev: ") + lastFailure +
          (hasContentChanges() ? t(". Prøver igen.") : '.'));
      } else if (busy) {
        var elapsed = Math.max(0, Math.floor((Date.now() - busyStartedAt) / 1000));
        statusKind = elapsed >= 90 ? 'unconfirmed' : 'saving';
        status(statusKind, (statusKind === 'unconfirmed' ?
          t("Afventer bekræftelse fra Drev · ") : t("Gemmer på Drev · ")) + elapsed + ' s');
      } else if (held && (held.declined || hasContentChanges())) {
        statusKind = 'waiting';
        status(statusKind, t(!hasContentChanges() ? "Andres ændringer er ikke hentet · se dem" :
          held.declined ? "Ikke gemt på Drev · se andres ændringer" : "Ikke gemt på Drev · venter på dit svar"), held.declined ? showHeld : null);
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
    function inPack(title) { return !!($tw.animusPacks && $tw.animusPacks.held(title)); }
    function isTransient(title, current, previous) {
      // Exactly as in the AniMus pack beside the wiki, so it is not saved in the wiki.
      return !!current && inPack(title) || isPassing(title, current, previous);
    }
    function isPassing(title, current, previous) {
      if (title === '$:/StoryList' || title === '$:/HistoryList' ||
          title === '$:/isEncrypted' || title === '$:/UploadName' ||
          title.indexOf('$:/state/') === 0 || title.indexOf('$:/temp/') === 0) return true;
      // TiddlyWiki does not store an import that awaits an answer.
      if (current && current.fields && current.fields.status === 'pending' && current.fields['plugin-type'] === 'import') return true;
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
      if (retryCount === 3) backupToDrive();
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
          // Somebody else was first. Fetch theirs, add ours and save again.
          due = true;
          if (mergeTries < 4 && canMerge()) { mergeTries += 1; if (fetchLatest()) return; }
          if (mergeTries >= 4) { mergeTries = 0; retryAfterFailure(t("Flere gemmer samtidig")); return; }
          blocked = true;
          lastFailure = t(String(result.message || "Ændringerne er ikke gemt."));
          renderStatus();
          askPresence(true); // Who saved the newer version?
          backupToDrive();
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
      indicator.setAttribute('data-tiddlydock-timings',JSON.stringify(Object.assign({},phases,{sent:undefined})));
      baseSha = result.baseSha;
      newer = null;
      // What the file holds now, for a later comparison. Only the changed titles are looked at.
      if (fileTitles || phases.sent) {
        if (!fileTitles) { fileTitles = Object.create(null); (context.sourceTiddlerTitles || []).forEach(function (title) { fileTitles[title] = true; }); }
        (phases.sent || []).forEach(function (title) { if (sentSnapshot[title]) fileTitles[title] = true; else delete fileTitles[title]; });
      }
      delete phases.sent;
      fileBase = null; savedHere = true; mergeTries = 0;
      baseAt = Date.parse(result.savedAt) || baseAt;
      drawPresence();
      lastAckAt = Date.now(); // Only a verified Drive ACK counts as saved.
      savedSeq = Math.max(savedSeq, seq);
      // The server has acknowledged the exact state that was rendered.
      // A newer change made while uploading remains dirty and will follow.
      persisted = sentSnapshot;
      rebuildDirty();
      retryCount = 0;
      cancelRetry();
      if (!hasUnsaved()) {
        if (backupOnDrive) { backupOnDrive = false; backupSent = ''; dropBackup(presenceTab); }
        clearNativeDirtyWhenClean();
        renderStatus();
      } else {
        renderStatus();
        if (due) flush(); // Last edit has already been idle for the idle interval.
      }
    }

    async function flush() {
      if (!due || busy || merging || blocked || !hasContentChanges() || !context.canEdit) return;
      if (held && keepHolding()) return;
      // Known to be behind: fetch first instead of sending a save that will be refused.
      if (newer && mergeTries < 4 && canMerge()) { mergeTries += 1; if (fetchLatest()) return; }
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
        var phases={sent:Object.keys(dirty),idleMs:Math.max(0,busyStartedAt-lastEditAt)},stepAt=Date.now();
        var html = currentHtml();
        phases.serializeMs=Date.now()-stepAt;stepAt=Date.now();
        var payload = await packHtml(html);
        phases.compressMs=Date.now()-stepAt;phases.rpcStartedAt=Date.now();
        payload.baseSha = baseSha;payload.hidden = presenceHidden;payload.messages = newMessages(phases.sent);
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
        labelOverview();if(!wikisBusy)labelWikis();if(!commentsBusy)drawComments();
        if(window.__TIDDLYDOCK_UPDATE_COMPANION__)window.__TIDDLYDOCK_UPDATE_COMPANION__(window.__TIDDLYDOCK_COMPANION__);
        dressReloadBar();
        renderStatus();
        drawPresence();
      }
      if((changes[COMMENTS]||changes[COMMENTS_OFF])&&!commentsBusy)drawComments();
      noteDrafts(changes);
      settleDrafts();
      if (importing && changes['$:/Import']) { var imported = own('$:/Import'); if (!imported || imported.fields.status === 'complete') dropOffer(); }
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
      if(changes[USER_NAME]&&dirty[USER_NAME])ownUserName();
      tellUserName();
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

    // ---- Messages in the comments plugin: what they are about ----
    function isMessage(title){var x=own(title);return !!x&&x.fields.role==='comment';}
    function messageTarget(title) {
      for(var i=0,x=own(title);x&&x.fields.role==='comment'&&i<50;i++,x=own(title)){title=$tw.utils.parseStringArray(x.fields.list||'')[0];if(!title)return '';}
      return title;
    }
    function newMessages(titles) {
      return titles.filter(function(title){return isMessage(title)&&!persisted[title];}).slice(-10).map(function(title){return {id:title,by:own(title).fields.creator||'',to:messageTarget(title)};});
    }
    // Written by others and not in this page yet.
    function waitingMessages() {
      return commentsState()!=='on'||commentsHidden||!newer||newer.self?[]:(newer.messages||[]).filter(function(x){return !own(x.id);});
    }
    function showMessage(id) {
      if(!own(id))return;
      // The plugin opens the tiddler the message belongs to, at the message.
      if(window.CustomEvent&&!window.dispatchEvent(new CustomEvent('forge:open-message',{cancelable:true,detail:{title:id}})))return;
      openTiddlers([messageTarget(id)]);
    }
    // ---- Who is writing ----
    // TiddlyWiki keeps the user name in the wiki itself. In a shared wiki it would sign
    // everybody's messages with the name of whoever chose one last. So a chosen name is
    // marked with its owner (a code, not the address) and counts for that person only.
    // Others get the name of their account. The address is never handed over.
    var nameKey='tiddlydock:user-name:'+context.account+':'+context.fileId;
    function userName() {
      var chosen=own(USER_NAME),name=chosen?String(chosen.fields.text||'').trim():'',mark=chosen&&chosen.fields['dock-user'];
      // Remembered here, so it still counts after somebody else has chosen theirs.
      try {
        if(chosen&&(mark?mark===context.userKey:context.ownedByMe===true)){if(name)localStorage.setItem(nameKey,name);else localStorage.removeItem(nameKey);}
        else name=localStorage.getItem(nameKey)||'';
      } catch(_) {if(mark?mark!==context.userKey:context.ownedByMe!==true)name='';}
      if(name)return name;
      return presenceHidden||/@/.test(myName)?'':myName;
    }
    function ownUserName() {
      var chosen=own(USER_NAME);
      if(chosen&&context.userKey&&chosen.fields['dock-user']!==context.userKey)wiki.addTiddler(new $tw.Tiddler(chosen,{'dock-user':context.userKey}));
    }
    // For plugins that sign something. In $:/temp/, so it is never saved.
    function tellUserName() {
      var name=userName(),told=own('$:/temp/Forge/UserName');
      if(!told||told.fields.text!==name)wiki.addTiddler({title:'$:/temp/Forge/UserName',text:name});
    }
    // Others with the same wiki open, and newer versions on Drive. Only notices:
    // whether a save is allowed is still decided by the version check when saving.
    var others=[],newer=null,presenceHidden=context.presenceHidden===true,wroteAt=0,touchedDrafts=Object.create(null),
        wasEditing=false,wantNewest=false,asking=false,askAgain=false,askChecked=false,askedAt=0,checkedAt=0,askFailures=0,closedNotice='',presenceTab='',
        presenceBox=null,presenceList=null,presenceNames=null,presenceCount=null;
    function noteDrafts(changes) {
      var moved=false;
      Object.keys(changes).forEach(function(title){
        var fields=(wiki.getTiddler(title)||{}).fields;
        if(fields&&fields['draft.of']){if(!touchedDrafts[title]){moved=true;wantNewest=true;}touchedDrafts[title]=true;rememberDraft(title);}
        else if(touchedDrafts[title]){moved=true;if(!fields)allowed=Object.create(null);}
      });
      noteEditing();
      // Others must know which tiddler is taken. Answered from the cache, not from Drive.
      if(moved)askPresence(false);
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
      if(now&&!wasEditing){closedNotice='';drawPresence();askPresence(Date.now()-checkedAt>600000);}
      wasEditing=now;
    }
    // ---- Two versions of the wiki ----
    // Nothing here runs until Drive holds another version than this page. Then the newest
    // file is fetched once and compared, tiddler by tiddler, with the version this page
    // came from ("base") and with what has been changed here.
    var merging=false,held=null,heldTimer=null,wantMessage='',mergeTries=0,mergeProblem='',report=null,guards=Object.create(null),fileBase=null,savedHere=false,
        fileTitles=null,baseAt=Number(context.baseAt)||0,myName='',backupSent='',backupOnDrive=false,offer=null,importing=null;
    function server(name,payload,done,failed) {
      try {window.google.script.run.withSuccessHandler(done).withFailureHandler(failed||function(){})[name](Object.assign({session:context.session},payload));}
      catch(error) {if(failed)failed(error);}
    }
    function canMerge() {
      return Array.isArray(context.sourceTiddlerTitles)&&!!window.DOMParser&&typeof window.google.script.run.dockReadLatest==='function'&&wiki.getTiddlerText('$:/isEncrypted')!=='yes';
    }
    function own(title) {return wiki.tiddlerExists(title)?wiki.getTiddler(title):undefined;}
    function readStores(root) {
      var map=Object.create(null),found=0;
      Array.prototype.forEach.call(root.querySelectorAll('script.tiddlywiki-tiddler-store'),function(node){
        if(node.getAttribute('type')!=='application/json'||node.closest&&node.closest('noscript'))return;
        var data=JSON.parse(node.textContent);
        (Array.isArray(data)?data:[data]).forEach(function(fields){found++;map[fields.title]=new $tw.Tiddler(fields);});
      });
      if(!found)throw Error('No tiddlers');
      Object.keys(map).forEach(function(title){if(map[title].fields['draft.of'])delete map[title];});
      return map;
    }
    async function unpack(result) {
      if(result.encoding==='plain')return result.data;
      var raw=atob(result.data),bytes=new Uint8Array(raw.length);
      for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    }
    var LOOSE=['tags','list','caption','description','color','icon'];
    function changedFields(from,to) {
      var a=from.fields,b=to.fields;
      return Object.keys(Object.assign({},a,b)).filter(function(k){return k!=='modified'&&k!=='modifier'&&!sameValue(a[k],b[k]);});
    }
    // Both changed the same tiddler. {value, copy}: copy is what could not be joined.
    function joinTiddlers(base,mine,theirs) {
      if(sameContent(mine,theirs)||base&&mine&&sameContent(mine,base))return {value:theirs};
      // Each has chosen a user name. Nothing to put together afterwards.
      if(mine&&theirs&&mine.fields.title===USER_NAME)return {value:mine};
      if(base&&theirs&&sameContent(theirs,base))return {value:mine};
      // Deleted by one and changed by the other: the changed one is kept.
      if(!mine)return {value:theirs};
      if(!theirs)return {value:mine};
      if(mine.fields['plugin-type']||theirs.fields['plugin-type']) {
        var newerMine=$tw.utils.checkVersions(String(mine.fields.version||'0'),String(theirs.fields.version||'0'))&&mine.fields.version!==theirs.fields.version;
        return {value:newerMine?mine:theirs,plugin:true};
      }
      if(base) {
        var here=changedFields(base,mine),there=changedFields(base,theirs),common=here.filter(function(k){return there.indexOf(k)>=0;});
        var loose=function(list){return list.every(function(k){return LOOSE.indexOf(k)>=0;});};
        // One of them only moved tags and the like: both can be kept in one tiddler.
        // Text is never joined with other content fields, as they may depend on each other.
        if((loose(here)||loose(there))&&common.every(function(k){return k==='tags'||k==='list';})) {
          var fields={};
          here.forEach(function(k){
            if(common.indexOf(k)<0){fields[k]=mine.fields[k];return;}
            var was=base.fields[k]||[],now=mine.fields[k]||[];
            fields[k]=(theirs.fields[k]||[]).filter(function(x){return was.indexOf(x)<0||now.indexOf(x)>=0;});
            now.forEach(function(x){if(was.indexOf(x)<0&&fields[k].indexOf(x)<0)fields[k].push(x);});
          });
          return {value:new $tw.Tiddler(theirs,fields)};
        }
      }
      return {value:theirs,copy:mine};
    }
    function keepCopy(title,tiddler) {
      var now=new Date(),name=wiki.getTiddlerText('$:/status/UserName','').trim()||myName||String(context.account||'').split('@')[0]||t('min udgave');
      var start=title+' – '+name+' '+now.getDate()+'.'+(now.getMonth()+1)+'. '+('0'+now.getHours()).slice(-2)+'.'+('0'+now.getMinutes()).slice(-2),copy=start;
      for(var n=2;wiki.getTiddler(copy);n++)copy=start+' ('+n+')';
      // A copy of a system tiddler must not take effect beside the original.
      wiki.addTiddler(new $tw.Tiddler(tiddler,{title:copy},title.indexOf('$:/')===0?{tags:undefined,'module-type':undefined}:{}));
      return copy;
    }
    function draftFor(title) {
      var found=null;
      Object.keys(touchedDrafts).forEach(function(name){var d=own(name);if(d&&d.fields['draft.of']===title)found=name;});
      return found;
    }
    // Returns 'same', 'merged' or 'reload'. Everything from here is done in one go, so
    // whatever was typed while the file was on its way is included.
    // With ask, other people's changes are only listed ('ask'), and nothing is touched.
    function mergeVersion(version,ask) {
      var sha=version.sha,at=version.at,by=version.by;
      if(sha===baseSha){newer=null;baseAt=at;return 'same';}
      if(!version.theirs) {
        version.theirs=readStores(new DOMParser().parseFromString(version.html,'text/html'));delete version.html;
        Object.keys(version.theirs).forEach(function(title){if(isPassing(title,version.theirs[title],null))delete version.theirs[title];});
      }
      var theirs=version.theirs;
      if(!fileTitles){fileTitles=Object.create(null);context.sourceTiddlerTitles.forEach(function(title){fileTitles[title]=true;});}
      var core=own('$:/core'),theirCore=theirs['$:/core'];
      if(!core!==!theirCore||core&&core.fields.version!==theirCore.fields.version)return 'reload';
      var base=version.base||fileBase||(savedHere?persisted:readStores(document)),titles=Object.assign(Object.create(null),fileTitles);
      Object.keys(theirs).forEach(function(title){titles[title]=true;});
      var changed=[],gone=0;
      Object.keys(titles).forEach(function(title){
        if(isPassing(title,own(title),null)||inPack(title)&&!theirs[title])return;
        var was=fileTitles[title]?base[title]:undefined,now=theirs[title];
        if(now===undefined&&!was||now&&was&&sameContent(now,was))return;
        if(!now)gone++;
        changed.push(title);
      });
      // Another wiki has been put in the same file. That is not something to merge.
      if(gone>50&&gone>Object.keys(fileTitles).length*0.3)return 'reload';
      var next=Object.assign(Object.create(null),persisted),writes=[],open=Object.create(null),result={by:by||null,added:[],edited:[],deleted:[],both:[]};
      changed.forEach(function(title){
        var mine=own(title),before=persisted[title],now=theirs[title],joined=sameContent(mine,before)||!mine&&!before||inPack(title)?{value:now}:joinTiddlers(before,mine,now);
        if(now)next[title]=now;else delete next[title];
        if(draftFor(title))open[title]={base:guards[title]?guards[title].base:before,theirs:now,by:by};
        if(joined.value!==mine&&!sameContent(joined.value,mine)) {
          writes.push([title,joined.value]);
          if(!joined.copy)result[!joined.value?'deleted':mine?'edited':'added'].push(title);
        }
        if(joined.copy)result.both.push([title,joined.copy]);
      });
      if(ask&&presenceTab&&!(by&&by.self)) {
        var list=preview(result,theirs);
        if(list.total){version.base=base;version.list=list;version.editing=Object.keys(open).length>0;held=version;return 'ask';}
      }
      held=null;Object.assign(guards,open);
      // First the record of what Drive holds, then the wiki: the change listener
      // then sees that these are not edits to be saved.
      persisted=next;fileBase=theirs;savedHere=false;fileTitles=Object.create(null);
      Object.keys(theirs).forEach(function(title){fileTitles[title]=true;});
      baseSha=sha;baseAt=at;newer=null;
      writes.forEach(function(x){if(x[1]){observed[x[0]]=x[1];wiki.addTiddler(x[1]);}else{delete observed[x[0]];wiki.deleteTiddler(x[0]);}});
      result.both=result.both.map(function(x){return {title:x[0],copy:keepCopy(x[0],x[1])};});
      result.editing=Object.keys(guards);
      rebuildDirty();
      // The comments plugin itself tells about new messages.
      if(commentsState()==='on'&&!commentsHidden)result.added=result.added.filter(function(title){return !isMessage(title);});
      if(result.added.length+result.edited.length+result.deleted.length+result.both.length){report=result;closedNotice='';var shown=report;if(!result.both.length)setTimeout(function(){if(report===shown){report=null;drawPresence();}},20000);}
      return 'merged';
    }
    // A draft that was open while somebody else's version of the same tiddler came in.
    // When it is finished, that version must not disappear beneath it.
    function settleDrafts() {
      Object.keys(guards).forEach(function(title){
        if(draftFor(title))return;
        var guard=guards[title],mine=own(title);delete guards[title];
        if(sameContent(mine,guard.theirs)||!mine&&!guard.theirs)return;
        var joined=joinTiddlers(guard.base,mine,guard.theirs);
        if(joined.value&&!sameContent(joined.value,mine))wiki.addTiddler(new $tw.Tiddler(joined.value));
        if(joined.copy){report={by:guard.by||null,added:[],edited:[],deleted:[],both:[{title:title,copy:keepCopy(title,joined.copy)}],editing:[]};closedNotice='';drawPresence();}
      });
    }
    // ---- Other people's changes are shown before they are fetched ----
    // `held` is a version from Drive that is waiting for an answer. Until then the wiki is
    // as it was, and nothing is saved, as that would overwrite what the others did.
    // One's own changes from another device, and new messages, come in without asking.
    function preview(result,theirs) {
      var list={added:[],edited:[],deleted:[],both:result.both.map(function(x){return x[0];}),messages:0};
      ['added','edited','deleted'].forEach(function(kind){result[kind].forEach(function(title){
        var now=theirs[title];
        if(now&&now.fields.role==='comment'||isMessage(title)){if(kind==='added')list.messages++;}
        else if(title!==USER_NAME)list[kind].push(title);
      });});
      list.total=list.added.length+list.edited.length+list.deleted.length+list.both.length;
      return list;
    }
    function heldIsNewest() {return !!held&&(!newer||newer.sha===held.sha);}
    function showHeld() {
      if(!held)return;
      if(!heldIsNewest()&&fetchLatest())return;
      held.declined='';renderStatus();drawPresence();
    }
    function answerHeld() {
      if(!held||merging||busy)return;
      var version=held;held=null;
      try{afterFetch(mergeVersion(version,false));}catch(error){fetchFailed(error);}
      askPresence(false); // Somebody may have saved again meanwhile.
    }
    function declineHeld() {
      held.declined=hasContentChanges()?'dirty':'clean';wantMessage='';reloadWanted=false;
      if(hasContentChanges())backupToDrive();
      renderStatus();
    }
    // Something here is ready to be saved. Returns false when it can go on after all.
    function keepHolding() {
      // Saved by oneself elsewhere, so the others' changes were accepted there.
      if(newer&&newer.self&&newer.sha!==held.sha){held=null;return false;}
      due=false;
      if(held.declined==='clean')held.declined='';
      if(!held.declined) {
        var outcome=mergeVersion(held,true);
        if(outcome!=='ask'){afterFetch(outcome);return true;}
      }
      backupHeld();renderStatus();drawPresence();
      return true;
    }
    // Nobody may see the question before the computer is closed.
    function backupHeld() {
      if(heldTimer===null)heldTimer=setTimeout(function(){heldTimer=null;if(held&&hasContentChanges())backupToDrive();},30000);
    }
    function downloadOwn() {
      var saver=($tw.saverHandler.savers||[]).filter(function(x){return x.info&&x.info.name==='download';})[0];
      if(saver)saver.save(currentHtml(),'save',function(){},{variables:{}});
    }
    function afterFetch(outcome) {
      merging=false;if(clockTimer!==null&&!busy){clearInterval(clockTimer);clockTimer=null;}
      if(outcome==='ask') {
        blocked=false;lastFailure='';mergeProblem='';mergeTries=0;due=false;cancelRetry();
        if(hasContentChanges())backupHeld();
        renderStatus();drawPresence();
        return;
      }
      held=null;
      if(outcome==='reload') {
        mergeProblem='reload';
        if(hasContentChanges()){blocked=true;lastFailure=t("Wikien er lavet om og skal genindlæses, før dine rettelser kan komme med.");backupToDrive();}
        else newer=newer||{sha:'reload',name:''};
      } else {
        blocked=false;lastFailure='';mergeProblem='';
        if(hasContentChanges()){due=true;editSeq+=1;}
        else {cancelIdle();clearNativeDirtyWhenClean();}
      }
      renderStatus();drawPresence();
      if(wantMessage){var message=wantMessage;wantMessage='';setTimeout(function(){showMessage(message);},50);}
      if(due)flush();
      if(reloadWanted&&reloadTimer===null)reloadWhenSaved();
    }
    function fetchFailed(error) {
      merging=false;wantMessage='';
      if(hasContentChanges())retryAfterFailure(t(String(error&&error.message||error)));else{lastFailure='';renderStatus();}
      drawPresence();
    }
    function fetchLatest() {
      if(merging||busy||!canMerge())return false;
      if(heldIsNewest()){held.declined='';renderStatus();drawPresence();return true;}
      merging=true;renderStatus();startClock();
      server('dockReadLatest',{plain:!window.DecompressionStream},function(result){
        unpack(result).then(function(html){held=null;afterFetch(mergeVersion({html:html,sha:result.sha,at:Number(result.at)||Date.now(),by:result.by},true));}).catch(fetchFailed);
      },fetchFailed);
      return true;
    }
    // Optional integration for trusted wiki plugins. Uses the same merge path
    // as the TiddlyDock Fetch changes button; no new API or permissions.
    window.addEventListener('forge:request-sync',function(event){
      if(!event.cancelable||blocked||mergeProblem||!canMerge())return;
      if(fetchLatest())event.preventDefault();
    });
    // ---- Changes that could not be saved ----
    function unsaved() {
      var list=Object.create(null),deleted=[];
      Object.keys(dirty).forEach(function(title){var x=own(title);if(x)list[title]=x.getFieldStrings();else deleted.push(title);});
      Object.keys(touchedDrafts).forEach(function(name){
        var d=own(name);if(!d||!d.fields['draft.of'])return;
        var fields=d.getFieldStrings(),title=fields['draft.title']||fields['draft.of'];
        delete fields['draft.of'];delete fields['draft.title'];fields.title=title;
        if(!sameContent(new $tw.Tiddler(fields),own(title)||new $tw.Tiddler({title:title,text:''})))list[title]=fields;
      });
      return {at:Date.now(),tiddlers:Object.keys(list).map(function(title){return list[title];}),deleted:deleted};
    }
    function backupToDrive() {
      if(!context.canEdit||!presenceTab||typeof window.google.script.run.dockSaveBackup!=='function')return;
      var data=unsaved(),text=JSON.stringify([data.tiddlers,data.deleted]);
      if(!data.tiddlers.length&&!data.deleted.length||text===backupSent)return;
      backupSent=text;
      server('dockSaveBackup',{tab:presenceTab,name:context.name,label:t('ikke gemte rettelser'),data:JSON.stringify(data)},function(){backupOnDrive=true;renderStatus();},function(){backupSent='';});
    }
    function dropBackup(tab) {server('dockDropBackup',{tab:tab},function(){});}
    var localKey='tiddlydock:unsaved:'+context.account+':'+context.fileId+':';
    function findOffers() {
      offer=null;if(!context.canEdit)return;
      var seen={};
      try {
        for(var i=localStorage.length-1;i>=0;i--) {
          var key=localStorage.key(i);if(!key||key.indexOf(localKey)!==0)continue;
          var data=null;try{data=JSON.parse(localStorage.getItem(key));}catch(_){}
          var left=data&&remaining(data);
          if(!left||!left.count||Date.now()-data.at>30*86400000){localStorage.removeItem(key);continue;}
          seen[key.slice(localKey.length)]=true;
          if(!offer||data.at>offer.at)offer={at:data.at,count:left.count,data:left,key:key,tab:key.slice(localKey.length)};
        }
      } catch(_) {}
      (context.backups||[]).forEach(function(x){if(seen[x.tab]){if(offer&&offer.tab===x.tab)offer.drive=true;}else if(!offer)offer={at:x.at,count:x.count,tab:x.tab,drive:true};});
    }
    // Only what the wiki does not already hold.
    function remaining(data) {
      var tiddlers=(data.tiddlers||[]).filter(function(f){return f&&f.title&&!sameContent(new $tw.Tiddler(f),own(f.title));}),
          deleted=(data.deleted||[]).filter(function(title){return !!own(title);});
      return {tiddlers:tiddlers,deleted:deleted,count:tiddlers.length+deleted.length};
    }
    function dropOffer() {
      var x=offer||importing;offer=importing=null;if(!x)return;
      try{if(x.key)localStorage.removeItem(x.key);}catch(_){}
      if(x.drive){dropBackup(x.tab);context.backups=(context.backups||[]).filter(function(y){return y.tab!==x.tab;});}
      findOffers();drawPresence();
    }
    function openOffer() {
      var x=offer;if(!x)return;
      function show(data) {
        if(!data.count){dropOffer();return;}
        x.data=data;importing=x;offer=null;
        if(data.tiddlers.length) {
          var pack={};data.tiddlers.forEach(function(f){pack[f.title]=f;});
          wiki.addTiddler(new $tw.Tiddler({title:'$:/Import',type:'application/json','plugin-type':'import',status:'pending',text:JSON.stringify({tiddlers:pack})}));
          openTiddlers(['$:/Import']);
        }
        drawPresence();
      }
      if(x.data)show(x.data);
      else server('dockReadBackup',{tab:x.tab},function(result){try{show(remaining(JSON.parse(result.data)));}catch(_){dropOffer();}},function(){});
    }
    function openTiddlers(titles) {
      var story=wiki.getTiddlerList('$:/StoryList').filter(function(title){return titles.indexOf(title)<0;});
      wiki.addTiddler(new $tw.Tiddler({title:'$:/StoryList'},own('$:/StoryList'),{list:titles.concat(story)}));
      var history=wiki.getTiddlerData('$:/HistoryList',[]);
      wiki.setTiddlerData('$:/HistoryList',(Array.isArray(history)?history:[]).concat({title:titles[0]}),{'current-tiddler':titles[0]});
    }
    function startBackup() {
      findOffers();
      window.addEventListener('pagehide',function(){
        if(!context.canEdit||!presenceTab)return;
        var data=unsaved();
        try{if(data.tiddlers.length||data.deleted.length)localStorage.setItem(localKey+presenceTab,JSON.stringify(data));}catch(_){}
      });
      window.addEventListener('pageshow',function(event){if(event&&event.persisted)try{localStorage.removeItem(localKey+presenceTab);}catch(_){}});
    }
    // ---- The same tiddler open for editing in two places ----
    var allowed=Object.create(null),lockBox=null;
    function openTitles() {
      var list=[];
      Object.keys(touchedDrafts).forEach(function(name){var d=own(name);if(d&&d.fields['draft.of']&&own(d.fields['draft.of']))list.push(String(d.fields['draft.of']));});
      return list;
    }
    function drawLock() {
      var found=null;
      if(context.canEdit)openTitles().forEach(function(title){others.forEach(function(x){
        if(!found&&!allowed[title]&&(x.titles||[]).some(function(y){return y.first&&y.title===title.slice(0,100);}))found={title:title,who:x};
      });});
      if(!found){if(lockBox){document.body.removeChild(lockBox);lockBox=null;}return;}
      if(lockBox)return;
      lockBox=part(document.body,'div','','position:fixed;inset:0;z-index:2147483642;display:flex;align-items:center;justify-content:center;padding:16px;background:#1238;font:15px/1.5 system-ui,sans-serif');
      lockBox.id='tiddlydock-lock';
      var card=part(lockBox,'div','','box-sizing:border-box;max-width:440px;width:100%;padding:20px;border-radius:14px;background:#fff;color:#183d4c;box-shadow:0 8px 30px #0005;overflow-wrap:anywhere');
      card.setAttribute('role','alertdialog');card.setAttribute('aria-modal','true');
      var line=part(card,'p','','margin:0 0 8px;font-weight:600'),text=fill('{navn} er allerede ved at redigere »{titel}«.',nameOf(found.who),found.title),who=nameOf(found.who);
      if(found.who.name&&!found.who.self&&text.indexOf(who)===0){personName(line,found.who,'color:inherit;text-decoration:underline');part(line,'span',text.slice(who.length));}
      else line.textContent=text;
      part(card,'p',t('Redigerer du alligevel, bliver begge udgaver gemt, men I skal selv samle dem bagefter.'),'margin:0 0 14px');
      var row=part(card,'div','','display:flex;gap:8px;flex-wrap:wrap'),look='min-height:44px;padding:9px 15px;border-radius:9px;font:15px/1.4 system-ui,sans-serif;cursor:pointer;';
      var leave=part(row,'button',t('Luk min redigering'),look+'background:#184450;color:#fff;border:1px solid #184450'),stay=part(row,'button',t('Redigér alligevel'),look+'background:#fff;color:#184450;border:1px solid #9bb8b0');
      leave.type=stay.type='button';
      leave.onclick=function(){
        var name=draftFor(found.title),d=name&&own(name),original=own(found.title);
        if(d&&original&&(d.fields.text||'')!==(original.fields.text||'')&&!window.confirm(t('Du har allerede skrevet noget i kladden. Vil du kassere det?')))return;
        if(name) {
          var story=wiki.getTiddlerList('$:/StoryList').map(function(x){return x===name?found.title:x;}).filter(function(x,i,all){return all.indexOf(x)===i;});
          wiki.addTiddler(new $tw.Tiddler({title:'$:/StoryList'},own('$:/StoryList'),{list:story}));wiki.deleteTiddler(name);
        }
        drawLock();
      };
      stay.onclick=function(){allowed[found.title]=true;drawLock();};
      leave.focus();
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
          if(!busy&&!merging&&asked===baseSha&&(blocked||!lastFailure))newer=result&&result.newer||null;
          myName=result&&result.me||myName;tellUserName();
          // Starting to edit: begin with the newest version.
          if(wantNewest&&newer&&!blocked&&!heldIsNewest())fetchLatest();
          wantNewest=false;
          drawPresence();done();
        }).withFailureHandler(function(){askFailures++;done();}).dockPresence({session:context.session,tab:presenceTab,baseSha:asked,
          check:!!check,baseAt:baseAt,editing:!!editing,title:editing?editing.title:'',titles:context.canEdit?openTitles():[],hidden:presenceHidden});
      } catch(error) {askFailures++;done();}
    }
    function fill(text,who,title) {return t(text).replace('{navn}',function(){return who;}).replace('{titel}',function(){return title;});}
    function nameOf(person) {return person.self?t('Du selv i en anden fane eller på en anden enhed'):person.person||person.name||t('En anden bruger');}
    function listed(titles) {
      return titles.slice(0,40).map(function(title){return isMessage(title)?t('besked til »{titel}«').replace('{titel}',function(){return messageTarget(title);}):title;}).join(', ')+(titles.length>40?' …':'');
    }
    function presenceNotice() {
      if(held&&!held.declined) {
        var found=held.list,from=held.by&&held.by.name?held.by:null,rows=[];
        [['edited','Rettet: '],['added','Nye: '],['deleted','Slettet: ']].forEach(function(x){if(found[x[0]].length)rows.push(t(x[1])+listed(found[x[0]]));});
        if(found.both.length)rows.push(t('Rettet af jer begge: ')+listed(found.both)+'. '+t('Begge udgaver bliver gemt.'));
        if(held.editing)rows.push(t('Den anden har også rettet den tiddler, du er i gang med. Din udgave bliver gemt ved siden af, hvis de ikke kan samles.'));
        if(found.messages)rows.push(t('Nye beskeder: ')+found.messages);
        var what=from?fill(found.total===1?'{navn} har gemt en nyere udgave: 1 ændring.':'{navn} har gemt en nyere udgave: {antal} ændringer.',nameOf(from),''):t(found.total===1?'Der er en nyere udgave på Drev: 1 ændring.':'Der er en nyere udgave på Drev: {antal} ændringer.');
        return {key:'held '+held.sha,who:from,strong:true,close:'Ikke nu',text:what.replace('{antal}',found.total),lines:rows,
          foot:hasContentChanges()&&context.canEdit?t('Dine egne ændringer bliver gemt på Drev, når du har hentet disse.'):'',
          done:declineHeld,action:{text:'Hent ind',run:answerHeld},second:{text:'Download min kopi',run:downloadOwn}};
      }
      if(report) {
        var total=report.added.length+report.edited.length+report.deleted.length,by=report.by&&(report.by.self||report.by.name)?report.by:null,lines=[];
        if(report.both.length)lines.push(t('Rettet af jer begge. Den andens udgave står i wikien, og din ligger ved siden af:')+' '+report.both.map(function(x){return '»'+x.copy+'«';}).join(', '));
        if(report.editing&&report.editing.length)lines.push(t('Den anden har også rettet den tiddler, du er i gang med. Din udgave bliver gemt ved siden af, hvis de ikke kan samles.'));
        [['edited','Rettet: '],['added','Nye: '],['deleted','Slettet: ']].forEach(function(x){if(report[x[0]].length)lines.push(t(x[1])+listed(report[x[0]]));});
        var head=!total?t('I har rettet den samme tiddler.'):by?fill(total===1?'Hentede 1 rettelse fra {navn}.':'Hentede {antal} rettelser fra {navn}.',by.self?t('dig selv et andet sted'):nameOf(by),'').replace('{antal}',total):t(total===1?'Hentede 1 rettelse fra Drev.':'Hentede {antal} rettelser fra Drev.').replace('{antal}',total);
        var both=report.both;
        return {key:'report'+baseSha+both.length,who:by,strong:both.length>0,close:'Luk',text:head,lines:lines,done:function(){report=null;},
          action:both.length?{text:'Vis begge',run:function(){var list=[];both.forEach(function(x){list.push(x.title,x.copy);});report=null;openTiddlers(list);drawPresence();}}:null};
      }
      if(importing&&importing.data.deleted.length)return {key:'deleted'+importing.at,close:'Luk',strong:true,text:t('Du havde også slettet disse. De er her stadig:'),lines:[importing.data.deleted.join(', ')],done:function(){if(!importing.data.tiddlers.length)dropOffer();else importing.data.deleted=[];}};
      if(offer) {
        var at=new Date(offer.at),when=at.getDate()+'.'+(at.getMonth()+1)+'. '+('0'+at.getHours()).slice(-2)+'.'+('0'+at.getMinutes()).slice(-2);
        return {key:'offer'+offer.at,strong:true,close:'Kassér',text:t(offer.count===1?'1 rettelse fra {tid} kom ikke med sidst.':'{antal} rettelser fra {tid} kom ikke med sidst.').replace('{antal}',offer.count).replace('{tid}',when),
          done:function(){dropOffer();return true;},action:{text:'Se og hent ind',run:openOffer}};
      }
      // With a draft open the changes come in by themselves when it is finished.
      if(newer&&!(held&&heldIsNewest())&&!(merging||canMerge()&&!mergeProblem&&Object.keys(touchedDrafts).some(own))) {
        var letters=waitingMessages(),last=letters[letters.length-1],first=last?(letters.length>1?t('{antal} nye beskeder, senest til »{titel}«.').replace('{antal}',letters.length).replace('{titel}',function(){return last.to;}):last.by?fill('{navn} har skrevet en besked til »{titel}«.',last.by,last.to):fill('Der er en ny besked til »{titel}«.','',last.to)):newer.self||newer.name?fill('{navn} har gemt en nyere udgave af wikien.',nameOf(newer),''):t('Der er gemt en nyere udgave af wikien på Drev.'),join=canMerge()&&!mergeProblem&&!blocked;
        return {key:'newer '+newer.sha,who:last?null:newer,strong:true,close:'Luk',text:last&&join?first:first+' '+t(join?'Du kan hente rettelserne ind uden at genindlæse.':!context.canEdit?'Genindlæs siden for at se den.':
          hasUnsaved()?'Dine rettelser her kan ikke gemmes oven i den. Hent din egen kopi med Gem-knappen, før du genindlæser.':'Genindlæs siden, før du redigerer.'),
          action:join?last?{text:'Vis',run:function(){wantMessage=last.id;if(!fetchLatest())wantMessage='';}}:{text:newer.self?'Hent ind':'Se ændringer',run:fetchLatest}:{text:'Genindlæs',reload:true}};
      }
      var writer=others.filter(function(x){return x.editing;})[0];
      if(!writer||!context.canEdit)return null;
      return {key:'editing '+writer.name+writer.self,who:writer,close:canMerge()?'Luk':'Jeg læser bare',
        text:fill(writer.title?'{navn} redigerer »{titel}« lige nu.':'{navn} redigerer wikien lige nu.',nameOf(writer),writer.title)+' '+
          t(canMerge()?'Rettelser i hver jeres tiddlere bliver flettet.':writer.self?'Gør det færdigt der først. Ellers kan nogle af dine rettelser måske ikke gemmes.':'Overvej kun at læse, til den anden er færdig. Ellers risikerer I, at den enes rettelser ikke kan gemmes.')};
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
      drawLock();
      var notice=presenceNotice();
      if(notice&&notice.key===closedNotice)notice=null;
      if(!notice){if(presenceBox)presenceBox.style.display='none';}
      else {
        if(!presenceBox){presenceBox=document.createElement('div');presenceBox.id='tiddlydock-presence';presenceBox.setAttribute('role','status');document.body.appendChild(presenceBox);}
        // Drawn again only when it says something else, so a button keeps its focus.
        var shown=notice.key+notice.text+(notice.lines||[]).join('|')+(notice.foot||'');
        if(presenceBox.getAttribute('data-shown')!==shown) {
          presenceBox.setAttribute('data-shown',shown);presenceBox.textContent='';
          presenceBox.style.cssText='position:fixed;right:12px;box-sizing:border-box;max-width:min(370px,calc(100vw - 24px));z-index:2147483640;padding:11px 13px;border-radius:10px;'+
            'font:14px/1.45 system-ui,sans-serif;box-shadow:0 4px 16px #0003;border:1px solid '+(notice.strong?'#dec37a;background:#fff8e8;color:#633c00':'#b9cdd6;background:#f3f8fb;color:#183d4c');
          var words=part(presenceBox,'div','','overflow-wrap:anywhere'),who=notice.who?nameOf(notice.who):'',place=who&&notice.who.name&&!notice.who.self?notice.text.indexOf(who):-1;
          if(place>=0) {
            if(place)part(words,'span',notice.text.slice(0,place));
            personName(words,notice.who,'color:inherit;font-weight:600;text-decoration:underline');
          }
          part(words,'span',place>=0?notice.text.slice(place+who.length):notice.text);
          if(notice.lines&&notice.lines.length) {
            var details=part(presenceBox,'div','','max-height:112px;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere;margin-top:5px;font-size:13px');
            notice.lines.forEach(function(line){part(details,'div',line);});
          }
          if(notice.foot)part(presenceBox,'div',notice.foot,'margin-top:5px;font-size:13px');
          var row=part(presenceBox,'div','','display:flex;gap:'+(notice.second?6:8)+'px;margin-top:8px;flex-wrap:wrap'),look='box-sizing:border-box;min-height:36px;padding:7px '+(notice.second?11:13)+'px;border-radius:8px;font:14px/1.45 system-ui,sans-serif;text-decoration:none;cursor:pointer;';
          if(notice.action) {
            var act=part(row,notice.action.reload?'a':'button',t(notice.action.text),look+'background:#184450;color:#fff;border:1px solid #184450');
            if(notice.action.reload) {
              act.href=wikiUrl;act.target='_top';
              act.onclick=function(event){
                var draft=false;Object.keys(touchedDrafts).forEach(function(name){if(wiki.getTiddler(name))draft=true;});
                if((draft||hasUnsaved())&&!window.confirm(t('Der er rettelser, som ikke er gemt i wikien endnu. De forsvinder. Vil du genindlæse alligevel?')))event.preventDefault();
              };
            } else {act.type='button';act.onclick=function(){notice.action.run();};}
          }
          if(notice.second) {
            var other=part(row,'button',t(notice.second.text),look+'background:#fff;color:#184450;border:1px solid #9bb8b0');
            other.type='button';other.onclick=function(){notice.second.run();};
          }
          var close=part(row,'button',t(notice.close),look+'background:#fff;color:#184450;border:1px solid #9bb8b0');
          close.type='button';close.onclick=function(){
            if(notice.close==='Kassér'&&!window.confirm(t('Vil du kassere de rettelser, der ikke kom med?')))return;
            if(notice.done)notice.done();else closedNotice=notice.key;
            drawPresence();
          };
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
        presenceHidden=!box.checked;tellUserName();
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
      checkedAt=Date.now();startBackup();
      drawPresence();askPresence(false);
      setInterval(function(){
        noteEditing();
        if(document.hidden&&!wasEditing)return;
        var wait=(others.length&&!document.hidden?30000:60000)*Math.pow(2,Math.min(4,askFailures));
        if(Date.now()-askedAt>=wait)askPresence(Date.now()-checkedAt>1800000);
      },10000);
      document.addEventListener('visibilitychange',function(){if(!document.hidden&&Date.now()-askedAt>15000)askPresence(Date.now()-checkedAt>600000);});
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
      if(held){held.declined='';renderStatus();drawPresence();return;} // Goes on when the question is answered.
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
    tellUserName();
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


