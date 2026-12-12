'use strict';
function preset(text) {
  const values={}, issues=[];
  for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
    const match=raw.match(/^\s*(Mods|WorkshopItems|Map)\s*=(.*)$/i);
    if(!match) continue;
    const key=match[1].toLowerCase();
    if(key in values) throw Error('Repeated '+key+' assignment. Keep one line per key.');
    const ids=match[2].split(';').map(s=>s.trim()).filter(Boolean).map(s=>key==='mods'?s.replace(/^\\/,''):s);
    const seen=new Set();
    for(const id of ids){
      if(!id || id.length>180 || /[\x00-\x1f]/.test(id)) throw Error('Invalid entry in '+key);
      if(key==='workshopitems'&&!/^[1-9]\d{0,19}$/.test(id)) throw Error('WorkshopItems requires numeric IDs separated by semicolons.');
      if(seen.has(id)) issues.push('Duplicate '+key+' entry: '+id);
      seen.add(id);
    }
    values[key]=[...seen];
  }
  if(!Object.keys(values).length) throw Error('Supply WorkshopItems=, Mods= or Map= lines.');
  return {values,issues};
}
function compare(left,right,metadata=[]){
  const a=preset(left),b=preset(right),deps=new Map(),lines=[];
  const checks=[];
  for(const text of metadata){
    const id=text.match(/^\s*id[ \t]*=([^\r\n]+)/im)?.[1].trim();
    if(!id || deps.has(id)) throw Error('Missing or duplicate mod.info ID. Select one build per mod.');
    const needs=[...text.matchAll(/^\s*require[ \t]*=([^\r\n]*)/gim)].flatMap(m=>m[1].split(/[,;]/).map(s=>s.trim()).filter(Boolean));
    deps.set(id,needs);
  }
  for(const [label,config] of [['Reference',a],['Friend',b]]){
    lines.push(...config.issues.map(x=>label+' · '+x));
    const mods=config.values.mods;
    if(!mods) continue;
    const active=new Set(mods);
    for(const id of mods) for(const dep of deps.get(id)||[]){
      if(!active.has(dep)) checks.push(label+' · '+id+' requires '+dep+' which is absent from Mods');
      else if(mods.indexOf(dep)>mods.indexOf(id)) checks.push(label+' · check order of '+dep+' before '+id);
    }
    lines.push(label+' · dependencies unknown for '+mods.filter(id=>!deps.has(id)).length+' of '+mods.length+' mod IDs');
  }
  for(const key of ['WorkshopItems','Mods','Map']){
    const x=a.values[key.toLowerCase()],y=b.values[key.toLowerCase()];
    if(!x||!y){ lines.push(key+' · cannot compare, line omitted on '+(!x&&!y?'both sides':!x?'reference':'friend'));continue; }
    const l=new Set(x),r=new Set(y),missing=x.filter(v=>!r.has(v)),extra=y.filter(v=>!l.has(v));
    if(missing.length) checks.push(key+' · missing on friend: '+missing.join(';'));
    if(extra.length) checks.push(key+' · only on friend: '+extra.join(';'));
    const u=x.filter(v=>r.has(v)),v=y.filter(v=>l.has(v)),i=u.findIndex((id,j)=>id!==v[j]);
    if(i>=0) checks.push(key+' · first order difference among shared entries at '+(i+1)+': '+u[i]+' vs '+v[i]);
    else if(!missing.length&&!extra.length) lines.push(key+' · same '+x.length+' unique entries in order');
  }
  if(checks.length){
    checks.push('Check the first difference against the server preset. Test changes on a copy, keeping Workshop IDs separate from mod names.','');
  }
  return checks.concat(lines,'Matching lists cannot verify installed versions, build compatibility or whether a world will load.').join('\n');
}
if(typeof module!=='undefined'){
  module.exports={compare};
  if(require.main===module){
    const fs=require('node:fs');
    try{
      const paths=process.argv.slice(2);
      if(paths.length<2)throw Error('Provide two preset files and optional mod.info files.');
      const [a,b,...meta]=paths.map(p=>{
        const stat=fs.lstatSync(p);
        if(!stat.isFile()||stat.size>1024*1024)throw Error('Select regular files up to 1 MiB.');
        return fs.readFileSync(p,'utf8');
      });
      console.log(compare(a,b,meta));
    }catch(e){console.error(e.code||e.message);process.exitCode=1;}
  }
}
