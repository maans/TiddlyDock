const {test}=require('node:test'),assert=require('node:assert/strict'),create=require('../../src/media/page/DockMenu.js');
test('needs TiddlyDock\'s own menu; adds nothing to a page without it',()=>{
 const doc={getElementById:()=>null,createElement(){throw Error('must not draw');}};
 assert.throws(()=>create({document:doc}),/menu not found/);
});
