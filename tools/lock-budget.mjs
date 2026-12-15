// Builds the public, password-locked budget-board.html from the private source.
//   BUDGET_PASS='...' node tools/lock-budget.mjs
// The source (_private/budget-board.src.html) is gitignored and never published.
// The output holds only AES-GCM ciphertext; the page decrypts it in the browser
// with a key derived from the password (PBKDF2-SHA256), so the numbers can't be
// read from the page source without the password.
import { readFileSync, writeFileSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";

const pass = process.env.BUDGET_PASS;
if (!pass) { console.error("Set BUDGET_PASS"); process.exit(1); }

const root = new URL("..", import.meta.url);
const src = readFileSync(new URL("_private/budget-board.src.html", root), "utf8");
const ITER = 250000;
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(src)));
const b64 = (u) => Buffer.from(u).toString("base64");

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>BatCH Budget Board</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto+Slab:wght@800&family=Saira+Extra+Condensed:wght@800&family=Barlow:wght@400;600;700&display=swap">
<style>
:root{color-scheme:light;--ground:#F5F5F5;--white:#FFF;--navy:#13294B;--carolina:#7BAFD4;--tint:#DDEBF6;--graphite:#45566E;--bad:#A3262A}
*{box-sizing:border-box}
body{margin:0;background:var(--ground);color:var(--navy);font:400 16px/1.5 "Barlow","Avenir Next",system-ui,sans-serif;padding-inline:16px}
.embed body{background:var(--white);padding:0}
.lock{max-width:420px;margin:12vh auto;display:grid;gap:12px}
.embed .lock{margin:8px 0 4px}
h1{font:800 26px/1.2 "Roboto Slab",Rockwell,Georgia,serif;margin:0}
.embed h1{display:none}
p{margin:0;color:var(--graphite)}
form{display:flex;gap:8px;flex-wrap:wrap}
label{flex-basis:100%;font:800 14px/1 "Saira Extra Condensed","Arial Narrow",sans-serif;letter-spacing:.18em;text-transform:uppercase}
input{flex:1 1 200px;min-width:0;font:inherit;color:var(--navy);background:var(--white);border:2px solid var(--navy);border-radius:8px;padding:9px 12px}
button{font:800 17px/1 "Saira Extra Condensed","Arial Narrow",sans-serif;letter-spacing:.16em;text-transform:uppercase;background:var(--navy);color:var(--white);border:0;border-radius:8px;padding:11px 18px;cursor:pointer}
input:focus-visible,button:focus-visible{outline:3px solid var(--carolina);outline-offset:2px}
.err{color:var(--bad);font-weight:600;min-height:1.5em}
</style>
</head>
<body>
<main class="lock">
  <h1>BatCH Budget Board</h1>
  <p>Officers only. Enter the budget password.</p>
  <form id="f" autocomplete="off">
    <label for="pw">Password</label>
    <input id="pw" type="password" required autofocus>
    <button type="submit">Unlock</button>
  </form>
  <p class="err" id="err" role="alert"></p>
</main>
<script>
// everything stays inside this function: the unlocked board runs in the same window and declares its own globals
(()=>{
const D={salt:"${b64(salt)}",iv:"${b64(iv)}",iter:${ITER},ct:"${b64(ct)}"};
const KEY="batch-budget-pass";
if(new URLSearchParams(location.search).has("embed"))document.documentElement.classList.add("embed");
const inFrame=window.parent!==window;
const tell=()=>{if(inFrame)parent.postMessage({budgetHeight:document.documentElement.scrollHeight},location.origin)};
addEventListener("load",tell);
const u8=(s)=>Uint8Array.from(atob(s),(c)=>c.charCodeAt(0));
async function decrypt(pass){
  const base=await crypto.subtle.importKey("raw",new TextEncoder().encode(pass),"PBKDF2",false,["deriveKey"]);
  const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt:u8(D.salt),iterations:D.iter,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["decrypt"]);
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:u8(D.iv)},key,u8(D.ct)));
}
function show(html){document.open();document.write(html);document.close();}
async function tryPass(pass,remember){
  try{const html=await decrypt(pass);if(remember){try{localStorage.setItem(KEY,pass)}catch(e){}}show(html);return true}
  catch(e){return false}
}
(async()=>{
  let saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
  if(saved&&!(await tryPass(saved,false))){try{localStorage.removeItem(KEY)}catch(e){}}
})();
document.getElementById("f").addEventListener("submit",async(e)=>{
  e.preventDefault();
  const err=document.getElementById("err");err.textContent="Checking…";
  if(!(await tryPass(document.getElementById("pw").value,true))){err.textContent="That password didn't work.";tell();}
});
})();
</script>
</body>
</html>
`;
writeFileSync(new URL("budget-board.html", root), page);
console.log("wrote budget-board.html", page.length, "bytes");
