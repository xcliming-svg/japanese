"""Read-only conversion. Python Unicode offsets; never synthesize a reading."""
import argparse, collections, csv, functools, hashlib, importlib.util, json, re, sqlite3
from pathlib import Path
from janome.tokenizer import Tokenizer
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--source',type=Path,default=ROOT/'original');args=p.parse_args()
src=args.source.resolve(); out=ROOT/'public'; out.mkdir(exist_ok=True)
db=sqlite3.connect((src/'output/learning_dictionary.sqlite').as_uri()+'?mode=ro',uri=True)
db.row_factory=sqlite3.Row
records=[json.loads(l) for l in (src/'output/learning_sequence.jsonl').read_text().splitlines()]
csvrows=list(csv.DictReader((src/'output/learning_sequence.csv').open(encoding='utf-8-sig')))
assert len(records)==len(csvrows)==972
assert db.execute('pragma integrity_check').fetchone()[0]=='ok' and not list(db.execute('pragma foreign_key_check'))
spec=importlib.util.spec_from_file_location('source_build',src/'scripts/build_learning.py')
source_build=importlib.util.module_from_spec(spec);spec.loader.exec_module(source_build)
lex=source_build.lexicon(src/'data/reading_lexicon.tsv')
han=re.compile(r'[\u3400-\u4dbf\u4e00-\u9fff々〆]+')
kana=re.compile(r'^[ぁ-ゖァ-ヶー]+$')
def hira(s):return ''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in s)
def align(surface,reading):
    """Exact kana anchors, uninterrupted kanji runs as units. Accept only one solution."""
    runs=[(m.group(),m.start(),m.end()) for m in re.finditer(r'[\u3400-\u4dbf\u4e00-\u9fff々〆]+|[^\u3400-\u4dbf\u4e00-\u9fff々〆]+',surface)]
    rd=hira(reading)
    @functools.lru_cache(None)
    def solve(i,j):
        if i==len(runs):return [()] if j==len(rd) else []
        t,a,b=runs[i]; results=[]
        if han.fullmatch(t):
            for k in range(j+1,len(rd)+1):
                if not kana.fullmatch(rd[j:k]):break
                for tail in solve(i+1,k):
                    results.append(((a,b,rd[j:k]),)+tail)
                    if len(results)>1:return results
        elif rd.startswith(hira(t),j):
            results=solve(i+1,j+len(t))
        return results
    solutions=solve(0,0)
    return list(solutions[0]) if len(solutions)==1 else None
def gap_ruby(surface,reading,after_tag):
    # Re-use the exact curated source lexicon and its contextual suffix rules;
    # check the concatenated reading against the full source reading.
    result=[]; cursor=0; combined=''
    for m in source_build.KANACHUNK.finditer(surface):
        a,b=m.span(1); root=m.group(1); suffix=m.group(2)
        before=surface[cursor:a]
        if before:result.append({'text':before});combined+=before
        unknown=set()
        rr=source_build.plain_read(root+suffix,lex,unknown,after_tag and a==0)
        if unknown or (suffix and not rr.endswith(suffix)):return None
        rr=rr[:-len(suffix)] if suffix else rr
        if not kana.fullmatch(rr):return None
        result.append({'text':root,'reading':hira(rr)});combined+=rr;cursor=b
    if cursor<len(surface):result.append({'text':surface[cursor:]});combined+=surface[cursor:]
    return result if hira(combined)==hira(reading) else None

def ruby(surface,reading):
    a=align(surface,reading)
    if a is None:return None
    result=[];cursor=0
    for i,j,r in a:
        if cursor<i:result.append({'text':surface[cursor:i]})
        result.append({'text':surface[i:j],'reading':r});cursor=j
    if cursor<len(surface):result.append({'text':surface[cursor:]})
    return result
def encode(s,rd,context):
    parts=ruby(s,rd)
    if parts is None:
        if han.search(s):issues.append(dict(context,surface=s,reading=rd,reason='ambiguous or unmatched kana anchors'))
        return [{'text':s}]
    return parts
issues=[]; rawwords={str(r['note_id']):dict(r) for r in db.execute('select * from words')}
words={}; kanji={}; lookup=collections.defaultdict(list)
for row in db.execute('select * from kanji'):
    v=json.loads(row['record_json'])
    direct=[{'comment':x.get('comment') or '', 'reading':x['reading']} for x in v['libhangul_direct'] if x.get('reading')]
    kanji[row['character']]={'ko':direct,'on':v['ja_on'],'kun':[hira(x).replace('.','').replace('-','') for x in v['ja_kun']]}
for id,w in rawwords.items():
    head=w['headword'];rd=w['reading']
    words[id]={'id':id,'headword':head,'reading':rd,'ko':w['korean_meaning_ai_draft'] or '', 'parts':encode(head,rd,{'word_id':id}), 'kanji':list(dict.fromkeys(c for c in head if han.fullmatch(c) and c!='々'))}
    lookup[(head,hira(rd))].append(id)
tokenizer=Tokenizer()
sentences=[]; coverage=collections.Counter(); general_issues=[]
for idx,(r,c) in enumerate(zip(records,csvrows),1):
    id=str(r['source_word_id']);s=r['sentence_ja'];reading=r['sentence_reading'];ko=r['sentence_ko']
    assert r['learning_order']==idx and int(c['learning_order'])==idx and c['sentence_ja']==s and c['sentence_reading']==reading and c['sentence_ko']==ko and int(c['source_word_id'])==int(id)
    sql=db.execute('select record_json from learning_sequence where learning_order=?',(idx,)).fetchone()
    assert json.loads(sql[0])==r
    spans=sorted(r['usage_forms'],key=lambda v:v['start']); expected={id:'target',**{str(r[k]):'review' for k in ('review_1_id','review_2_id') if r[k] is not None}}
    assert {str(t['word_id']):t['role'] for t in spans}==expected
    assert all(str(t['word_id']) in words and s[t['start']:t['end']]==t['surface'] for t in spans)
    assert all(a['end']<=b['start'] for a,b in zip(spans,spans[1:]))
    segments=[];cursor=0;unknown=set()
    for u in spans:
        if cursor<u['start']:
            gap=s[cursor:u['start']]
            segments.append((cursor,u['start'],source_build.plain_read(gap,lex,unknown,cursor>0),None))
        segments.append((u['start'],u['end'],u['surface_reading'],u));cursor=u['end']
    if cursor<len(s):segments.append((cursor,len(s),source_build.plain_read(s[cursor:],lex,unknown,cursor>0),None))
    match=hira(''.join(x[2] for x in segments))==hira(reading)
    if not match or unknown:
        issues.append({'order':idx,'sentence':s,'reason':'source segment reconstruction differs','unknown':sorted(unknown),'original_reading':reading,'reconstructed':''.join(x[2] for x in segments)})
    else:coverage['sentence_reading_reconstructed']+=1
    # Janome only proposes ordinary vocabulary spans; require unique source headword, reading,
    # complete morpheme boundaries and consistent original sentence ruby reading. Never override designated spans.
    candidates=[];pos=0
    for tok in tokenizer.tokenize(s):
        surface=tok.surface; end=pos+len(surface)
        if tok.base_form==surface and tok.reading!='*':
            ids=lookup.get((surface,hira(tok.reading)),[])
            if len(ids)==1:candidates.append((pos,end,ids[0],hira(tok.reading)))
        pos=end
    chunks=[]
    for a,b,rd,u in segments:
        part=s[a:b]; ctx={'order':idx,'start':a,'end':b}
        # annotated reading remains authoritative, but no gap reading shown if reconstruction fails
        parts=encode(part,rd,ctx) if u else (gap_ruby(part,rd,a>0) or encode(part,rd,ctx)) if match and not unknown else [{'text':part}]
        if u:
            chunks.append({'text':part,'parts':parts,'wordId':str(u['word_id']),'role':u['role'],'start':a,'end':b})
            coverage['designated_spans']+=1
        else:
            # Build exact mapping of kana offsets at token boundaries from aligned ruby parts.
            charp=a; rp=0; boundary={a:0}; full=''
            for piece in parts:
                t=piece['text']; rr=piece.get('reading',hira(t))
                if piece.get('reading'):
                    charp+=len(t);rp+=len(rr);boundary[charp]=rp
                else:
                    for ch in t:
                        charp+=1;rp+=len(hira(ch));boundary[charp]=rp
                full+=rr
            confirmed=[]
            if match and not unknown and hira(full)==hira(rd):
                for x,y,wid,wr in candidates:
                    if a<=x<y<=b and x in boundary and y in boundary and full[boundary[x]:boundary[y]]==wr:
                        confirmed.append((x,y,wid))
            cursor=a
            for x,y,wid in confirmed:
                if cursor<x:chunks.append({'text':s[cursor:x],'parts':encode(s[cursor:x],full[boundary[cursor]:boundary[x]],ctx),'start':cursor,'end':x})
                chunks.append({'text':s[x:y],'parts':encode(s[x:y],full[boundary[x]:boundary[y]],ctx),'start':x,'end':y,'wordId':wid,'role':expected.get(wid,'general')})
                coverage['general_links']+=1;cursor=y
            if cursor<b:
                pp=parts if cursor==a else encode(s[cursor:b],full[boundary[cursor]:boundary[b]],ctx)
                chunks.append({'text':s[cursor:b],'parts':pp,'start':cursor,'end':b})
    assert ''.join(x['text'] for x in chunks)==s
    for ch in chunks:
        assert ''.join(x['text'] for x in ch['parts'])==ch['text']
        for piece in ch['parts']:
            if 'reading' in piece:
                assert han.fullmatch(piece['text']) and kana.fullmatch(piece['reading'])
                coverage['ruby_kanji_characters']+=len(piece['text']);coverage['ruby_runs']+=1
        coverage['total_kanji_characters']+=sum(len(m.group()) for m in han.finditer(ch['text']))
    sentences.append({'id':id,'order':idx,'ja':s,'reading':reading,'ko':ko,'chunks':chunks,'studyWords':[{'id':str(t['word_id']),'role':t['role']} for t in r['usage_forms']]})
assert len({s['id'] for s in sentences})==972 and set(words)=={s['id'] for s in sentences}
assert coverage['designated_spans']==2913
# Validate review dependency and database usage positions.
orders={s['id']:s['order'] for s in sentences}
for r in records:
    for u in r['usage_forms']:
        sql=db.execute('select record_json from learning_usage where learning_order=? and word_id=?',(r['learning_order'],u['word_id'])).fetchone()
        assert json.loads(sql[0])==u
        assert u['role']=='target' or orders[str(u['word_id'])]<r['learning_order']
for name in ('review_statistics.csv','exceptions.csv','validation_report.json'):
    assert (src/'output'/name).exists()
stats=list(csv.DictReader((src/'output/review_statistics.csv').open(encoding='utf-8-sig')))
exceptions=list(csv.DictReader((src/'output/exceptions.csv').open(encoding='utf-8-sig')))
assert len(stats)==972 and len(exceptions)==302
report={'sentences':972,'unique_word_ids':len(words),'review_slots':1941,'source_exceptions':len(exceptions),'coverage':dict(coverage),'word_meanings':sum(bool(w['ko']) for w in words.values()),'word_readings':sum(bool(w['reading']) for w in words.values()),'kanji_records':len(kanji),'kanji_ko_sound':sum(bool(k['ko']) for k in kanji.values()),'kanji_ko_full':sum(any(x['comment'] for x in k['ko']) for k in kanji.values()),'kanji_on':sum(bool(k['on']) for k in kanji.values()),'kanji_kun':sum(bool(k['kun']) for k in kanji.values()),'unresolved':issues,'source_notes':'Source reading/translation are drafts, not independent linguistic verification; Janome used only for exact dictionary matches outside explicit spans.'}
data={'version':1,'sentences':sentences,'words':words,'kanji':kanji}
(out/'learning.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
(ROOT/'docs/data-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False)[:4000])
