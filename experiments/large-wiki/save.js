// Runs before TiddlyDock's own script in an opened large wiki, which takes this
// function and removes it from window straight away.
const context=window.__TIDDLYDOCK_CONTEXT__;
const large=require('./LargeWikiClient')({rpc:require('./rpc')(context.session),upload:require('../media-upload/DirectDrive').upload,tools:require('wiki-tools'),origin:location.origin});
window.__DOCK_LARGE_SAVE__=large.save;
