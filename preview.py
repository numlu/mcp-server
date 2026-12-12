"""Generate standalone offline tool and separate skills-only ZIP from the same source."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys
root=Path(__file__).resolve().parent
tools=root/'game-tools'
out=Path(sys.argv[1])
def script(name):
    return (tools/'skills'/name/'scripts/check.cjs').read_text().split("if(typeof module")[0]
html="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';style-src 'unsafe-inline';form-action 'none';base-uri 'none'">
<title>Supercraft · Multiplayer diagnostics</title>
<style>
*{box-sizing:border-box}body{background:#101820;color:#f6f7fb;font:16px/1.5 system-ui;margin:auto;max-width:980px;padding:4vw 18px}h1{font-size:clamp(29px,5vw,54px);line-height:1.04;letter-spacing:-.04em;margin:15px 0}
h2{font-size:26px;margin:6px 0}article{margin:24px 0;background:#1a2934;border:1px solid #3b505b;border-radius:20px;padding:clamp(16px,3vw,34px)}
b,summary{color:#7ee9cc}p{color:#cad9e2;margin:8px 0 18px}label{display:block;font-weight:600}
div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:15px}
textarea,pre{color:white;background:#0e161c;border:1px solid #405362;border-radius:10px;padding:14px;width:100%;margin:8px 0;font:14px/1.6 monospace;white-space:pre-wrap;overflow-wrap:anywhere}pre:empty{display:none}
button,input::file-selector-button{border:0;border-radius:8px;background:#87f0c9;color:#102022;padding:12px 17px;font:inherit;font-weight:bold;cursor:pointer;margin:8px 8px 8px 0}
input{max-width:100%}button+button{background:#334653;color:white}summary{cursor:pointer;margin:10px 0}
</style>
<b>SUPERCRAFT &nbsp; / &nbsp; LOCAL TOOLS</b><h1>Before you start over</h1>
<p>Check a mod mismatch or a missing world. Everything runs in this tab. No login, uploads or file changes.</p>
<article><b>01 &nbsp; PROJECT ZOMBOID</b><h2>Why can’t my friend join?</h2>
<p>Paste only the three preset lines below. Use an exported Workshop collection as the reference if you have one. Leave out passwords and tokens.</p>
<div><label>Reference<textarea id="left" rows="5" placeholder="WorkshopItems=&#10;Mods=&#10;Map="></textarea></label>
<label>Friend’s preset<textarea id="right" rows="5" placeholder="WorkshopItems=&#10;Mods=&#10;Map="></textarea></label></div>
<details><summary>Check dependencies with local mod.info files</summary>Choose one file per mod for the build you use. <input id="meta" type="file" multiple></details>
<button id="check">Compare presets</button><button id="sample">Try example</button><pre aria-live="polite" id="pz"></pre></article>
<article><b>02 &nbsp; PALWORLD</b><h2>Did the world reset?</h2>
<p>If the game asks you to create a character, disconnect. Stop the game or server and make a complete copy. Choose the extracted copy containing Level.sav, Players and backup.</p>
<label>Check the copied folder<input type="file" id="folder" webkitdirectory multiple></label>
<p>Your browser may say “upload” when selecting a folder. This offline page blocks network access. It reads names, sizes, timestamps and up to 24 bytes per Level.sav.</p>
<pre aria-live="polite" id="pal"></pre></article>
<script>
"""+script('pz-mod-doctor')+script('palworld-world-rescue')+r"""
const el=id=>document.getElementById(id);
el('check').onclick=async()=>{
  try{
    const files=[...el('meta').files];
    if(files.some(f=>f.size>1048576||f.name.toLowerCase()!=='mod.info'))throw Error('Select mod.info files up to 1 MiB each.');
    el('pz').textContent=compare(el('left').value,el('right').value,await Promise.all(files.map(f=>f.text())));
  }catch(e){el('pz').textContent=e.message;}
};
el('sample').onclick=()=>{
  if((el('left').value||el('right').value||el('meta').files.length)&&!confirm('Replace inputs with the example?'))return;
  el('meta').value='';
  el('left').value='WorkshopItems=101;102\nMods=Core;Riverside\nMap=Riverside;Muldraugh, KY';
  el('right').value='WorkshopItems=102\nMods=Riverside\nMap=Muldraugh, KY;Riverside';
  el('check').click();
};
el('folder').onchange=async()=>{
  el('pal').textContent='Checking save headers…';
  try{el('pal').textContent=await rescue([...el('folder').files].map(f=>({name:f.webkitRelativePath,time:f.lastModified,size:f.size,head:async()=>new Uint8Array(await f.slice(0,24).arrayBuffer())})));}
  catch(e){el('pal').textContent=e.message;}
};
</script></html>"""
(out/'supercraft-game-tools.html').write_text(html)
with ZipFile(out/'supercraft-game-tools.zip','w',compression=ZIP_DEFLATED) as z:
    for path in [tools/'plugin.json',*sorted(tools.glob('skills/*/SKILL.md')),*sorted(tools.glob('skills/*/scripts/check.cjs'))]:
        z.write(path,path.relative_to(tools))
