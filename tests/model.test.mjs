import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../src/model.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/learning.json',import.meta.url),'utf8'));
const src=fs.existsSync(new URL('../original/output/learning_sequence.jsonl',import.meta.url))?fs.readFileSync(new URL('../original/output/learning_sequence.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse):null;
const ids=new Set(data.sentences.map(s=>s.id));
test('all 972 IDs, order, original strings, positions, review dependency',()=>{
 assert.equal(data.sentences.length,972);assert.equal(ids.size,972);assert.equal(Object.keys(data.words).length,972);
 let slots=0;let introduced=new Set();
 data.sentences.forEach((s,i)=>{assert.equal(s.order,i+1);assert.equal(s.chunks.map(c=>c.text).join(''),s.ja);if(src){const r=src[i];assert.equal(s.ja,r.sentence_ja);assert.equal(s.ko,r.sentence_ko);assert.equal(s.reading,r.sentence_reading);assert.equal(s.id,String(r.source_word_id));for(const u of r.usage_forms){const chunk=s.chunks.find(c=>c.start===u.start&&c.end===u.end);assert.equal(chunk.text,u.surface);assert.equal(chunk.wordId,String(u.word_id));assert.equal(chunk.role,u.role);}}for(const w of s.studyWords){assert.ok(ids.has(w.id));if(w.role==='review'){assert.ok(introduced.has(w.id));slots++;}}introduced.add(s.id);});assert.equal(slots,1941)
});
test('exact kanji-only ruby; original sentence reading round trip',()=>{const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));for(const s of data.sentences){let reading='';let n=0;for(const ch of s.chunks){assert.equal(ch.parts.map(p=>p.text).join(''),ch.text);for(const p of ch.parts){if(p.reading){assert.match(p.text,/^[\u3400-\u4dbf\u4e00-\u9fff々〆]+$/);assert.match(p.reading,/^[ぁ-ゖァ-ヶー]+$/);n+=p.text.length;}reading+=p.reading||p.text;}}assert.equal(hira(reading),hira(s.reading),s.order);assert.equal(n,[...s.ja.matchAll(/[\u3400-\u4dbf\u4e00-\u9fff々〆]/g)].length)}});
for(const [n,days,last] of [[1,972,1],[20,49,12],[50,20,22],[972,1,972]])test(`schedule ${n} per day`,()=>{assert.equal(M.dayCount(n),days);const start='2026-12-21';let all=[];for(let i=0;i<days;i++){let a=M.daySlice(data.sentences,start,n,M.addDays(start,i));assert.equal(a.length,i===days-1?last:n);all.push(...a)}assert.deepEqual(all.map(x=>x.id),data.sentences.map(x=>x.id))});
test('date boundaries leap, month and year',()=>{assert.equal(M.addDays('2026-12-31',1),'2027-01-01');assert.equal(M.addDays('2028-02-28',1),'2028-02-29');assert.equal(M.addDays('2028-02-29',1),'2028-03-01');assert.equal(M.addDays('2026-01-31',1),'2026-02-01');assert.equal(M.validDate('2026-02-30'),false);assert.equal(M.clampDate('2026-12-21',20,'2028-01-01'),'2027-02-07');assert.match(M.today(),/^\d{4}-\d{2}-\d{2}$/)});
test('exclusive state and toggle back, plan changes preserve record',()=>{let s=M.defaults();let id=data.sentences[0].id;s.sentenceStates=M.toggleState(s.sentenceStates,id,'known');assert.equal(M.stateOf(s.sentenceStates,id),'known');s.sentenceStates=M.toggleState(s.sentenceStates,id,'unknown');assert.equal(M.stateOf(s.sentenceStates,id),'unknown');s.perDay=50;s.start='2026-11-30';s=M.validateState(s,ids);assert.equal(s.sentenceStates[id],'unknown');assert.equal(M.summary(data.sentences.slice(0,50),s.sentenceStates).percent,2);assert.equal(M.stateOf(s.wordStates,id),'new');s.sentenceStates=M.toggleState(s.sentenceStates,id,'unknown');assert.equal(M.stateOf(s.sentenceStates,id),'new')});
test('every date word scope, dedup, designated IDs only',()=>{for(let i=0;i<972;i+=20){const sentences=data.sentences.slice(i,i+20);for(const scope of ['all','target','review']){const cards=M.wordCards(sentences,scope);assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);const expected=new Set(sentences.flatMap(s=>s.studyWords.filter(w=>scope==='all'||scope===w.role).map(w=>w.id)));assert.deepEqual(new Set(cards.map(c=>c.id)),expected)}}});
test('import roundtrip and reject malformed version, settings, IDs, dates and positions',()=>{let s=M.defaults();const id=data.sentences[0].id;s.sentenceStates[id]='known';s.wordStates[id]='unknown';s.positions[M.positionKey(s.lastDate,s.flash)]={id,index:0};assert.deepEqual(M.validateState(JSON.parse(JSON.stringify(s)),ids),s);for(const x of [{...s,version:2},{...s,perDay:0},{...s,perDay:973},{...s,start:'2026-02-30'},{...s,study:{ruby:'true'}},{...s,wordStates:{bad:'known'}},{...s,positions:{bad:{id,index:0}}},{...s,flash:{...s.flash,first:'xx'}}])assert.throws(()=>M.validateState(x,ids))});
test('dictionary source coverage, URL encoding',()=>{assert.equal(Object.keys(data.kanji).length,700);for(const w of Object.values(data.words)){assert.ok(w.reading&&w.ko);for(const k of w.kanji)assert.ok(data.kanji[k]);}assert.equal(M.naverUrl('確認'),'https://ja.dict.naver.com/#/search?query=%E7%A2%BA%E8%AA%8D')});

test('shuffle is a non-mutating permutation confined to the chosen day',()=>{
 const start='2026-12-21';
 for(const n of [1,20,50,972]){
  for(let i=0;i<M.dayCount(n);i++){
   const day=M.daySlice(data.sentences,start,n,M.addDays(start,i)),original=day.map(s=>s.id);
   const shuffled=M.shuffleIds(day,()=>0.9999);
   assert.equal(shuffled.length,original.length);
   assert.deepEqual(new Set(shuffled),new Set(original));
   assert.deepEqual(day.map(s=>s.id),original);
   if(day.length>1)assert.notDeepEqual(shuffled,original);
   assert.deepEqual(M.applyOrder(day,shuffled).map(s=>s.id),shuffled);
   assert.deepEqual(M.applyOrder(day,null).map(s=>s.id),original);
  }
 }
});
test('flash word scope shuffle preserves unique IDs, roles, filter membership',()=>{
 const day=data.sentences.slice(20,40);
 for(const scope of ['all','target','review']){
  const words=M.wordCards(day,scope),roles=new Map(words.map(c=>[c.id,c.role]));
  const visible=words.filter((c,i)=>i%2===0).map(c=>c.id);
  const shuffled=M.shuffleIds(words,()=>0.9999,visible),reordered=M.applyOrder(words,shuffled);
  assert.equal(reordered.length,words.length);
  assert.equal(new Set(shuffled).size,words.length);
  assert.deepEqual(new Set(shuffled),new Set(words.map(c=>c.id)));
  for(const card of reordered)assert.equal(card.role,roles.get(card.id));
  const filtered=reordered.filter(c=>visible.includes(c.id)).map(c=>c.id);
  assert.deepEqual(new Set(filtered),new Set(visible));
  if(visible.length>1)assert.notDeepEqual(filtered,visible);
 }
});
test('persist per-date independent order, old backups migrate, imported malformed order rejected',()=>{
 const s=M.defaults(),a=s.start,b=M.addDays(a,1);
 const sk=M.shuffleKey(a,'study'),fk=M.shuffleKey(a,'sentence'),wk=M.shuffleKey(a,'word','review'),next=M.shuffleKey(b,'study');
 assert.equal(new Set([sk,fk,wk,next]).size,4);
 const original=data.sentences.slice(0,20),id=original[0].id;
 s.sentenceStates[id]='known';s.wordStates[id]='unknown';
 s.shuffleOrders[sk]=M.shuffleIds(original,()=>0.9999);
 s.shuffleOrders[fk]=M.shuffleIds(original,()=>0);
 const restored=M.validateState(JSON.parse(JSON.stringify(s)),ids);
 assert.deepEqual(restored,s);
 assert.equal(restored.shuffleOrders[next],undefined);
 const old={...s};delete old.shuffleOrders;
 const migrated=M.validateState(old,ids);
 assert.deepEqual(migrated.shuffleOrders,{});
 assert.equal(migrated.sentenceStates[id],'known');assert.equal(migrated.wordStates[id],'unknown');
 for(const shuffleOrders of [{bad:[id]},{[sk]:[id,id]},{[wk]:['not-real']},{[fk]:'bad'},null]){
  assert.throws(()=>M.validateState({...s,shuffleOrders},ids));
 }
 // A saved order from a different range cannot introduce items outside the actual input.
 const newDay=data.sentences.slice(20,40);
 assert.deepEqual(M.applyOrder(newDay,s.shuffleOrders[sk]).map(c=>c.id),newDay.map(c=>c.id));
});

test('meaning-first reveal can repeat independently without changing saved records or shuffle order',()=>{
 const state=M.defaults(),[a,b]=data.sentences.slice(0,2).map(s=>s.id);
 state.study.meaning=true;state.study.meaningFirst=true;
 state.sentenceStates[a]='known';state.sentenceStates[b]='unknown';
 state.shuffleOrders[M.shuffleKey(state.start,'study')]=[b,a];
 const before=JSON.stringify(state);
 assert.equal(M.isMeaningFirst(state.study),true);
 assert.equal(M.isMeaningFirst({...state.study,meaning:false}),false);
 assert.equal(M.isMeaningFirst({...state.study,meaningFirst:false}),false);
 const empty=new Set();
 const first=M.toggleRevealed(empty,a);
 assert.deepEqual([...empty],[]);
 assert.deepEqual([...first],[a]);
 const both=M.toggleRevealed(first,b);
 const hidden=M.toggleRevealed(both,a);
 assert.equal(hidden.has(a),false);assert.equal(hidden.has(b),true);
 const again=M.toggleRevealed(hidden,a);
 assert.equal(again.has(a),true);assert.equal(again.has(b),true);
 assert.equal(M.toggleRevealed(again,b).has(b),false);
 assert.equal(JSON.stringify(state),before);
});

test('swipe evaluates only sufficiently horizontal gestures, not taps or vertical scroll',()=>{
 assert.equal(M.swipeStatus(100,10),'known');
 assert.equal(M.swipeStatus(-100,-10),'unknown');
 for(const [x,y] of [[0,0],[10,2],[45,0],[70,70],[-40,100],[12,-140]])assert.equal(M.swipeStatus(x,y),null);
});
test('swipe sets an explicit rating and advances in shuffled order without toggling a known rating off',()=>{
 const ordered=[{id:'b'},{id:'a'},{id:'c'}],states={a:'known'};
 const first=M.rateSwipe(ordered,states,'b','unknown','all');
 assert.deepEqual(first.states,{a:'known',b:'unknown'});
 assert.deepEqual(first.position,{id:'a',index:1});
 const second=M.rateSwipe(ordered,first.states,'a','known','all');
 assert.equal(second.states.a,'known');
 assert.deepEqual(second.position,{id:'c',index:2});
 const last=M.rateSwipe(ordered,second.states,'c','known','all');
 assert.deepEqual(last.position,{id:'c',index:2});
 assert.deepEqual(states,{a:'known'});
 assert.deepEqual(ordered.map(c=>c.id),['b','a','c']);
});
test('swipe respects filtered deck including disappearance, last remaining card and empty result',()=>{
 const ordered=[{id:'b'},{id:'a'},{id:'c'}],states={a:'known'};
 const first=M.rateSwipe(ordered,states,'b','known','new');
 assert.deepEqual(first.position,{id:'c',index:0});
 const last=M.rateSwipe(ordered,first.states,'c','unknown','new');
 assert.equal(last.position,null);
 const known=M.rateSwipe(ordered,{a:'known',c:'known'},'c','unknown','known');
 assert.deepEqual(known.position,{id:'a',index:0});
 assert.equal(M.rateSwipe(ordered,states,'a','unknown','new'),null);
});

test('all 972 literal translations have exactly one colored span per designated Japanese occurrence, in source order',()=>{
 const translations=JSON.parse(fs.readFileSync(new URL('../src/literal-ko.json',import.meta.url),'utf8'));
 assert.deepEqual(new Set(Object.keys(translations)),ids);
 for(const s of data.sentences){
  const annotated=translations[s.id];
  assert.equal([...annotated.matchAll(/\[([^\[\]]+)\]/g)].length,s.chunks.filter(c=>c.role==='target'||c.role==='review').length,s.order);
  const parts=M.translationParts(annotated,s);
  assert.equal(parts.map(p=>p.text).join(''),annotated.replace(/[\[\]]/g,''),s.order);
  assert.deepEqual(parts.filter(p=>p.role).map(p=>p.role),s.chunks.filter(c=>c.role==='target'||c.role==='review').map(c=>c.role),s.order);
 }
 const s=data.sentences[8];
 assert.equal(M.translationParts(translations[s.id],s).map(p=>p.text).join(''),'활동의 내용을 이번에도 알린다.');
 assert.deepEqual(M.translationParts(translations[s.id],s).filter(p=>p.role).map(p=>p.text),['활동','내용','이번']);
});

test('ordinary Japanese words are searchable without splitting ruby runs or replacing designated chunks',()=>{
 const gaps=JSON.parse(fs.readFileSync(new URL('../src/general-words.json',import.meta.url),'utf8'));
 for(const s of data.sentences){
  for(const c of s.chunks)if(!c.wordId)assert.ok(Object.hasOwn(gaps,c.text));
  const chunks=M.dictionaryChunks(s.chunks,gaps);
  assert.equal(chunks.map(c=>c.text).join(''),s.ja,s.order);
  assert.equal(chunks.flatMap(c=>c.parts).map(p=>p.reading||p.text).join(''),s.chunks.flatMap(c=>c.parts).map(p=>p.reading||p.text).join(''),s.order);
  assert.deepEqual(chunks.filter(c=>c.role==='target'||c.role==='review').map(c=>c.wordId),s.chunks.filter(c=>c.role==='target'||c.role==='review').map(c=>c.wordId),s.order);
  for(const c of chunks)if(c.role==='general'&&c.clickable)assert.ok(/[\p{Letter}\p{Number}]/u.test(c.text));
 }
 assert.ok(M.dictionaryChunks(data.sentences[2].chunks,gaps).some(c=>c.text==='もう一度'&&c.role==='general'&&c.clickable));
});
