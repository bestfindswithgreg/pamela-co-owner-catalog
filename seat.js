/* Thinking seat for Magic City Melting Pot apps (Dec 11, 2026).
   $0 in-house: rule-based reasoning over live app data in the page.
   No API key or secret ships in this file. Live-model bridge design:
   see SEAT-BRIDGE.md in the repo — Oracle seat endpoint, JWT-gated. */
(function(){
"use strict";
const cfg=window.SEAT_CONFIG||{name:"Seat",role:"helper"};
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;");
const d2=n=>"$"+Number(n).toFixed(2);
const money=c=>c==null?"—":d2(c/100);
// Channel templates: market-bear base + channel fees + $3 handling separate.
const CHANNELS=[
 {name:"Store",pct:0.029,fixed:0.30,note:"Stripe 2.9% + $0.30 where card payment is used; pickup or calculated shipping"},
 {name:"Shopify",pct:0.029,fixed:0.30,approx:true,note:"exact payment rate unverified; example uses Stripe figure"},
 {name:"Minicart",pct:0.029,fixed:0.30,approx:true,note:"exact payment rate unverified; example uses Stripe figure"},
 {name:"Facebook Marketplace",pct:0,fixed:0,note:"no seller fee; local pickup in this template"},
 {name:"eBay",pct:0.136,fixed:0.40,handlingField:3,note:"13.6% + $0.40; $3 handling in the Handling Cost field, buyer pays on top; buyer-paid calculated postage"},
 {name:"Mercari",pct:0.10,fixed:0,note:"10%; buyer-paid calculated postage"},
 {name:"Depop",pct:0.033,fixed:0.45,note:"0% seller + 3.3% + $0.45 payment; buyer-paid calculated postage"},
 {name:"TikTok Shop",pct:null,fixed:null,note:"fee unknown — not on file, never invented"},
 {name:"Vinted",pct:0,fixed:0,note:"no seller fee; buyer-paid calculated postage"}
];
const HANDLING=3;
function shelfMath(ch,target){
  if(ch.pct==null)return null;
  const gross=ch.handlingField?(target+ch.fixed)/(1-ch.pct):(target+HANDLING+ch.fixed)/(1-ch.pct);
  const fee=gross*ch.pct+ch.fixed, buyer=gross+(ch.handlingField||0);
  return {gross,fee,handling:HANDLING,buyer,net:buyer-fee-HANDLING};
}
function buildupTable(target){
  const rows=CHANNELS.map(ch=>{
    const m=shelfMath(ch,target);
    if(!m)return `<tr><td>${ch.name}</td><td colspan="4">Fee unknown — cannot gross up yet</td></tr>`;
    return `<tr><td>${ch.name}${ch.approx?" *":""}</td><td>${d2(m.fee)}</td><td>${d2(m.handling)}${ch.handlingField?" field":" in price"}</td><td><strong>${d2(m.buyer)}</strong></td><td>${d2(m.net)}</td></tr>`;
  }).join("");
  return `<p>Market-bear base <strong>${d2(target)}</strong> (never below floor) + channel fees + $3 handling shown separately:</p>
  <table class="seat-table"><tr><th>Channel</th><th>Fees</th><th>Handling</th><th>Shelf price</th><th>Net</th></tr>${rows}</table>
  <p class="seat-note">Buyer also pays calculated postage on shipped channels. * Shopify/Minicart rate unverified.</p>`;
}
/* --- vidIQ-emulator SEO rubric (our in-house scorecard, title 35/desc 35/tags 30) --- */
const STOP=new Set("the a an and or of to in on for with is are you your my it this that i we at by from up out new best top".split(" "));
const CTA=["shop","subscribe","watch","link in bio","check out","click","follow","buy","grab","support","message","pickup"];
function contentWords(t){return (String(t||"").toLowerCase().match(/[a-z][a-z'-]*/g)||[]).filter(w=>!STOP.has(w));}
function seoScore(title,desc,tags){
  tags=tags||[];
  const kw=tags[0]||contentWords(title).slice(0,2).join(" ");
  let t=0,d=0,g=0;const fixes=[];
  if(title.trim())t+=5;else fixes.push("Add a title.");
  const L=title.trim().length;
  if(L>=30&&L<=70)t+=10;else if(L>=20&&L<=100){t+=5;fixes.push("Title length "+L+" — aim 30–70 characters.");}
  else fixes.push("Title length "+L+" — aim 30–70 characters.");
  if(kw&&title.toLowerCase().includes(kw))t+=10;else fixes.push("Put the main keyword phrase first in the title.");
  if(contentWords(title).length>=3)t+=5;else fixes.push("Make the title specific: brand + item + size/color.");
  if(title!==title.toUpperCase()&&!/[!$#@]{2,}/.test(title))t+=5;else fixes.push("Drop all-caps / symbol stuffing.");
  if(desc.trim())d+=10;else fixes.push("Add a description — facts only: brand, size, color, condition, pickup/shipping.");
  if(desc.length>=200)d+=10;else if(desc.length>=100){d+=5;fixes.push("Description "+desc.length+" chars — aim 200+.");}
  else if(desc.trim())fixes.push("Description is thin ("+desc.length+" chars) — aim 200+.");
  if(kw&&desc.slice(0,150).toLowerCase().includes(kw))d+=5;else if(desc.trim())fixes.push("Repeat the keyword phrase in the first 150 description characters.");
  if(/https?:\/\//.test(desc))d+=5;
  if(CTA.some(w=>desc.toLowerCase().includes(w)))d+=5;else if(desc.trim())fixes.push("Add a call to action (message to buy, local pickup, ships calculated).");
  if(tags.length)g+=10;else fixes.push("Add 5–15 specific tags.");
  if(tags.length>=5&&tags.length<=15)g+=10;else if(tags.length)g+=5;
  if(kw&&tags.some(x=>x.toLowerCase().includes(kw)))g+=5;
  if(tags.some(x=>x.trim().includes(" ")))g+=5;else if(tags.length)fixes.push("Use specific tag phrases, not single generic words.");
  return {total:t+d+g,title:t,desc:d,tags:g,keyword:kw,fixes};
}
function suggestTitle(i){
  const nameLow=i.name.toLowerCase();
  const parts=[i.brand&&!nameLow.includes(String(i.brand).toLowerCase())?i.brand:"",
    i.name,
    i.size&&!nameLow.includes(String(i.size).toLowerCase())?("Size "+i.size):"",
    i.color&&!nameLow.includes(String(i.color).toLowerCase())?i.color:""].filter(Boolean);
  const s=parts.join(" ");
  return s.length>70?s.slice(0,70).trim():s;
}
function suggestDescription(i){
  const bits=[];
  const nameLow=i.name.toLowerCase();
  bits.push(`${i.brand&&!nameLow.includes(String(i.brand).toLowerCase())?i.brand+" ":""}${i.name}`+
    `${i.size&&!nameLow.includes(String(i.size).toLowerCase())?", size "+i.size:""}`+
    `${i.color&&!nameLow.includes(String(i.color).toLowerCase())?", "+i.color:""}.`);
  bits.push(`Condition: ${i.condition||"preloved, great condition"}.`);
  if(i.category)bits.push(`Category: ${i.category}.`);
  bits.push(i.pickup_only?"Local pickup only — too big or fragile to ship safely."
    :"Ships with calculated shipping from the packed box; local pickup available in McCalla.");
  bits.push("Message to buy — first come, first served. Magic City Melting Pot.");
  return bits.join(" ");
}
function suggestTags(i){
  const base=[i.brand,i.category,i.color,i.size?("size "+i.size):""].filter(Boolean).map(x=>String(x).toLowerCase());
  const words=contentWords(i.name);
  if(words.length>=2)base.push(words.slice(0,2).join(" "),words.slice(0,3).join(" "));
  base.push("magic city melting pot","preloved","birmingham alabama pickup");
  return [...new Set(base)].slice(0,12);
}
/* --- data helpers --- */
function items(){try{return cfg.getItems?cfg.getItems()||[]:[];}catch(e){return[];}}
function counts(list){
  return {listed:list.filter(i=>i.status==="listed").length,
          sold:list.filter(i=>i.status==="sold").length,
          taken_down:list.filter(i=>i.status==="taken_down").length,
          total:list.length};
}
function findItems(q,list){
  const words=contentWords(q).filter(w=>w.length>2);
  if(!words.length)return [];
  return list.map(i=>{
    const hay=(i.name+" "+(i.brand||"")+" "+(i.category||"")+" "+(i.color||"")).toLowerCase();
    return {i,score:words.filter(w=>hay.includes(w)).length};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,5).map(x=>x.i);
}
function itemLine(i){
  return `<strong>${esc(i.name)}</strong> — ${i.status==="listed"?"live":esc(i.status.replace("_"," "))}, ${money(i.price_cents)}`+
    (i.floor_cents!=null?`, floor ${money(i.floor_cents)} (private)`:"")+
    (i.pickup_only?", pickup-only":i.packed_box?`, est. packed ${esc(i.packed_box)} in${i.packed_weight_lb!=null?", "+i.packed_weight_lb+" lb":""}`:"");
}
const SHIPPING_RULE=`<strong>Calculated shipping rule:</strong> every shipped listing is calculated from the packed box — length × width × height and packed weight go into the channel's shipping fields, buyer pays postage. Packed size comes from our estimator built on real products (verified spec first, then photo scale against a known reference, category anchors; packaging added; estimates labeled estimated, low confidence = weigh on a real scale; eBay uses the high end). Dimensional weight ≈ L×W×H ÷ 139; billable is the higher of actual and dimensional. <strong>Too big, overweight, or too fragile to pack safely = it does not ship</strong> — local pickup only, and only on channels that allow pickup (Facebook Marketplace and our store; Shopify/Minicart pickup unverified). Shipped-only channels (eBay, Mercari, Depop, TikTok Shop, Vinted) never get oversized items.`;
function think(raw){
  const q=" "+raw.toLowerCase().trim()+" ";
  const list=items(), c=counts(list);
  const has=(...ws)=>ws.some(w=>q.includes(w));
  // access state (admin)
  if(has("access","switch","on or off","turned off","turned on")){
    const a=cfg.getAccess?cfg.getAccess():null;
    if(a===true)return {html:"Pamela's catalog access is <strong>ON</strong> — she can sign in and work her catalog. Flip the switch above to turn it off; her items stay safe either way."};
    if(a===false)return {html:"Pamela's catalog access is <strong>OFF</strong> — she signs in and sees nothing; her items and edits are safe. Flip the switch above to turn it back on."};
    return {html:"The switch on this page governs Pamela's access: ON she works her catalog, OFF she sees nothing and nothing is deleted."};
  }
  // counts
  if(has("how many","count","sold","live items","listed","taken down","total")){
    if(!list.length)return {html:"I can't see catalog items from this seat yet — sign in first, then ask me again."};
    return {html:`Right now: <strong>${c.listed} live</strong>, <strong>${c.sold} sold</strong>, <strong>${c.taken_down} taken down</strong> — ${c.total} items total. Sold items keep their photos; taken down is its own section, never mixed into sold.`};
  }
  // price build-up: explicit dollar amount
  const amt=q.match(/\$\s*(\d+(?:\.\d{1,2})?)/)||q.match(/(\d+(?:\.\d{1,2})?)\s*dollars?/);
  if(has("price","build","fees","handling","shelf","ebay","mercari","depop","vinted","facebook","shopify")&&amt){
    return {html:buildupTable(parseFloat(amt[1]))};
  }
  if(has("fees","handling","how do prices","price rule","market will bear","template")){
    return {html:`<strong>Pricing rule:</strong> every market is priced for what that market will bear, plus that channel's own fees, plus a $3 handling fee shown separately — in eBay's Handling Cost field where it exists, otherwise its own line folded into the price. Never below the floor; floors are private, never shown to customers. Ask me <em>"price build-up for $25"</em> and I'll show every channel's math.`};
  }
  // shipping
  if(has("ship","pickup","box","weight","dimension","too big")){
    const found=findItems(raw,list);
    let extra="";
    if(found.length&&has("ship","pickup"))extra="<br>"+found.map(itemLine).join("<br>");
    return {html:SHIPPING_RULE+extra};
  }
  // duplicates / missing data checks
  if(has("duplicate","dupes","twice")){
    const seen={},dupes=[];
    for(const i of list.filter(x=>x.status==="listed")){
      const k=(i.photo_url||"")+"|"+i.name.toLowerCase().replace(/[^a-z0-9]+/g," ");
      if(i.photo_url&&seen[k])dupes.push(i);else seen[k]=i;
    }
    return {html:dupes.length?`Possible duplicates still live:<br>${dupes.map(itemLine).join("<br>")}<br>Never leave a duplicate standing — keep the best copy, take the other down.`
      :"No same-photo/same-name duplicates among live items. The daily sync also checks for duplicate pairs every run."};
  }
  if(has("missing","no photo","without photo","no floor","blank","incomplete","needs work")){
    const live=list.filter(i=>i.status==="listed");
    const noPhoto=live.filter(i=>!i.photo_url),noFloor=live.filter(i=>i.floor_cents==null),
          noDesc=live.filter(i=>!(i.description||"").trim()),noShip=live.filter(i=>!i.pickup_only&&!i.packed_box);
    const show=(label,arr)=>arr.length?`<br><strong>${label} (${arr.length}):</strong> ${arr.slice(0,8).map(i=>esc(i.name)).join("; ")}${arr.length>8?"…":""}`:"";
    return {html:`Live items needing work:${show("No photo",noPhoto)}${show("No floor set",noFloor)}${show("No description",noDesc)}${show("No shipping estimate",noShip)}${(!noPhoto.length&&!noFloor.length&&!noDesc.length&&!noShip.length)?" nothing — every live item is complete.":""}`};
  }
  // SEO / title / description help for an item
  if(has("seo","score","title","description","descriptor","tags","optimize","improve","write")){
    const found=findItems(raw,list);
    if(found.length){
      const i=found[0],tags=suggestTags(i);
      const s=seoScore(i.name,i.description||"",[]);
      const draft=suggestDescription(i),title=suggestTitle(i);
      const s2=seoScore(title,draft,tags);
      return {html:`<strong>${esc(i.name)}</strong> — in-house vidIQ-emulator score now <strong>${s.total}/100</strong> (title ${s.title}/35, description ${s.desc}/35, tags ${s.tags}/30; bar is 90).<br>`+
        (s.fixes.length?"Fixes: "+s.fixes.map(esc).join(" ")+"<br>":"")+
        `<strong>Suggested title:</strong> ${esc(title)}<br><strong>Suggested description:</strong> ${esc(draft)}<br>`+
        `<strong>Suggested tags:</strong> ${esc(tags.join(", "))}<br>With those, score ≈ <strong>${s2.total}/100</strong>. Suggestion only — nothing changes until you apply it.`,
        apply:{itemId:i.id,title,description:draft}};
    }
    return {html:"Name the item and I'll score it with our in-house vidIQ emulator (title 35 / description 35 / tags 30, bar 90) and draft a better title, description, and tags from its facts only. Example: <em>\"improve the Coach wristlet description\"</em>."};
  }
  // item lookup / price for item
  const found=findItems(raw,list);
  if(found.length){
    if(has("price","shelf","build","fees")){
      const i=found[0];
      const target=Math.max((i.price_cents||0)/100,(i.floor_cents||0)/100);
      if(target)return {html:itemLine(i)+buildupTable(target)};
    }
    return {html:found.map(itemLine).join("<br>")};
  }
  if(has("hello","hi ","hey","help","what can you")){
    return {html:`I'm the ${esc(cfg.name)} seat, thinking from this app's live data at $0 in-house. Ask me:<br>• "How many live / sold?"<br>• "Price build-up for $25" or "shelf prices for the Coach bag"<br>• "Shipping rule" or "does the vanity light ship?"<br>• "Improve the [item] description" — vidIQ-emulator score + draft<br>• "What's missing?" / "Any duplicates?"<br>Suggestions only — I never change prices, floors, or items without your tap.`};
  }
  return {html:`I think from catalog data, pricing templates, shipping rules, and our vidIQ-emulator rubric. Try: "how many sold", "price build-up for $25", "shipping rule", "what's missing", or name an item to improve. For open-ended questions, the live JJ/G-Monet seat bridge is designed in SEAT-BRIDGE.md — no secret ships in this page, so that wire-up is the remaining step.`};
}
/* --- panel UI --- */
function mount(){
  const host=document.getElementById("seat-panel");
  if(!host)return;
  host.innerHTML=`
  <div class="seat-head"><strong>${esc(cfg.name)} seat</strong><span class="seat-note">thinking in-app · $0 in-house · suggestions only</span></div>
  <div id="seat-log" class="seat-log"><div class="seat-msg">Ask me about counts, shelf prices, shipping, or improving an item's title and description.</div></div>
  <div class="seat-row"><input id="seat-q" placeholder="Ask the ${esc(cfg.name)} seat…" autocomplete="off">
  <button id="seat-ask" type="button">Ask</button></div>
  <div class="seat-chips">${["How many live and sold?","Price build-up for $25","Shipping rule","What's missing?","Any duplicates?"].map(x=>`<button type="button" class="seat-chip">${x}</button>`).join("")}</div>`;
  const log=host.querySelector("#seat-log"),input=host.querySelector("#seat-q");
  function ask(text){
    const q=(text||input.value).trim();if(!q)return;input.value="";
    log.insertAdjacentHTML("beforeend",`<div class="seat-msg seat-you">${esc(q)}</div>`);
    const r=think(q);
    let applyBtn="";
    if(r.apply&&cfg.onApply)applyBtn=`<br><button type="button" class="seat-apply">Apply suggestion to item</button>`;
    log.insertAdjacentHTML("beforeend",`<div class="seat-msg">${r.html}${applyBtn}</div>`);
    const btn=log.lastElementChild.querySelector(".seat-apply");
    if(btn)btn.onclick=()=>{cfg.onApply(r.apply);btn.textContent="Applied — check the item, then Save";btn.disabled=true;};
    log.scrollTop=log.scrollHeight;
  }
  host.querySelector("#seat-ask").onclick=()=>ask();
  input.addEventListener("keydown",e=>{if(e.key==="Enter")ask();});
  host.querySelectorAll(".seat-chip").forEach(b=>b.onclick=()=>ask(b.textContent));
}
const css=document.createElement("style");
css.textContent=`
#seat-panel{margin-top:14px;text-align:left}
.seat-head{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.seat-note{color:#666;font-size:12px}
.seat-log{max-height:340px;overflow:auto;border:1px solid #e3d9cc;border-radius:8px;padding:10px;background:#fffdf8}
.seat-msg{margin:0 0 10px;line-height:1.45}
.seat-you{font-weight:700;color:#7a4a21}
.seat-row{display:flex;gap:8px;margin-top:8px}.seat-row input{flex:1}
.seat-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.seat-chip{background:#f3ece1;color:#222;padding:6px 10px;font-size:13px}
.seat-table{width:100%;border-collapse:collapse;font-size:13px;margin:8px 0}
.seat-table th,.seat-table td{border:1px solid #e3d9cc;padding:5px 7px;text-align:left}
.seat-table th{background:#f3ece1}`;
document.head.appendChild(css);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
window.SeatThink={think,seoScore,shelfMath,CHANNELS}; // exposed for verification
})();
