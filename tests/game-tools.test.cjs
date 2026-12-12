const test=require('node:test'),assert=require('node:assert/strict');
const {compare}=require('../game-tools/skills/pz-mod-doctor/scripts/check.cjs');
const {inspect,rescue}=require('../game-tools/skills/palworld-world-rescue/scripts/check.cjs');
const ref='Password=secret\nMods=\\Core;Pack;\nWorkshopItems=10;20\nMap=A;B';
test('reference and omitted fields',()=>{
 const s=compare(ref,'Mods=Pack\nWorkshopItems=20;30',['id=Pack\nrequire=Core']);
 for(const text of ['Pack requires Core','missing on friend: 10','only on friend: 30','line omitted on friend','dependencies unknown for 1'])assert.ok(s.includes(text),s);
 assert.ok(!s.includes('secret'));
});
test('order, duplicates, build prefix',()=>{
 const s=compare(ref,'Mods=Core;Pack;Pack\nMap=B;A');
 assert.match(s,/Duplicate mods/);assert.match(s,/Map · first order/);assert.match(s,/Mods · same 2/);
});
test('reject ambiguous lists',()=>{
 for(const bad of ['Mods=X\nmods=Y','WorkshopItems=123,456','Password=secret'])assert.throws(()=>compare(ref,bad));
});
function head(n=20,offset=0,magic='PlM'){
 const buf=Buffer.alloc(24);
 if(offset)buf.write('CNK',8);
 buf.writeUInt32LE(40,offset);buf.writeUInt32LE(n,offset+4);buf.write(magic,offset+8);buf[offset+11]=49;
 return buf;
}
test('wrapped and truncated payloads',()=>{
 assert.match(inspect(head(),31),/1 bytes missing/);
 assert.match(inspect(head(20,12),44),/length matches/);
 assert.match(inspect(head(20,0,'PlZ'),33),/trailing/);
 for(const b of [Buffer.alloc(0),Buffer.from('GVAS'),Buffer.alloc(24),head(0)])assert.doesNotMatch(inspect(b,b.length),/matches/);
 const buf=head(500,0,'PlZ');buf[11]=50;assert.match(inspect(buf,35),/unverified/);
});
test('isolate backup and player data per world, anonymize',async()=>{
 const file=(name,size=32)=>({name,size,time:1000,head:()=>head()});
 const result=await rescue([file('private/Level.sav',0),file('private/backup/world/2026.12.11-22.31.00/Level.sav'),file('private/backup/world/2026.12.11-22.31.00/Players/private.sav'),file('other/Level.sav')]);
 assert.match(result,/Empty file/);assert.match(result,/World 2/);assert.match(result,/2026.12.11-22.31.00/);
 assert.match(result,/1 player files/);assert.doesNotMatch(result,/private/);
 await assert.rejects(rescue([]),/No Level/);
});
test('public collection input and invalid nested entries',()=>{
 const {workshop,idOf}=require('../collection.cjs');
 assert.equal(idOf('https://steamcommunity.com/sharedfiles/filedetails/?id=123'),'123');
 for(const url of ['http://steamcommunity.com/sharedfiles/filedetails/?id=2','https://other.invalid/?id=123','-3'])assert.throws(()=>idOf(url));
 const collection={result:1,publishedfileid:'123',children:[{filetype:0,publishedfileid:'987'}]};
 const data={response:{collectiondetails:[collection]}};
 assert.equal(workshop(data,'123'),'WorkshopItems=987');
 collection.children[0].filetype=2;
 assert.throws(()=>workshop(data,'123'));
});
