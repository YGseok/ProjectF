import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {SPECIES} from '../src/data.js';
import {NPC_SHEETS} from '../src/npc.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(root,'dist');
await mkdir(dist,{recursive:true});
for(const entry of ['index.html','style.css','src'])await cp(path.join(root,entry),path.join(dist,entry),{recursive:true});
await mkdir(path.join(dist,'assets/pokemon'),{recursive:true});
const names=Object.values(SPECIES).map(p=>p.file),assets=[];
for(const file of names){const source=path.join(root,'../assets/reference/pokemon-gen1',file);await cp(source,path.join(dist,'assets/pokemon',file));const content=await readFile(source);assets.push({file,sha256:createHash('sha256').update(content).digest('hex')});}
await writeFile(path.join(dist,'assets/pokemon/sources.json'),JSON.stringify({provider:'PokeAPI/sprites',url:'https://github.com/PokeAPI/sprites',sourceDirectory:'sprites/pokemon/versions/generation-iii/icons',assets},null,2)+'\n');
await mkdir(path.join(dist,'assets/npc'),{recursive:true});
for(const file of Object.values(NPC_SHEETS))await cp(path.join(root,'../assets/reference/pokemon-npc',file),path.join(dist,'assets/npc',file));
await cp(path.join(root,'../assets/reference/pokemon-npc/sources.json'),path.join(dist,'assets/npc/sources.json'));
console.log(`Built web/dist — static HTML, JS, CSS, ${names.length} Pokemon icons and ${Object.keys(NPC_SHEETS).length} NPC sheets.`);
