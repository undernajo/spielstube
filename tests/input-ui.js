const assert = require("node:assert/strict");
require("../js/eingabe.js");
const I = globalThis.S10Input;
const doc = { activeElement:null };
const field = key => ({ ownerDocument:doc, dataset:{inputKey:key}, value:"", disabled:false, selectionStart:0, selectionEnd:0, selectionDirection:"none",
  focus() { doc.activeElement=this; }, setSelectionRange(start,end,direction) { Object.assign(this,{selectionStart:start,selectionEnd:end,selectionDirection:direction}); } });
const old=field("frage-1"); old.value="Bzen"; old.focus(); old.setSelectionRange(1,1,"none");
const snap=I.snapshot(old), update=field("frage-1");
assert.ok(I.restore(update,snap,{autofocus:true}));
assert.equal(doc.activeElement,update); assert.equal(update.value,"Bzen"); assert.equal(update.selectionStart,1);
doc.activeElement=null;
const notFocused=I.snapshot(update), redraw=field("frage-1");
I.restore(redraw,notFocused,{autofocus:true}); assert.equal(doc.activeElement,null); assert.equal(redraw.value,"Bzen");
const next=field("frage-2"); I.restore(next,snap,{autofocus:true}); assert.equal(next.value,""); assert.equal(doc.activeElement,next);
old.disabled=true;
const disabled=field("frage-1"); I.restore(disabled,I.snapshot(old),{autofocus:true,disabled:true}); assert.ok(disabled.disabled);
console.log("✓ Antworten, Cursor, Fokus und Abgabestatus bleiben nur in derselben Frage erhalten");
