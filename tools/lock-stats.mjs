// Builds the public, password-locked game-stats.html from the private source.
//   STATS_PASS='...' node tools/lock-stats.mjs
// The source (_private/game-stats.src.html) is gitignored and never published.
// The output holds only AES-GCM ciphertext; the page decrypts it in the browser
// with a key derived from the password (PBKDF2-SHA256), so the numbers can't be
// read from the page source without the password.
import { readFileSync, writeFileSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";

const pass = process.env.STATS_PASS;
if (!pass) { console.error("Set STATS_PASS"); process.exit(1); }

const root = new URL("..", import.meta.url);
const src = readFileSync(new URL("_private/game-stats.src.html", root), "utf8");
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
<title>yardline: BatCH game stats</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22 role=%22img%22 aria-label=%22yardline%22%3E%3Cpath fill=%22%232a8552%22 d=%22M0 0h64v64H0z%22/%3E%3Cpath d=%22M0 28.60L2 28.60L4 28.60L6 28.60L8 27.97L10 26.84L12 25.43L14 23.85L16 22.18L18 20.50L20 18.89L22 17.40L24 16.10L26 15.04L28 14.25L30 13.76L32 13.60L34 13.76L36 14.25L38 15.04L40 16.10L42 17.40L44 18.89L46 20.50L48 22.18L50 23.85L52 25.43L54 26.84L56 27.97L58 28.60L60 28.60L62 28.60L64 28.60M0 35.40L2 35.40L4 35.40L6 35.40L8 36.03L10 37.16L12 38.57L14 40.15L16 41.82L18 43.50L20 45.11L22 46.60L24 47.90L26 48.96L28 49.75L30 50.24L32 50.40L34 50.24L36 49.75L38 48.96L40 47.90L42 46.60L44 45.11L46 43.50L48 41.82L50 40.15L52 38.57L54 37.16L56 36.03L58 35.40L60 35.40L62 35.40L64 35.40%22 fill=%22none%22 stroke=%22%234aa973%22 stroke-width=%224.4%22/%3E%3Cpath d=%22M0 16.50L2 16.50L4 16.50L6 16.50L8 15.96L10 14.98L12 13.75L14 12.38L16 10.93L18 9.48L20 8.08L22 6.79L24 5.67L26 4.75L28 4.06L30 3.64L32 3.50L34 3.64L36 4.06L38 4.75L40 5.67L42 6.79L44 8.08L46 9.48L48 10.93L50 12.38L52 13.75L54 14.98L56 15.96L58 16.50L60 16.50L62 16.50L64 16.50M0 47.50L2 47.50L4 47.50L6 47.50L8 48.04L10 49.02L12 50.25L14 51.62L16 53.07L18 54.52L20 55.92L22 57.21L24 58.33L26 59.25L28 59.94L30 60.36L32 60.50L34 60.36L36 59.94L38 59.25L40 58.33L42 57.21L44 55.92L46 54.52L48 53.07L50 51.62L52 50.25L54 49.02L56 48.04L58 47.50L60 47.50L62 47.50L64 47.50%22 fill=%22none%22 stroke=%22%234aa973%22 stroke-width=%224.4%22/%3E%3Ccircle cx=%2232%22 cy=%2232%22 r=%2210.6%22/%3E%3C/svg%3E">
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
.embed h1,.embed .mark{display:none}
.mark{display:flex;align-items:center;gap:14px;font:800 30px/1 "Roboto Slab",Rockwell,Georgia,serif;color:#000;margin-bottom:10px}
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
  <div class="mark"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path fill="#2a8552" d="M0 0h64v64H0z"/><path d="M0 29.00L2 29.00L4 29.00L6 29.00L8 28.41L10 27.36L12 26.04L14 24.56L16 23.01L18 21.44L20 19.93L22 18.55L24 17.34L26 16.34L28 15.61L30 15.15L32 15.00L34 15.15L36 15.61L38 16.34L40 17.34L42 18.55L44 19.93L46 21.44L48 23.01L50 24.56L52 26.04L54 27.36L56 28.41L58 29.00L60 29.00L62 29.00L64 29.00M0 35.00L2 35.00L4 35.00L6 35.00L8 35.59L10 36.64L12 37.96L14 39.44L16 40.99L18 42.56L20 44.07L22 45.45L24 46.66L26 47.66L28 48.39L30 48.85L32 49.00L34 48.85L36 48.39L38 47.66L40 46.66L42 45.45L44 44.07L46 42.56L48 40.99L50 39.44L52 37.96L54 36.64L56 35.59L58 35.00L60 35.00L62 35.00L64 35.00" fill="none" stroke="#43a06b" stroke-width="2.9"/><path d="M0 20.80L2 20.80L4 20.80L6 20.80L8 20.30L10 19.40L12 18.27L14 17.00L16 15.66L18 14.32L20 13.03L22 11.84L24 10.80L26 9.95L28 9.32L30 8.93L32 8.80L34 8.93L36 9.32L38 9.95L40 10.80L42 11.84L44 13.03L46 14.32L48 15.66L50 17.00L52 18.27L54 19.40L56 20.30L58 20.80L60 20.80L62 20.80L64 20.80M0 43.20L2 43.20L4 43.20L6 43.20L8 43.70L10 44.60L12 45.73L14 47.00L16 48.34L18 49.68L20 50.97L22 52.16L24 53.20L26 54.05L28 54.68L30 55.07L32 55.20L34 55.07L36 54.68L38 54.05L40 53.20L42 52.16L44 50.97L46 49.68L48 48.34L50 47.00L52 45.73L54 44.60L56 43.70L58 43.20L60 43.20L62 43.20L64 43.20" fill="none" stroke="#43a06b" stroke-width="2.9"/><path d="M0 12.60L2 12.60L4 12.60L6 12.60L8 12.21L10 11.50L12 10.62L14 9.62L16 8.58L18 7.52L20 6.51L22 5.58L24 4.77L26 4.10L28 3.61L30 3.30L32 3.20L34 3.30L36 3.61L38 4.10L40 4.77L42 5.58L44 6.51L46 7.52L48 8.58L50 9.62L52 10.62L54 11.50L56 12.21L58 12.60L60 12.60L62 12.60L64 12.60M0 51.40L2 51.40L4 51.40L6 51.40L8 51.79L10 52.50L12 53.38L14 54.38L16 55.42L18 56.48L20 57.49L22 58.42L24 59.23L26 59.90L28 60.39L30 60.70L32 60.80L34 60.70L36 60.39L38 59.90L40 59.23L42 58.42L44 57.49L46 56.48L48 55.42L50 54.38L52 53.38L54 52.50L56 51.79L58 51.40L60 51.40L62 51.40L64 51.40" fill="none" stroke="#43a06b" stroke-width="2.9"/><circle cx="32" cy="32" r="10"/></svg><b>yardline</b></div>
  <h1>BatCH game stats</h1>
  <p>Team only. Enter the stats password.</p>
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
const KEY="batch-stats-pass";
if(new URLSearchParams(location.search).has("embed"))document.documentElement.classList.add("embed");
const inFrame=window.parent!==window;
const tell=()=>{if(inFrame)parent.postMessage({statsHeight:document.documentElement.scrollHeight},location.origin)};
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
writeFileSync(new URL("game-stats.html", root), page);
console.log("wrote game-stats.html", page.length, "bytes");
