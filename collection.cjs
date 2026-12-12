'use strict';
// Independent adapter, deliberately excluded from the offline plugin and browser build.
const {compare}=require('./game-tools/skills/pz-mod-doctor/scripts/check.cjs');
function idOf(raw){
 if(/^[1-9]\d{0,19}$/.test(raw))return raw;
 const u=new URL(raw);
 const id=u.searchParams.get('id');
 if(u.origin!=='https://steamcommunity.com'||u.username||u.password||!/^\/(sharedfiles|workshop)\/filedetails\/?$/.test(u.pathname)||!id||!/^[1-9]\d{0,19}$/.test(id))throw Error('Use a public Steam collection ID or Steam Workshop link.');
 return id;
}
function workshop(data,id){
 const collection=data.response?.collectiondetails?.[0];
 if(collection?.result!==1||collection.publishedfileid!==id||!collection.children?.length)throw Error('Collection empty or inaccessible. Use a public collection.');
 if(collection.children.some(c=>c.filetype!==0||!/^[1-9]\d{0,19}$/.test(c.publishedfileid)))throw Error('Nested or unsupported collection. Check the individual lists instead.');
 return 'WorkshopItems='+collection.children.map(c=>c.publishedfileid).join(';');
}
async function run(){
 const id=idOf(process.argv[2]||'');
 const res=await fetch('https://api.steampowered.com/ISteamRemoteStorage/GetCollectionDetails/v1/',{
 method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
 body:new URLSearchParams({collectioncount:'1','publishedfileids[0]':id})});
 if(!res.ok)throw Error('Steam HTTP '+res.status);
 const line=workshop(await res.json(),id);
 if(!process.argv[3])return console.log(line);
 const fs=require('node:fs'),path=process.argv[3],stat=fs.lstatSync(path);
 if(!stat.isFile()||stat.size>1048576)throw Error('Select one regular preset under 1 MiB.');
 console.log(compare(line,fs.readFileSync(path,'utf8')));
}
module.exports={workshop,idOf};
if(require.main===module)run().catch(e=>{console.error(e.code||e.message);process.exitCode=1;});
