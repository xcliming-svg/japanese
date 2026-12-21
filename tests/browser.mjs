import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const url=process.env.APP_URL||'http://127.0.0.1:4173/';
const results=[];
const pass=(name)=>{results.push(name);console.log('PASS',name)};
const eq=(a,b,m)=>assert.equal(a,b,m);
const fixtures=JSON.parse(fs.readFileSync(new URL('../public/learning.json',import.meta.url),'utf8'));
const noOverflow=async(page,name)=>{assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);pass(name)};
const aria=(p,name)=>p.getByRole('switch',{name,exact:true});
const group=(p,name)=>p.getByRole('group',{name,exact:true});
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'jlpt-browser-'));
try{
 for(const [name,width,height,touch] of [['mobile portrait',390,844,true],['mobile landscape',844,390,true],['small mobile',320,568,true],['tablet',768,1024,true],['desktop',1440,900,false]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  let page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url);await page.locator('.date-row').last().waitFor();
  eq(await page.locator('.date-row').count(),49);
  await noOverflow(page,name+' / date list: no horizontal overflow');
  await btn(page,'오늘 학습').click();
  eq(await page.locator('.sentence').count(),20);
  await noOverflow(page,name+' / study: no horizontal overflow');
  await page.locator('.sentence').first().locator('.word').click();
  eq(await page.locator('dialog').count(),1);
  const rect=await page.locator('dialog').boundingBox();assert.ok(rect.x>=-1&&rect.x+rect.width<=width+1&&rect.y>=-1&&rect.y+rect.height<=height+1);
  if(width<=630)assert.ok(Math.abs(rect.y+rect.height-height)<3);
  await btn(page,'사전 닫기').click();pass(name+' / dictionary within viewport');
  if(name==='mobile portrait'){
    // Every display toggle combination.
    for(const ruby of [false,true])for(const meaning of [false,true])for(const first of [false,true]){
      for(const [label,v] of [['후리가나',ruby],['뜻',meaning],['뜻 먼저 보기',first]])if((await aria(page,label).getAttribute('aria-checked'))!==String(v))await aria(page,label).click();
      eq(await page.locator('.translation').count(),meaning?20:0);eq(await page.locator('.reveal').count(),meaning&&first?20:0);
      if(meaning&&first)await page.locator('.reveal').first().click();
      const rt=page.locator('rt').first();eq(await rt.evaluate(el=>getComputedStyle(el).visibility),ruby?'visible':'hidden');
      // reset meaning-first to re-hide next combination
      if(first)await aria(page,'뜻 먼저 보기').click();
    }pass('all 8 study display combinations');
    await page.locator('.sentence').first().locator('.known').click();
    await page.locator('.sentence').nth(1).locator('.unknown').click();
    eq(await page.locator('.study-summary strong').innerText(),'10%');
    await group(page,'문장 상태 필터').getByRole('button',{name:'모른다'}).click();
    eq(await page.locator('.sentence').count(),1);
    await group(page,'문장 상태 필터').getByRole('button',{name:'전체'}).click();
    await btn(page,'플래시카드').click();
    eq(await page.locator('.flash-position strong').innerText(),'1 / 20');
    eq(await page.locator('.flash-card + .rate .known').getAttribute('aria-pressed'),'true');
    await page.locator('.flash-card + .rate .unknown').click();
    await page.locator('.flash-card .card-side').tap();
    eq(await page.locator('.card-side').innerText(),'일본어');
    await page.locator('.flash-card .word').first().tap();
    eq(await page.locator('dialog').count(),1);
    await btn(page,'사전 닫기').click();
    eq(await page.locator('.card-side').innerText(),'일본어');
    await btn(page,'카드 뒤집기').click();
    eq(await page.locator('.card-side').innerText(),'한국어');
    await btn(page,'카드 뒤집기').click();
    eq(await page.locator('.card-side').innerText(),'일본어');
    const cdp=await context.newCDPSession(page);
    async function swipe(direction){
      const card=await page.locator('.flash-card').boundingBox();
      const x=card.x+card.width*(direction<0?.8:.2),y=card.y+card.height*.46;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+direction*90,y:y+2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+direction*160,y:y+3}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    await swipe(-1);
    await page.waitForFunction(()=>document.querySelector('.flash-position strong').textContent==='2 / 20');
    eq(await page.locator('.card-side').innerText(),'일본어');
    eq(await page.locator('dialog').count(),0);
    await swipe(1);
    await page.waitForFunction(()=>document.querySelector('.flash-position strong').textContent==='3 / 20');
    await btn(page,'이전 카드').click();
    eq(await page.locator('.flash-card + .rate .known').getAttribute('aria-pressed'),'true');
    await btn(page,'이전 카드').click();
    eq(await page.locator('.flash-card + .rate .unknown').getAttribute('aria-pressed'),'true');
    eq(await page.locator('.flash-position strong').innerText(),'1 / 20');
    eq(await btn(page,'이전 카드').isEnabled(),false);
    await page.keyboard.press('ArrowRight');eq(await page.locator('.flash-position strong').innerText(),'2 / 20');
    pass('explicit flip, dictionary tap, swipe rating and advance, no accidental flip');
    await btn(page,'단어').click();
    eq(await page.locator('.flash-position strong').innerText(),'1 / 20');
    await btn(page,'복습만').click();let expected=new Set(fixtures.sentences.slice(0,20).flatMap(s=>s.studyWords.filter(w=>w.role==='review').map(w=>w.id))).size;
    eq(await page.locator('.flash-position strong').innerText(),'1 / '+expected);
    await btn(page,'신규만').click();eq(await page.locator('.flash-position strong').innerText(),'1 / 20');
    await page.locator('.flash-card .word').tap();eq(await page.locator('dialog').count(),1);await btn(page,'사전 닫기').click();
    await page.locator('.flash-card + .rate .known').click();
    await btn(page,'한국어 먼저').click();
    eq(await page.locator('.card-side').innerText(),'한국어');
    await aria(page,'뜻').click();assert.ok(await page.locator('.flash-ko').isVisible());
    await btn(page,'카드 뒤집기').click();eq(await page.locator('.flash-card .translation').count(),0);
    await aria(page,'후리가나').click();eq(await page.locator('.flash-card rt').first().evaluate(el=>getComputedStyle(el).visibility),'hidden');
    await btn(page,'다음 카드').click();eq(await page.locator('.flash-position strong').innerText(),'2 / 20');
    await page.close();page=await context.newPage();await page.goto(url);await btn(page,'오늘 학습').click();
    eq(await page.locator('.sentence').first().locator('.unknown').getAttribute('aria-pressed'),'true');
    await btn(page,'플래시카드').click();eq(await page.locator('.flash-position strong').innerText(),'2 / 20');eq(await page.locator('.card-side').innerText(),'한국어');pass('closed page/reopen: states and flash positions/settings retained, sentence/word independent');
    await btn(page,'설정').click();
    const count=page.getByLabel('하루 학습 문장 수');
    for(const [n,d] of [[1,972],[50,20],[972,1],[20,49]]){await count.fill(String(n));assert.ok((await page.locator('.plan-result').innerText()).includes(d+'일'))}
    await page.getByLabel('학습 시작 날짜').fill('2026-12-31');
    assert.ok((await page.locator('.plan-result').innerText()).includes('2027-02-17'));
    const downloadWait=page.waitForEvent('download');await btn(page,'JSON 내보내기').click();const download=await downloadWait;const fpath=path.join(profile,'progress.json');await download.saveAs(fpath);
    const exported=JSON.parse(fs.readFileSync(fpath,'utf8'));eq(exported.perDay,20);eq(exported.start,'2026-12-31');eq(exported.sentenceStates[fixtures.sentences[0].id],'unknown');eq(exported.wordStates[fixtures.sentences[0].id],'known');
    await btn(page,'JSON 가져오기').click();
    await page.locator('input[type=file]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"version":9}')});
    assert.ok((await page.locator('.notice').innerText()).includes('실패'));
    await page.locator('input[type=file]').setInputFiles(fpath);
    assert.ok((await page.locator('.notice').innerText()).includes('가져왔습니다'));pass('JSON download, malformed rejection, valid import, schedule change');
    await btn(page,'학습 목록').click();await page.locator('.date-row').last().click();eq(await page.locator('.sentence').count(),12);
    await btn(page,'플래시카드').click();await btn(page,'문장').click();
    eq(await page.locator('.flash-position strong').innerText(),'1 / 12');
    await page.locator('.flash-card + .rate .unknown').click();
    for(let i=0;i<11;i++)await btn(page,'다음 카드').click();
    eq(await btn(page,'다음 카드').isEnabled(),false);await btn(page,'모르는 카드 다시 학습').click();eq(await page.locator('.flash-position strong').innerText(),'1 / 1');pass('last day 12 cards, boundaries, review unknown');
  } else {
    await btn(page,'플래시카드').click();
  }
  await noOverflow(page,name+' / flash: no horizontal overflow');
  assert.deepEqual(errors,[]);pass(name+' / no page errors');
  if(name==='mobile portrait')await page.screenshot({path:'/tmp/jlpt-mobile-flash.png',fullPage:true});
  await context.close();
 }
 fs.writeFileSync(new URL('../docs/browser-test-results.json',import.meta.url),JSON.stringify({passed:results.length,results},null,2));
 console.log('Total:',results.length);
}finally{await browser.close();fs.rmSync(profile,{recursive:true,force:true})}
