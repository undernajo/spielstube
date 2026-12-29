// Browserprüfung ohne Netzwerk: die Fragewand wird beim Verbindungswechsel neu gezeichnet.
const assert = require("node:assert/strict");
const path = require("node:path");
module.exports = async function checkWandFocus(page) {
  await page.setContent('<div id="app"></div>');
  for (const p of ["eingabe.js","ansicht/fragewand.js"]) await page.addScriptTag({path:path.join(__dirname,"../js",p)});
  await page.evaluate(() => {
    const app=document.querySelector("#app"), empty=()=>"", sent=[];
    window.S10AI={controls:()=>({check:empty,bind:empty})};
    const st={round:0,turns:2,step:"answer",seats:["a","b"],cats:[{ico:"?",name:"Test"}],pts:[10],board:[[null]],chooser:"a",cur:{k:0,r:0,by:"a",t:"Erste Frage?",pts:10},score:{a:0,b:0}};
    const ctx={app,myId:"a",PLAYER_COLORS:["red","blue"],esc:String,send:m=>sent.push(m),headBrandHtml:empty,topActionsHtml:empty,statusBarHtml:empty,view:{phase:"wand",code:"TEST",wand:st,players:st.seats.map(id=>({id,name:id,connected:true}))}};
    const {renderWand}=window.S10Views[0](ctx);
    renderWand(); window.sent=sent;
    window.disconnect=()=>{ctx.view.players[1].connected=false;renderWand();};
    window.newQuestion=()=>{st.round++;st.cur.t="Zweite Frage?";renderWand();};
  });
  assert.equal(await page.evaluate(()=>document.activeElement.id),"fw-in");
  await page.keyboard.type("Bzen"); await page.keyboard.press("Home"); await page.keyboard.press("ArrowRight");
  await page.evaluate(()=>window.disconnect());
  assert.equal(await page.evaluate(()=>document.activeElement.id),"fw-in");
  assert.equal(await page.evaluate(()=>document.activeElement.selectionStart),1);
  await page.keyboard.type("o"); await page.keyboard.press("Enter");
  assert.deepEqual(await page.evaluate(()=>window.sent),[{type:"fwAnswer",text:"Bozen"}]);
  await page.evaluate(()=>window.newQuestion());
  assert.equal(await page.evaluate(()=>document.activeElement.id),"fw-in");
  assert.equal(await page.evaluate(()=>document.activeElement.value),"");
};
