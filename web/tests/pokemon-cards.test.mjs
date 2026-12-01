import test from 'node:test';
import assert from 'node:assert/strict';
import {familyRoot,familyStages,familyGroups,cardModel} from '../src/pokemon-cards.js';
import {createPark,addPokemon,action,count,canCapture} from '../src/simulation.js';

const park=()=>{const p=createPark('카드 검증','water',17);p.pokemon=[];p.known=[];return p;};
test('evolved discoveries share one family, preserving first-discovery family order',()=>{
 assert.equal(familyRoot(9),7);assert.deepEqual(familyStages(8),[7,8,9]);
 assert.deepEqual(familyGroups([9,129,7,8,130,151,999]).map(f=>f.root),[7,129,151]);
});
test('advanced-first discovery selects a known stage without inventing earlier discoveries',()=>{
 const p=park();addPokemon(p,9);const m=cardModel(p,7,7);
 assert.equal(m.species,9);assert.deepEqual(p.known,[9]);assert.equal(m.total,1);
});
test('family totals and stage health do not pool capture protection across species',()=>{
 const p=park();for(const id of [7,7,7,8,8,9])addPokemon(p,id);
 p.pokemon.find(a=>a.species===7).injured=true;
 const m=cardModel(p,7,7);assert.equal(m.total,6);assert.equal(m.healthy,2);assert.equal(m.injured,1);assert.equal(m.capturable,false);
 for(const id of [7,8,9]){const m=cardModel(p,7,id);assert.equal(m.ps.length,count(p,id));assert.equal(m.capturable,canCapture(p,id));}
});
test('evolution uses only an eligible individual of the selected stage',()=>{
 const p=park(),a=addPokemon(p,7),b=addPokemon(p,7),c=addPokemon(p,8);
 Object.assign(a,{growth:999,injured:true});Object.assign(b,{growth:60});Object.assign(c,{growth:120});
 let m=cardModel(p,7,7);assert.equal(m.candidate.id,b.id);assert.ok(m.ready);
 assert.ok(action(p,'evolve',{id:m.candidate.id}).ok);assert.equal(a.species,7);assert.equal(b.species,8);assert.equal(c.species,8);
 m=cardModel(p,7,8);assert.equal(m.candidate.id,c.id);assert.equal(m.evolution.to,9);
 c.transport=true;assert.notEqual(cardModel(p,7,8).candidate?.id,c.id);
});
test('zero residents keep the discovered egg record and single-stage families stay independent',()=>{
 const p=park();p.known=[7,151];const m=cardModel(p,7);
 assert.equal(m.species,7);assert.equal(m.total,0);assert.equal(m.candidate,null);assert.equal(m.ready,false);
 assert.deepEqual(familyStages(151),[151]);assert.equal(cardModel(p,151).evolution,undefined);
});
test('stone evolution reports the selected stage cost and remains subject to simulation funds',()=>{
 const p=park();addPokemon(p,25);const m=cardModel(p,25,25);
 assert.ok(m.ready);assert.equal(m.evolution.cost,200);assert.equal(m.evolution.item,'천둥의돌');
 p.money=199;assert.equal(action(p,'evolve',{id:m.candidate.id}).ok,false);
 p.money=200;assert.ok(action(p,'evolve',{id:m.candidate.id}).ok);assert.equal(m.candidate.species,26);assert.equal(p.money,0);
});
