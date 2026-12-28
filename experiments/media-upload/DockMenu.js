/* Media entries in TiddlyDock's existing menu, in the style of "Filer". Adds a
 * number on the TiddlyDock button and one small message beside it, nothing else. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.createDockMenuPrototype=factory;
})(typeof globalThis==='undefined'?this:globalThis,function create(opts){
 'use strict';
 const {document:doc=document,closeLabel=()=>'Luk',cancelLabel=()=>'Afbryd'}=opts||{};
 const bar=doc.getElementById('tiddlydock-toolbar'),panel=doc.getElementById('tiddlydock-toolbar-content'),toggle=bar&&bar.querySelector('button[aria-controls]');
 if(!bar||!panel||!toggle)throw Error('TiddlyDock menu not found');
 const add=(parent,tag,cls,text)=>{const e=doc.createElement(tag);e.className=cls;if(text)e.textContent=text;parent.append(e);return e;};
 const button=(parent,cls,text,run)=>{const b=add(parent,'button',cls,text);b.type='button';b.onclick=run;return b;};
 add(doc.head,'style','').textContent=`
 #tiddlydock-toolbar .dock-media{display:flex;flex-direction:column;border-top:1px solid #e3ebe8;margin:4px -5px 0;padding-top:4px}
 #tiddlydock-toolbar .dock-media:empty{display:none}
 #tiddlydock-toolbar .dock-item{display:block;box-sizing:border-box;width:100%;min-height:36px;margin:0;padding:6px 5px;border:0;border-radius:8px;background:none;color:#184450;font:inherit;text-align:left;cursor:pointer}
 #tiddlydock-toolbar .dock-item:hover{background:#eef5f2}
 #tiddlydock-toolbar .dock-item:disabled{opacity:.5;cursor:default}
 #tiddlydock-toolbar .dock-strong{background:#fff3d6;color:#5a3a00}
 #tiddlydock-toolbar .dock-strong:hover{background:#ffeabb}
 #tiddlydock-toolbar .dock-detail{display:block;max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:#55706a}
 #tiddlydock-toolbar .dock-strong .dock-detail{color:#6d4d10}
 #tiddlydock-toolbar .dock-side{align-self:flex-start;min-height:28px;margin:0 0 2px 5px;padding:2px 0;border:0;background:none;color:#184450;font:11px system-ui;text-decoration:underline;cursor:pointer}
 #tiddlydock-toolbar .dock-count{position:absolute;top:-4px;left:32px;min-width:18px;height:18px;box-sizing:border-box;padding:0 5px;border-radius:9px;background:#b45309;color:#fff;font:600 11px/18px system-ui;text-align:center;pointer-events:none}
 #tiddlydock-toolbar .dock-notice{position:absolute;top:4px;left:54px;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:max-content;max-width:min(420px,calc(100vw - 78px));padding:7px 10px;border:1px solid #d5e0dc;border-radius:10px;background:#fff;box-shadow:0 2px 6px #163c331f;font:12px/1.4 system-ui;color:#183d39}
 #tiddlydock-toolbar .dock-notice span{overflow-wrap:anywhere}
 #tiddlydock-toolbar .dock-notice.dock-error{background:#fff0ed;border-color:#e5a89e;color:#842014}
 #tiddlydock-toolbar .dock-notice button{flex:none;min-height:28px;padding:2px 4px;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;cursor:pointer}
 `;
 const section=add(panel,'div','dock-media');
 let count=null,note=null,timer=null;
 function show(items,badge){
  const focused=section.contains(doc.activeElement)?doc.activeElement.dataset.dock:null;
  section.replaceChildren();
  for(const x of items){
   const b=button(section,'dock-item'+(x.strong?' dock-strong':''),x.label,x.run);b.dataset.dock=x.id;b.disabled=!!x.disabled;
   if(x.detail)add(b,'span','dock-detail',x.detail);
   if(x.side)button(section,'dock-side',x.side.label,x.side.run).dataset.dock=x.id+'-side';
   if(focused===x.id)b.focus();
  }
  if(!badge){count?.remove();count=null;toggle.removeAttribute('aria-describedby');return;}
  if(!count){count=add(bar,'span','dock-count');count.id='tiddlydock-media-count';toggle.setAttribute('aria-describedby',count.id);}
  count.textContent=badge.count>99?'99+':String(badge.count);count.setAttribute('aria-label',badge.label);count.setAttribute('role','img');count.title=badge.label;
 }
 // null removes it. Errors stay until closed; other results fade by themselves.
 function notice(x){
  clearTimeout(timer);
  if(!x){note?.remove();note=null;return;}
  if(!note||!note.isConnected){note=add(bar,'div','');add(note,'span','').setAttribute('role','status');}
  note.className='dock-notice'+(x.error?' dock-error':'');
  note.firstChild.textContent=x.text;
  const want=x.cancel?'cancel':x.busy?'':'close',old=note.querySelector('button');
  if(old&&old.dataset.dock!==want)old.remove();
  if(want&&!note.querySelector('button'))button(note,'',want==='cancel'?cancelLabel():closeLabel(),()=>{}).dataset.dock=want;
  const b=note.querySelector('button');if(b)b.onclick=want==='cancel'?x.cancel:()=>notice(null);
  if(!x.busy&&!x.error)timer=setTimeout(()=>notice(null),6000);
 }
 return Object.freeze({show,notice,close(){if(toggle.getAttribute('aria-expanded')==='true')toggle.click();}});
});
