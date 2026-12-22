export const TOTAL=972;
export const STORAGE='jlpt-n3-study-v1';
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function validDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s}
export function addDays(d,n){const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)}
export const dayCount=n=>Math.ceil(TOTAL/n);
export const dayIndex=(start,date)=>Math.round((Date.parse(date)-Date.parse(start))/86400000);
export const clampDate=(start,n,date)=>addDays(start,Math.max(0,Math.min(dayCount(n)-1,dayIndex(start,date))));
export const daySlice=(sentences,start,n,date)=>{const i=dayIndex(start,date);return i<0||i>=dayCount(n)?[]:sentences.slice(i*n,(i+1)*n)};
export function summary(list,states){let known=0,unknown=0;for(const s of list){if(states[s.id]==='known')known++;if(states[s.id]==='unknown')unknown++}return {known,unknown,untested:list.length-known-unknown,percent:list.length?Math.round((known+unknown)*100/list.length):0}}
/** @param {{meaning:boolean,meaningFirst:boolean}} study */
export const isMeaningFirst=study=>study.meaning&&study.meaningFirst;
/** @param {Set<string>} revealed @param {string} id @returns {Set<string>} */
export function toggleRevealed(revealed,id){
 const next=new Set(revealed);
 if(next.has(id))next.delete(id);else next.add(id);
 return next;
}
export const stateOf=(states,id)=>states[id]||'new';
export const toggleState=(states,id,status)=>{const next={...states};if(next[id]===status)delete next[id];else next[id]=status;return next};
export const fits=(states,id,filter)=>filter==='all'||stateOf(states,id)===filter;
/** @param {number} dx @param {number} dy @returns {'known'|'unknown'|null} */
export function swipeStatus(dx,dy){
 if(Math.abs(dx)<=45||Math.abs(dx)<=Math.abs(dy)*1.3)return null;
 return dx>0?'known':'unknown';
}
/** A swipe explicitly sets a rating (never toggles it off), then advances within the active filtered order.
 * @param {{id:string}[]} ordered
 * @param {Record<string,'known'|'unknown'>} states
 * @param {string} id
 * @param {'known'|'unknown'} status
 * @param {string} filter
 */
export function rateSwipe(ordered,states,id,status,filter){
 const previous=ordered.filter(c=>fits(states,c.id,filter));
 const index=previous.findIndex(c=>c.id===id);
 if(index<0)return null;
 const nextStates={...states,[id]:status};
 const remaining=ordered.filter(c=>fits(nextStates,c.id,filter));
 const target=previous[index+1]|| (fits(nextStates,id,filter)?previous[index]:previous[index-1]);
 const nextIndex=target?remaining.findIndex(c=>c.id===target.id):-1;
 return {states:nextStates,position:nextIndex<0?null:{id:remaining[nextIndex].id,index:nextIndex}};
}

export function wordCards(sentences,scope){
 const seen=new Map();
 const targets=new Set(sentences.flatMap(s=>s.studyWords.filter(w=>w.role==='target').map(w=>w.id)));
 for(const s of sentences)for(const w of s.studyWords){
  if(scope==='target'&&w.role!=='target'||scope==='review'&&w.role!=='review')continue;
  if(!seen.has(w.id))seen.set(w.id,{id:w.id,role:scope==='review'?'review':targets.has(w.id)?'target':'review'});
 }
 return [...seen.values()];
}
// Orders are stored by date, screen/type and word scope; original data is never mutated.
export const shuffleKey=(date,type,scope='all')=>[date,type,type==='word'?scope:'all'].join('|');
/** @template {{id: string}} T
 * @param {T[]} items
 * @param {string[] | null | undefined} order
 * @returns {T[]}
 */
export function applyOrder(items,order){
 if(!order?.length)return items;
 const remaining=new Map(items.map(item=>[item.id,item]));
 const result=[];
 for(const id of order){if(remaining.has(id)){result.push(remaining.get(id));remaining.delete(id)}}
 return [...result,...remaining.values()];
}
/** @param {{id:string}[]} items
 * @param {()=>number} random
 * @param {string[] | null} visibleIds
 * @returns {string[]}
 */
export function shuffleIds(items,random=Math.random,visibleIds=null){
 const original=items.map(item=>item.id),ids=[...original];
 for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 // Do not leave a multi-item visible list unchanged, even if random happened to return the same order.
 const visible=visibleIds?new Set(visibleIds):null;
 const before=original.filter(id=>!visible||visible.has(id)),after=ids.filter(id=>!visible||visible.has(id));
 if(before.length>1&&before.every((id,i)=>id===after[i])){
  const a=ids.indexOf(after[0]),b=ids.indexOf(after[1]);[ids[a],ids[b]]=[ids[b],ids[a]];
 }
 return ids;
}
export function defaults(){let t=today();return {version:1,start:t,perDay:20,lastDate:t,sentenceStates:{},wordStates:{},study:{ruby:true,meaning:true,meaningFirst:false},flash:{type:'sentence',scope:'all',ruby:true,meaning:true,first:'ja',filter:'all'},positions:{},shuffleOrders:{}}}
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const bool=(o,k)=>typeof o[k]==='boolean';
const one=(x,values)=>values.includes(x);
export function validateState(s,ids){
 if(!plain(s)||s.version!==1||!validDate(s.start)||!validDate(s.lastDate)||!Number.isInteger(s.perDay)||s.perDay<1||s.perDay>TOTAL||!validDate(addDays(s.start,dayCount(s.perDay)-1)))throw Error('지원되지 않는 버전 또는 학습 계획입니다.');
 for(const k of ['sentenceStates','wordStates']){if(!plain(s[k])||Object.entries(s[k]).some(([id,v])=>!ids.has(id)||!one(v,['known','unknown'])))throw Error('올바르지 않은 학습 상태입니다.')}
 if(!plain(s.study)||!['ruby','meaning','meaningFirst'].every(k=>bool(s.study,k)))throw Error('문장 설정이 올바르지 않습니다.');
 let f=s.flash;if(!plain(f)||!one(f.type,['sentence','word'])||!one(f.scope,['all','target','review'])||!one(f.first,['ja','ko'])||!one(f.filter,['all','new','unknown','known'])||!bool(f,'ruby')||!bool(f,'meaning'))throw Error('플래시카드 설정이 올바르지 않습니다.');
 if(!plain(s.positions)||Object.entries(s.positions).some(([k,v])=>{const [d,t,scope,filter,...rest]=k.split('|');return rest.length||!validDate(d)||!one(t,['sentence','word'])||!one(scope,['target','review','all'])||!one(filter,['all','new','unknown','known'])||!plain(v)||!ids.has(v.id)||!Number.isInteger(v.index)||v.index<0||v.index>=TOTAL;}))throw Error('카드 위치 정보가 올바르지 않습니다.');
 const shuffleOrders=s.shuffleOrders===undefined?{}:s.shuffleOrders;
 if(!plain(shuffleOrders)||Object.entries(shuffleOrders).some(([k,v])=>{
  const [d,t,scope,...rest]=k.split('|');
  return rest.length||!validDate(d)||!one(t,['study','sentence','word'])||!one(scope,t==='word'?['target','review','all']:['all'])||!Array.isArray(v)||v.length>TOTAL||new Set(v).size!==v.length||v.some(id=>!ids.has(id));
 }))throw Error('랜덤 순서 정보가 올바르지 않습니다.');
 return {version:1,start:s.start,perDay:s.perDay,lastDate:clampDate(s.start,s.perDay,s.lastDate),sentenceStates:{...s.sentenceStates},wordStates:{...s.wordStates},study:{ruby:s.study.ruby,meaning:s.study.meaning,meaningFirst:s.study.meaningFirst},flash:{type:f.type,scope:f.scope,ruby:f.ruby,meaning:f.meaning,first:f.first,filter:f.filter},positions:{...s.positions},shuffleOrders:{...shuffleOrders}}
}
export const positionKey=(date,f)=>[date,f.type,f.type==='sentence'?'all':f.scope,f.filter].join('|');
export const naverUrl=word=>'https://ja.dict.naver.com/#/search?query='+encodeURIComponent(word);

// Keep authored Japanese word order; each bracketed translation span maps to its source chunk.
export function translationParts(annotated,sentence){
 const roles=sentence.chunks.filter(c=>c.role==='target'||c.role==='review');
 if(typeof annotated!=='string')return [{text:sentence.ko,role:undefined}];
 const parts=[];let i=0,pos=0;
 for(const m of annotated.matchAll(/\[([^\[\]]+)\]/g)){
  if(m.index>pos)parts.push({text:annotated.slice(pos,m.index),role:undefined});
  parts.push({text:m[1],role:roles[i++]?.role});pos=m.index+m[0].length;
 }
 if(pos<annotated.length)parts.push({text:annotated.slice(pos),role:undefined});
 if(i!==roles.length)return [{text:sentence.ko,role:undefined}];
 return parts;
}

// Split unannotated gaps into Japanese word-like segments without cutting a ruby reading.
// Study chunks stay intact; ordinary words are dictionary-search-only.
export function dictionaryChunks(chunks,gapTokens){
 const result=[];
 for(const chunk of chunks){
  if(chunk.wordId){result.push({...chunk,query:chunk.text,clickable:true});continue}
  const boundaries=new Set([0,chunk.text.length]),queries=new Map();
  let tokenOffset=0;
  const tokens=Object.hasOwn(gapTokens,chunk.text)?gapTokens[chunk.text]:[[chunk.text,chunk.text]];
  for(const [surface,base] of tokens){
   const end=tokenOffset+surface.length;
   boundaries.add(tokenOffset);boundaries.add(end);
   queries.set(tokenOffset+':'+end,base);
   tokenOffset=end;
  }
  let offset=0;
  for(const p of chunk.parts){
   if(p.reading)for(let k=offset+1;k<offset+p.text.length;k++)boundaries.delete(k);
   offset+=p.text.length;
  }
  const points=[...boundaries].sort((a,b)=>a-b);
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],text=chunk.text.slice(a,b);
   const parts=[];let off=0;
   for(const p of chunk.parts){
    const start=Math.max(a,off),end=Math.min(b,off+p.text.length);
    if(start<end)parts.push({...p,text:p.text.slice(start-off,end-off)});
    off+=p.text.length;
   }
   result.push({text,parts,start:chunk.start+a,end:chunk.start+b,role:'general',query:queries.get(a+':'+b)||text,clickable:/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Letter}\p{Number}]/u.test(text)});
  }
 }
 return result;
}
