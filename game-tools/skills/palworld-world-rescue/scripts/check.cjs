'use strict';
function inspect(head,size){
  const magic=(start,n=3)=>String.fromCharCode(...head.slice(start,start+n));
  const offset=magic(8)==='CNK'?12:0;
  if(size===0)return 'Empty file';
  if(magic(0,4)==='GVAS')return 'Raw GVAS, length unverified';
  if(head.length<offset+12)return 'Incomplete header';
  const type=magic(offset+8);
  if(!['PlM','PlZ'].includes(type))return 'Unrecognized container';
  const view=new DataView(head.buffer,head.byteOffset,head.byteLength);
  const bytes=view.getUint32(offset+4,true);
  if(!bytes||!view.getUint32(offset,true))return 'Unverified zero length in header';
  // Double compression can declare the inner stream length instead.
  if(type==='PlZ'&&head[offset+11]===0x32)return 'PlZ double compression, length unverified';
  const diff=size-offset-12-bytes;
  return diff<0?'Truncated, '+(-diff)+' bytes missing':type+(diff?' with '+diff+' trailing bytes':' declared length matches');
}
async function rescue(files){
  const worlds=new Map(),players=new Map();
  for(const f of files){
    const path=f.name.replaceAll('\\','/');
    const player=/^(.*\/|)Players\/[^/]+\.sav$/i.exec(path);
    if(player){
      const group=players.get(player[1])||{count:0,empty:0};
      group.count++;if(!f.size)group.empty++;
      players.set(player[1],group);
    }
    const match=/^(.*\/|)Level\.sav$/i.exec(path);
    if(!match)continue;
    const dir=match[1],pieces=dir.split('/'),index=pieces.findIndex(x=>/^backups?$/i.test(x));
    const key=(index===-1?pieces:pieces.slice(0,index)).filter(Boolean).join('/');
    if(!worlds.has(key))worlds.set(key,[]);
    const stamp=index===-1?'':pieces.slice(index+1).join('/').match(/20\d\d[-_.]\d\d[-_.]\d\d(?:[-_.T ]\d\d[-_.:]\d\d[-_.:]\d\d)?/)?.[0];
    worlds.get(key).push({file:f,dir,backup:index>=0,stamp});
  }
  if(!worlds.size)throw Error('No Level.sav found. Select an extracted world folder or its parent.');
  let count=0;
  const lines=['Disconnect if asked to create a character. Keep the whole original save tree untouched.'];
  for(const rows of worlds.values()){
    lines.push('\nWorld '+(++count));
    if(!rows.some(r=>!r.backup))lines.push('No active Level.sav in this selection');
    if(!rows.some(r=>r.backup))lines.push('No backup Level.sav in this selection');
    for(const {file,dir,backup,stamp} of rows.sort((a,b)=>a.backup-b.backup||b.file.time-a.file.time)){
      const playersHere=players.get(dir);
      const label=backup?'Backup '+(stamp||'(no folder timestamp)'):'Active';
      const state=inspect(await file.head(),file.size);
      lines.push(label+' · modified '+new Date(file.time).toISOString()+' · '+file.size+' bytes');
      lines.push(state+' · '+(playersHere?playersHere.count+' player files, '+playersHere.empty+' empty':'no matching Players files found'));
    }
  }
  return lines.concat('\nTimestamps may change after a copy. Header checks cannot prove a save will load. Test a complete matching snapshot on a separate copy before considering a rollback.').join('\n');
}
if(typeof module!=='undefined'){
  module.exports={inspect,rescue};
  if(require.main===module){
    const fs=require('node:fs'),path=require('node:path');
    async function main(){
      const root=process.argv[2],files=[];
      if(!root||!fs.lstatSync(root).isDirectory())throw Error('Select one extracted folder.');
      function walk(dir,depth){
        if(depth>20)throw Error('Select a narrower folder.');
        for(const row of fs.readdirSync(dir,{withFileTypes:true})){
          const full=path.join(dir,row.name);
          if(row.isDirectory())walk(full,depth+1);
          else if(row.isFile()&&/\.sav$/i.test(row.name)){
            const stat=fs.statSync(full);
            files.push({name:path.join(path.basename(path.resolve(root)),path.relative(root,full)),size:stat.size,time:stat.mtimeMs,
              head:()=>{const h=Buffer.alloc(24),fd=fs.openSync(full,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));
                try{return h.subarray(0,fs.readSync(fd,h,0,24,0));}finally{fs.closeSync(fd);}}});
          }
        }
      }
      walk(root,0);
      console.log(await rescue(files));
    }
    main().catch(e=>{console.error(e.code||e.message);process.exitCode=1;});
  }
}
