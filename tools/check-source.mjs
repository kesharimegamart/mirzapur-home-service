import {readdir,readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const dir=await mkdtemp(join(tmpdir(),'mhs-syntax-'));let checked=0;
function check(path,label){const r=spawnSync(process.execPath,['--check',path],{encoding:'utf8'});if(r.status!==0)throw Error(label+'\n'+(r.stderr||r.error));checked++}
try{
 for(const file of await readdir('.')){
  if(file.endsWith('.js')||file.endsWith('.mjs'))check(file,file);
  if(!file.endsWith('.html'))continue;
  const html=await readFile(file,'utf8');let i=0;
  for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
   const attrs=m[1],body=m[2];if(/\bsrc\s*=/i.test(attrs)||!body.trim())continue;
   const type=attrs.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1]||'';
   if(type&&!['module','text/javascript','application/javascript'].includes(type))continue;
   const path=join(dir,'script-'+checked+(type==='module'?'.mjs':'.cjs'));await writeFile(path,body);check(path,file+' script '+(++i));
  }
 }
 for(const file of await readdir('tools'))if(file.endsWith('.mjs'))check(join('tools',file),file);
 console.log('Syntax checked scripts:',checked);
}finally{await rm(dir,{recursive:true,force:true})}
