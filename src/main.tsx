import React,{useState,useEffect,useMemo,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import * as M from './model.js';
import './style.css';
import literalKo from './literal-ko.json';
import generalWords from './general-words.json';
type Role='target'|'review'|'general';
type Status='known'|'unknown';
type Filter='all'|'new'|'known'|'unknown';
type Part={text:string;reading?:string};
type Chunk={text:string;parts:Part[];wordId?:string;role?:Role;start:number;end:number};
type Sentence={id:string;order:number;ja:string;ko:string;reading:string;chunks:Chunk[];studyWords:{id:string;role:Role}[]};
type Word={id:string;headword:string;reading:string;ko:string;parts:Part[];kanji:string[]};
type Kanji={ko:{comment:string;reading:string}[];on:string[];kun:string[]};
type Data={version:number;sentences:Sentence[];words:Record<string,Word>;kanji:Record<string,Kanji>};
type States=Record<string,Status>;
type Study={ruby:boolean;meaning:boolean;meaningFirst:boolean};
type Flash={type:'sentence'|'word';scope:'all'|'target'|'review';ruby:boolean;meaning:boolean;first:'ja'|'ko';filter:Filter};
type State={version:1;start:string;perDay:number;lastDate:string;sentenceStates:States;wordStates:States;study:Study;flash:Flash;positions:Record<string,{id:string;index:number}>;shuffleOrders:Record<string,string[]>};
type DictSelection={id?:string;surface:string;query?:string};
const filters:{label:string;v:Filter}[]=[{label:'전체',v:'all'},{label:'미학습',v:'new'},{label:'모른다',v:'unknown'},{label:'안다',v:'known'}];
const formatDate=(d:string)=>new Intl.DateTimeFormat('ko-KR',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric',weekday:'short'}).format(new Date(d+'T00:00:00Z'));
function Toggle({label,on,change}:{label:string;on:boolean;change:()=>void}){return <button className="toggle" role="switch" aria-checked={on} onClick={change}><span>{label}</span><span className={'track '+(on?'on':'')}><span/></span></button>}
function Segmented<T extends string>({options,value,onChange,label}:{options:{label:string;v:T}[];value:T;onChange:(v:T)=>void;label:string}){return <div role="group" aria-label={label} className="segments">{options.map(o=><button key={o.v} aria-pressed={value===o.v} className={value===o.v?'active':''} onClick={()=>onChange(o.v)}>{o.label}</button>)}</div>}
function ShuffleControls({shuffled,canShuffle,onShuffle,onReset}:{shuffled:boolean;canShuffle:boolean;onShuffle:()=>void;onReset:()=>void}){
 return <div className="order-controls" role="group" aria-label="학습 순서">
  <span className="order-label" role="status">{shuffled?'랜덤 순서':'기본 순서'}</span>
  <button className="secondary shuffle-button" disabled={!canShuffle} onClick={onShuffle}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h2.3c5.3 0 8.1 12 13.4 12H21m-4-4 4 4-4 4M3 18h2.3c5.3 0 8.1-12 13.4-12H21m-4-4 4 4-4 4"/></svg> 랜덤화</button>
  {shuffled&&<button className="secondary" onClick={onReset}>기본 순서로</button>}
 </div>
}
function Legend(){return <div className="legend"><span className="target"><i/> 신규 단어</span><span className="review"><i/> 복습 단어</span></div>}
function Parts({parts}:{parts:Part[]}){return <>{parts.map((p,i)=>p.reading?<ruby key={i}>{p.text}<rt>{p.reading}</rt></ruby>:<React.Fragment key={i}>{p.text}</React.Fragment>)}</>}
function Japanese({chunks,ruby,onWord}:{chunks:Chunk[];ruby:boolean;onWord?:(d:DictSelection)=>void}){
 const words=M.dictionaryChunks(chunks,generalWords);
 return <div lang="ja" className={'japanese '+(!ruby?'no-ruby':'')}><span className="sr-only">{chunks.map(ch=>ch.text).join('')}</span>{words.map((ch,i)=>ch.clickable&&onWord?<button key={i} className={'word '+(ch.role||'general')} onClick={e=>{e.stopPropagation();onWord(ch.role==='target'||ch.role==='review'?{id:ch.wordId,surface:ch.text}:{surface:ch.text,query:ch.query})}} aria-label={ch.text+' 사전'}><Parts parts={ch.parts}/></button>:<span key={i}><Parts parts={ch.parts}/></span>)}</div>
}
function Translation({sentence,word,role,className}:{sentence?:Sentence;word?:Word;role?:Role;className:string}){
 if(!sentence)return <p className={className}><span className={role}>{word?.ko||'정보 없음'}</span></p>;
 const parts=M.translationParts((literalKo as Record<string,string>)[sentence.id],sentence);
 return <p className={className}>{parts.map((part,i)=><span key={i} className={part.role}>{part.text}</span>)}</p>;
}
function Rate({state,onRate}:{state:string;onRate:(s:Status)=>void}){return <div className="rate"><button className={'known '+(state==='known'?'selected':'')} aria-pressed={state==='known'} onClick={()=>onRate('known')}>안다</button><button className={'unknown '+(state==='unknown'?'selected':'')} aria-pressed={state==='unknown'} onClick={()=>onRate('unknown')}>모른다</button></div>}
function Dictionary({data,selection,close}:{data:Data;selection:DictSelection;close:()=>void}){const ref=useRef<HTMLDialogElement>(null);const w=selection.id?data.words[selection.id]:undefined;const query=w?.headword||selection.query||selection.surface;useEffect(()=>{ref.current?.showModal()},[]);return <dialog ref={ref} className="dictionary" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}><div className="dict-content"><div className="dict-top"><h2 lang="ja">{w?.headword||selection.surface} {w&&<small>（{w.reading}）</small>}</h2><button className="icon-button" aria-label="사전 닫기" onClick={close}>×</button></div>{w&&<><p className="dict-meaning">{w.ko||'정보 없음'}</p>{selection.surface!==w.headword&&<p className="muted">예문 내 활용형: <span lang="ja">{selection.surface}</span></p>}{w.kanji.length>0&&<div className="kanji-list">{w.kanji.map(c=>{const k=data.kanji[c];return <section key={c} className="kanji-row"><div className="kanji" lang="ja">{c}</div><dl><dt>한국 훈음</dt><dd>{k?.ko.map(x=>x.comment||('음: '+x.reading+' (훈 정보 없음)')).join(' · ')||'정보 없음'}</dd><dt>일본 음독</dt><dd lang="ja">{k?.on.join('、')||'정보 없음'}</dd><dt>일본 훈독</dt><dd lang="ja">{k?.kun.join('、')||'정보 없음'}</dd></dl></section>})}</div>}</>}<a className="primary external" href={M.naverUrl(query)} target="_blank" rel="noopener noreferrer">네이버 일본어 사전에서 검색</a></div></dialog>}
function App({data}:{data:Data}){
 const ids=useMemo(()=>new Set(data.sentences.map(s=>s.id)),[data]);
 const [notice,setNotice]=useState('');
 const [state,setState]=useState<State>(()=>{try{const saved=localStorage.getItem(M.STORAGE);if(saved)return M.validateState(JSON.parse(saved),ids) as State}catch{setTimeout(()=>setNotice('저장된 기록이 올바르지 않아 기본 설정으로 시작했습니다.'),0)}return M.defaults() as State});
 const [screen,setScreen]=useState<'dates'|'study'|'flash'|'settings'>('dates');
 const [filter,setFilter]=useState<Filter>('all');
 const [revealed,setRevealed]=useState<Set<string>>(new Set());
 const [dict,setDict]=useState<DictSelection|null>(null);
 const [saveError,setSaveError]=useState(false);
 const [flipped,setFlipped]=useState(false);
 const [swipeNotice,setSwipeNotice]=useState('');
 const [motion,setMotion]=useState({x:0,dragging:false,leaving:false});
 const swipeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [countInput,setCountInput]=useState(String(state.perDay));
 const [showImport,setShowImport]=useState(false);
 const fileRef=useRef<HTMLInputElement>(null);
 const date=state.lastDate;const totalDays=M.dayCount(state.perDay),idx=M.dayIndex(state.start,date);
 const list=useMemo(()=>M.daySlice(data.sentences,state.start,state.perDay,date) as Sentence[],[data,state.start,state.perDay,date]);
 const info=M.summary(list,state.sentenceStates);
 const studyShuffleKey=M.shuffleKey(date,'study');
 const studyOrder=state.shuffleOrders[studyShuffleKey];
 const orderedStudy=M.applyOrder(list,studyOrder) as Sentence[];
 const visibleStudy=orderedStudy.filter(s=>M.fits(state.sentenceStates,s.id,filter));
 const flash=state.flash;
 const flashCards=useMemo(()=>flash.type==='sentence'?list.map(s=>({id:s.id,role:'target' as Role})):(M.wordCards(list,flash.scope) as {id:string;role:Role}[]).sort((a,b)=>data.sentences.findIndex(s=>s.id===a.id)-data.sentences.findIndex(s=>s.id===b.id)),[list,flash.type,flash.scope]);
 const flashStates=flash.type==='sentence'?state.sentenceStates:state.wordStates;
 const flashShuffleKey=M.shuffleKey(date,flash.type,flash.scope);
 const flashOrder=state.shuffleOrders[flashShuffleKey];
 const orderedFlash=M.applyOrder(flashCards,flashOrder) as {id:string;role:Role}[];
 const cards=orderedFlash.filter(c=>M.fits(flashStates,c.id,flash.filter));
 const posKey=M.positionKey(date,flash),saved=state.positions[posKey];
 const found=cards.findIndex(c=>c.id===saved?.id),cardIndex=found>=0?found:Math.min(saved?.index||0,Math.max(cards.length-1,0));
 const card=cards[cardIndex],cardSentence=flash.type==='sentence'?list.find(s=>s.id===card?.id):undefined,cardWord=flash.type==='word'?data.words[card?.id]:undefined;
 const japaneseSide=(flash.first==='ja')!==flipped;
 useEffect(()=>{setMotion({x:0,dragging:false,leaving:false});pointer.current=null;return()=>{if(swipeTimer.current!==null){clearTimeout(swipeTimer.current);swipeTimer.current=null}}},[screen,date,flash.type,flash.scope,flash.filter,flash.first,card?.id,flashOrder]);
 useEffect(()=>{try{localStorage.setItem(M.STORAGE,JSON.stringify(state));setSaveError(false)}catch{setSaveError(true)}},[state]);
 useEffect(()=>{setFlipped(false)},[date,flash.type,flash.scope,flash.filter,flash.first,card?.id]);
 useEffect(()=>{setRevealed(new Set());setFilter('all')},[date]);
 useEffect(()=>{if(screen==='flash'&&card&&(saved?.id!==card.id||saved?.index!==cardIndex)){setState(s=>({...s,positions:{...s.positions,[posKey]:{id:card.id,index:cardIndex}}}))}},[screen,posKey,card?.id,cardIndex,saved?.id,saved?.index]);
 function changeStudyOrder(reset=false){
  const order=reset?null:M.shuffleIds(orderedStudy,Math.random,visibleStudy.map(s=>s.id));
  setState(s=>{const shuffleOrders={...s.shuffleOrders};if(order)shuffleOrders[studyShuffleKey]=order;else delete shuffleOrders[studyShuffleKey];return {...s,shuffleOrders}});
 }
 function changeFlashOrder(reset=false){
  const order=reset?null:M.shuffleIds(orderedFlash,Math.random,cards.map(c=>c.id));
  const reordered=M.applyOrder(flashCards,order).filter(c=>M.fits(flashStates,c.id,flash.filter));
  setState(s=>{
   const shuffleOrders={...s.shuffleOrders},positions={...s.positions};
   if(order)shuffleOrders[flashShuffleKey]=order;else delete shuffleOrders[flashShuffleKey];
   if(reordered.length)positions[posKey]={id:reordered[0].id,index:0};else delete positions[posKey];
   return {...s,shuffleOrders,positions};
  });
  setFlipped(false);
 }
 function moveCard(step:number){if(swipeTimer.current!==null)return;const i=cardIndex+step;if(i>=0&&i<cards.length){setState(s=>({...s,positions:{...s.positions,[posKey]:{id:cards[i].id,index:i}}}));setFlipped(false)}}
 useEffect(()=>{if(screen!=='flash'||dict)return;const handler=(e:KeyboardEvent)=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement)return;if(e.key==='ArrowRight'){e.preventDefault();moveCard(1)}if(e.key==='ArrowLeft'){e.preventDefault();moveCard(-1)}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[screen,dict,cardIndex,cards,posKey]);
 function page(s:typeof screen){setScreen(s);window.scrollTo({top:0});if(s==='settings')setCountInput(String(state.perDay))}
 function openDate(d:string){setState(s=>({...s,lastDate:d}));page('study')}
 function setPlan(start:string,perDay:number){if(!M.validDate(start)||!Number.isInteger(perDay)||perDay<1||perDay>972||!M.validDate(M.addDays(start,M.dayCount(perDay)-1)))return;setState(s=>({...s,start,perDay,lastDate:M.clampDate(start,perDay,s.lastDate),shuffleOrders:start===s.start&&perDay===s.perDay?s.shuffleOrders:{}}))}
 function changeStudy<K extends keyof Study>(key:K,value:Study[K]){setState(s=>({...s,study:{...s.study,[key]:value}}));if(key==='meaningFirst')setRevealed(new Set())}
 function changeFlash<K extends keyof Flash>(key:K,value:Flash[K]){setState(s=>({...s,flash:{...s.flash,[key]:value}}))}
 function rate(id:string,status:Status,type:'sentence'|'word'){if(swipeTimer.current!==null)return;setState(s=>{const key=type==='sentence'?'sentenceStates':'wordStates';return {...s,[key]:M.toggleState(s[key],id,status)}})}
 function exportData(){const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='jlpt-n3-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('학습 기록을 내보냈습니다.')}
 async function importData(file?:File){if(!file)return;try{if(file.size>5_000_000)throw Error('파일이 너무 큽니다.');const parsed=M.validateState(JSON.parse(await file.text()),ids) as State;setState(parsed);setCountInput(String(parsed.perDay));setNotice('학습 기록을 가져왔습니다.');setShowImport(false)}catch(e){setNotice('가져오기 실패: '+(e instanceof Error?e.message:'잘못된 파일'))}if(fileRef.current)fileRef.current.value=''}
 const pointer=useRef<{x:number;y:number;id:number;cardId:string}|null>(null);
 const suppress=useRef(false);
 function swipeRate(id:string,status:Status){
  setState(s=>{
   const key=flash.type==='sentence'?'sentenceStates':'wordStates';
   const result=M.rateSwipe(orderedFlash,s[key],id,status,flash.filter);
   if(!result)return s;
   const positions={...s.positions};
   if(result.position)positions[posKey]=result.position;else delete positions[posKey];
   return {...s,[key]:result.states,positions};
  });
  setSwipeNotice(status==='known'?'안다로 평가했습니다.':'모른다로 평가했습니다.');
  setFlipped(false);
 }
 function startSwipe(e:React.PointerEvent<HTMLDivElement>){
  if(!e.isPrimary||e.button!==0||swipeTimer.current!==null)return;
  suppress.current=false;
  pointer.current=null;
  if(!card||(e.target instanceof Element&&e.target.closest('.flip-button')))return;
  pointer.current={x:e.clientX,y:e.clientY,id:e.pointerId,cardId:card.id};
 }
 function trackSwipe(e:React.PointerEvent<HTMLDivElement>){
  const p=pointer.current;if(!p||p.id!==e.pointerId)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(Math.abs(dx)>12||Math.abs(dy)>12)suppress.current=true;
  if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3){
   setMotion({x:dx,dragging:true,leaving:false});
   if(!e.currentTarget.hasPointerCapture(e.pointerId)){
    try{e.currentTarget.setPointerCapture(e.pointerId)}catch{/* pointer already ended */}
   }
  }else setMotion({x:0,dragging:false,leaving:false});
 }
 function finishSwipe(e:React.PointerEvent<HTMLDivElement>){
  const p=pointer.current;if(!p||p.id!==e.pointerId)return;
  pointer.current=null;
  const dx=e.clientX-p.x,dy=e.clientY-p.y,status=M.swipeStatus(dx,dy);
  if(status&&card?.id===p.cardId){
   suppress.current=true;
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const distance=window.innerWidth+e.currentTarget.offsetWidth;
   if(reduced){setMotion({x:0,dragging:false,leaving:false});swipeRate(p.cardId,status)}
   else {
    setMotion({x:status==='known'?distance:-distance,dragging:false,leaving:true});
    swipeTimer.current=setTimeout(()=>{swipeTimer.current=null;setMotion({x:0,dragging:false,leaving:false});swipeRate(p.cardId,status)},230);
   }
  }else{
   setMotion({x:0,dragging:false,leaving:false});
   if(Math.abs(dx)>12||Math.abs(dy)>12)suppress.current=true;
  }
 }
 function cancelSwipe(e:React.PointerEvent<HTMLDivElement>){
  if(pointer.current?.id===e.pointerId){pointer.current=null;suppress.current=true;setMotion({x:0,dragging:false,leaving:false})}
 }
 function stopSwipeClick(e:React.MouseEvent<HTMLDivElement>){
  // Ignore the synthetic pointer click after a drag; normal taps and keyboard clicks still work.
  if(suppress.current&&e.detail!==0){e.preventDefault();e.stopPropagation();suppress.current=false}
 }
 const currentToday=M.today();
 return <><header className="site-header"><div className="header-inner"><button className="brand" onClick={()=>page('dates')}><span className="brand-mark">N3</span><span>문장 복습</span></button><nav aria-label="메뉴"><button className={screen==='dates'?'nav-active':''} onClick={()=>page('dates')}>학습 목록</button><button className={screen==='settings'?'nav-active':''} onClick={()=>page('settings')}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm-2-5h4l.5 3 2 .9 2.6-1.5 2 3.5-2.2 2v2l2.2 2-2 3.5-2.6-1.5-2 .9-.5 3h-4l-.5-3-2-.9-2.6 1.5-2-3.5 2.2-2v-2l-2.2-2 2-3.5L7.5 7l2-.9Z"/></svg> 설정</button></nav></div></header>
 <main>{saveError&&<p role="alert" className="alert">브라우저 저장 공간을 사용할 수 없습니다. 설정에서 학습 기록을 내보내세요.</p>}
 {screen==='dates'&&<><div className="page-heading"><div><h1>날짜별 학습</h1><p className="muted">{totalDays}일 · 하루 {state.perDay}문장 · 총 972문장</p></div><button className="primary" onClick={()=>openDate(M.clampDate(state.start,state.perDay,currentToday))}>{currentToday>=state.start&&currentToday<=M.addDays(state.start,totalDays-1)?'오늘 학습':'가까운 학습일'}</button></div><div className="date-list"><div className="date-head"><span>학습일</span><span>아는 문장 / 모르는 문장 · 진행률</span></div>{Array.from({length:totalDays},(_,i)=>{const d=M.addDays(state.start,i),sl=data.sentences.slice(i*state.perDay,(i+1)*state.perDay),p=M.summary(sl,state.sentenceStates);return <button key={d} className={'date-row '+(d===currentToday?'today':'')} aria-current={d===date?'date':undefined} onClick={()=>openDate(d)}><div className="date-label"><strong>{formatDate(d)} {d===currentToday&&<span className="today-label">오늘</span>}</strong><span className="muted">{i+1}일차 · {sl.length}문장</span></div><div className="date-progress"><div className="date-metrics"><span className="green">안다 {p.known}</span><span className="red">모른다 {p.unknown}</span><strong>{p.percent}%</strong></div><div className="progress"><span style={{width:p.percent+'%'}}/></div></div><span className="chevron" aria-hidden="true">›</span></button>})}</div></>}
 {(screen==='study'||screen==='flash')&&<><div className="day-heading"><button className="back" onClick={()=>page(screen==='flash'?'study':'dates')}>‹ {screen==='flash'?'문장 학습':'학습 목록'}</button><div className="day-nav"><button className="icon-button" aria-label="이전 날짜" disabled={idx<=0} onClick={()=>screen==='flash'?setState(s=>({...s,lastDate:M.addDays(date,-1)})):openDate(M.addDays(date,-1))}>‹</button><div><h1>{formatDate(date)}</h1><p className="muted">{idx+1}일차 · {list.length}문장</p></div><button className="icon-button" aria-label="다음 날짜" disabled={idx>=totalDays-1} onClick={()=>screen==='flash'?setState(s=>({...s,lastDate:M.addDays(date,1)})):openDate(M.addDays(date,1))}>›</button></div>{screen==='study'?<button className="primary" onClick={()=>page('flash')}>플래시카드</button>:<span/>}</div>
 {screen==='study'&&<><section className="sticky-controls"><div className="switches"><Toggle label="후리가나" on={state.study.ruby} change={()=>changeStudy('ruby',!state.study.ruby)}/><Toggle label="뜻" on={state.study.meaning} change={()=>changeStudy('meaning',!state.study.meaning)}/><Toggle label="뜻 먼저 보기" on={state.study.meaningFirst} change={()=>changeStudy('meaningFirst',!state.study.meaningFirst)}/></div><div className="control-row"><Segmented options={filters} value={filter} onChange={setFilter} label="문장 상태 필터"/><Legend/></div><ShuffleControls shuffled={!!studyOrder} canShuffle={visibleStudy.length>1} onShuffle={()=>changeStudyOrder()} onReset={()=>changeStudyOrder(true)}/></section><div className="study-summary"><span>진행률 <strong>{info.percent}%</strong></span><div className="progress"><span style={{width:info.percent+'%'}}/></div><span className="muted">{info.known+info.unknown}/{list.length}</span></div><div className="sentence-list">{visibleStudy.map(s=>{const revealMode=M.isMeaningFirst(state.study);const expanded=revealed.has(s.id);const ja=<>{revealMode&&<button className={'reveal'+(expanded?' reveal-open':'')} aria-expanded={expanded} onClick={()=>setRevealed(p=>M.toggleRevealed(p,s.id))}>{expanded?'일본어 문장 숨기기':'일본어 문장 보기'} <span aria-hidden="true">{expanded?'−':'＋'}</span></button>}{(!revealMode||expanded)&&<Japanese chunks={s.chunks} ruby={state.study.ruby} onWord={setDict}/>}</>;const meaning=state.study.meaning?<Translation sentence={s} className="translation"/>:null;return <article className="sentence" key={s.id}><div className="sentence-number">{s.order}</div><div className="sentence-content">{state.study.meaningFirst?<>{meaning}{ja}</>:<>{ja}{meaning}</>}<Rate state={M.stateOf(state.sentenceStates,s.id)} onRate={v=>rate(s.id,v,'sentence')}/></div></article>})}{!list.some(s=>M.fits(state.sentenceStates,s.id,filter))&&<div className="empty">해당 상태의 문장이 없습니다.</div>}</div></>}
 {screen==='flash'&&<><section className="sticky-controls flash-controls"><div className="control-row"><Segmented label="학습 유형" value={flash.type} onChange={v=>changeFlash('type',v)} options={[{label:'문장',v:'sentence'},{label:'단어',v:'word'}]}/><Segmented label="카드 앞면" value={flash.first} onChange={v=>changeFlash('first',v)} options={[{label:'일본어 먼저',v:'ja'},{label:'한국어 먼저',v:'ko'}]}/></div>{flash.type==='word'&&<Segmented label="단어 범위" value={flash.scope} onChange={v=>changeFlash('scope',v)} options={[{label:'신규 및 복습',v:'all'},{label:'신규만',v:'target'},{label:'복습만',v:'review'}]}/>}<div className="control-row"><div className="switches"><Toggle label="후리가나" on={flash.ruby} change={()=>changeFlash('ruby',!flash.ruby)}/><Toggle label="뜻" on={flash.meaning} change={()=>changeFlash('meaning',!flash.meaning)}/></div><Legend/></div><Segmented label="카드 상태 필터" options={filters} value={flash.filter} onChange={v=>changeFlash('filter',v)}/><ShuffleControls shuffled={!!flashOrder} canShuffle={cards.length>1} onShuffle={()=>changeFlashOrder()} onReset={()=>changeFlashOrder(true)}/></section>
 <div className="flash-position"><strong>{cards.length?cardIndex+1:0} / {cards.length}</strong><div className="progress"><span style={{width:(cards.length?100*(cardIndex+1)/cards.length:0)+'%'}}/></div></div>
 {card?<><div className="swipe-hint" id="swipe-hint"><span className="red">← 모른다</span><span className="green">안다 →</span></div><span className="sr-only" role="status">{swipeNotice}</span><div className="flash-stage"><div className={'flash-card'+(motion.dragging?' dragging':'')+(motion.leaving?' leaving':'')} style={{transform:'translateX('+motion.x+'px) rotate('+Math.max(-12,Math.min(12,motion.x/18))+'deg)',opacity:motion.leaving?0:1}} role="group" aria-label="플래시카드" aria-describedby="swipe-hint" onPointerDown={startSwipe} onPointerMove={trackSwipe} onPointerUp={finishSwipe} onPointerCancel={cancelSwipe} onClickCapture={stopSwipeClick}><div className="card-side">{japaneseSide?'일본어':'한국어'}</div><div className="card-body">{japaneseSide?(cardSentence?<Japanese chunks={cardSentence.chunks} ruby={flash.ruby} onWord={setDict}/>:cardWord?<Japanese chunks={[{text:cardWord.headword,parts:cardWord.parts,wordId:cardWord.id,role:card.role,start:0,end:cardWord.headword.length}]} ruby={flash.ruby} onWord={setDict}/>:null):<Translation sentence={cardSentence} word={cardWord} role={card.role} className="flash-ko"/>}{japaneseSide&&flash.meaning&&<Translation sentence={cardSentence} word={cardWord} role={card.role} className="translation"/>}</div><button className="flip-button" onClick={e=>{e.stopPropagation();if(!motion.leaving)setFlipped(v=>!v)}}>카드 뒤집기</button></div></div><Rate state={M.stateOf(flashStates,card.id)} onRate={v=>rate(card.id,v,flash.type)}/><div className="card-nav"><button disabled={cardIndex===0} onClick={()=>moveCard(-1)}>이전 카드</button><button disabled={cardIndex>=cards.length-1} onClick={()=>moveCard(1)}>다음 카드</button></div>{cardIndex===cards.length-1&&<button className="primary retry" onClick={()=>{setState(s=>({...s,flash:{...s.flash,filter:'unknown'},positions:{...s.positions,[M.positionKey(date,{...flash,filter:'unknown'})]:{id:orderedFlash.find(c=>flashStates[c.id]==='unknown')?.id||card.id,index:0}}}));setFlipped(false)}}>모르는 카드 다시 학습</button>}</>:<div className="empty">해당 범위의 카드가 없습니다.<button className="secondary" onClick={()=>changeFlash('filter','all')}>전체 카드 보기</button></div>}</>}
 </>}
 {screen==='settings'&&<><div className="page-heading"><div><h1>학습 설정</h1><p className="muted">학습 일정과 기록 관리</p></div></div><section className="settings-panel"><h2>학습 계획</h2><label htmlFor="start">학습 시작 날짜</label><input id="start" type="date" value={state.start} onChange={e=>setPlan(e.target.value,state.perDay)}/><label htmlFor="perday">하루 학습 문장 수</label><input id="perday" type="number" min="1" max="972" value={countInput} onChange={e=>{setCountInput(e.target.value);setPlan(state.start,Number(e.target.value))}} onBlur={()=>setCountInput(String(state.perDay))}/><p className="plan-result">총 <strong>{totalDays}일</strong> · {state.start} ~ {M.addDays(state.start,totalDays-1)}</p><p className="muted">일정을 변경해도 문장별 학습 상태는 유지됩니다.</p></section><section className="settings-panel"><h2>학습 기록</h2><div className="setting-actions"><button className="secondary" onClick={exportData}>JSON 내보내기</button><button className="secondary" onClick={()=>setShowImport(v=>!v)}>JSON 가져오기</button></div>{showImport&&<div className="import-box"><p>가져오면 현재 기록 및 설정이 파일 내용으로 교체됩니다.</p><input ref={fileRef} type="file" accept=".json,application/json" onChange={e=>importData(e.target.files?.[0])}/></div>}<p className="muted">학습 기록은 현재 브라우저에 저장됩니다. 데이터 유실에 대비해 JSON을 내보내 보관하세요.</p><a className="muted" href={import.meta.env.BASE_URL+'data-sources.txt'} target="_blank" rel="noopener noreferrer">데이터 출처 및 라이선스</a>{notice&&<p role="status" className="notice">{notice}</p>}</section></>}
 </main>{dict&&<Dictionary data={data} selection={dict} close={()=>setDict(null)}/>}</>
}
const root=createRoot(document.getElementById('root')!);
root.render(<main className="empty">학습 데이터를 불러오는 중입니다.</main>);
fetch(import.meta.env.BASE_URL+'learning.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then((data:Data)=>{if(data.sentences.length!==972)throw Error('문장 수 오류');root.render(<App data={data}/>) }).catch(e=>root.render(<main className="empty"><h1>학습 데이터를 불러오지 못했습니다.</h1><p>{String(e)}</p><button onClick={()=>location.reload()}>다시 시도</button></main>));
