"""Generate searchable Japanese gap tokens without modifying source sentences or readings."""
import json
from pathlib import Path
from janome.tokenizer import Tokenizer

root = Path(__file__).resolve().parents[1]
data = json.loads((root / 'public/learning.json').read_text(encoding='utf-8'))
tokenizer = Tokenizer()
gaps = {}
for sentence in data['sentences']:
    for chunk in sentence['chunks']:
        text = chunk['text']
        if chunk.get('wordId') or text in gaps:
            continue
        tokens = []
        lexical = False
        for token in tokenizer.tokenize(text):
            surface = token.surface
            pos = token.part_of_speech.split(',')
            if tokens and lexical and (pos[0] == '助動詞' or (pos[0] == '助詞' and pos[1] == '接続助詞' and surface in ('て','で'))):
                tokens[-1][0] += surface
            else:
                tokens.append([surface, token.base_form if token.base_form != '*' else surface])
                lexical = pos[0] in ('動詞','形容詞','助動詞')
        assert ''.join(t[0] for t in tokens) == text
        gaps[text] = tokens
(root / 'src/general-words.json').write_text(json.dumps(gaps, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
print(f'{len(gaps)} distinct ordinary-text gaps mapped')
