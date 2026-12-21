# 원천 데이터 조사·확보 보고서

조사 및 실행일: 2026-12-21 (KST), 로컬 Linux Python 3.12.16. Windows 경로에는 접근하지 않았음. 결과는 실제 파일을 읽은 수치이며 공개 페이지 표시는 별도 표시한다.

## 1. 전달 파일 및 검증 결과

| 원천 | 직접 파일 경로(프로젝트 상대) | 실제 크기(byte) | 실제 레코드 | 버전/형식 |
|---|---|---:|---:|---|
| 신완전마스터 N3 APKG | sources/jlpt_n3/shin_kanzen_n3.apkg | 3,691,270 | 1,017 notes / 1,017 cards / 1,017 고유 Expression | 공개 페이지 2026-10-26, APKG/SQLite |
| JMdict_e | sources/jmdict/JMdict_e.gz | 10,645,733 | 219,537 entry | 2026-12-20, GZIP XML |
| KANJIDIC2 | sources/kanjidic/kanjidic2.xml.gz | 1,488,580 | 13,108 character | 2026-12-20, database 2026-354, file 4, GZIP XML |
| Unihan | sources/unihan/Unihan.zip | 8,340,649 | 1,479,698 속성 행, 코드포인트 102,999 | 18.0.0, ZIP 안 8개 UTF-8 TSV |
| Unicode license | sources/unihan/LICENSE.txt | 1,995 | 해당 없음 | Unicode License V3, UTF-8 |
| libhangul | sources/korean_hanja/hanja.txt | 6,452,537 | 303,495 행 | 717409ce61524bb3d8426060a384822f21354c62, UTF-8 |
| FrequencyWords 일본어 2018 | sources/frequency/ja_full.txt | 402,792 | 34,504 토큰/빈도 행, 고유 토큰 34,504 | pinned commit bd9e23103f0a7f89b4c604ecf8638e6f62ee0211, UTF-8 |

모든 전달 파일 존재·형식·인코딩·파싱·건수·SHA-256 검증 통과. 압축 원본은 gzip 전체 스트림의 CRC/trailer 및 XML 파싱, ZIP testzip 및 TSV 파싱 검증. 텍스트는 엄격한 UTF-8 디코딩과 형식/행 검증(라이선스 텍스트는 표제 확인). 전체 DTD/XSD 의미적 검증 및 사전 내용의 개별 정확성 검증은 범위 밖. 원천 파일을 수정하거나 결합한 레코드를 만들지 않았다.

## 2. 기준 N3 단어장 (개인 학습용 확보 완료)

- [AnkiWeb 공개 페이지](https://ankiweb.net/shared/info/980949395) — Shin Kanzen Master Vocabulary JLPT N3 (Official Definitions), 공개 페이지 2026-10-26 갱신. 정상 다운로드: 공개 페이지의 item-info GET 호출에서 제공되는 임시 key를 수신한 뒤 /svc/shared/download-deck/980949395에 전달. 과거 /shared/download/980949395는 HTTP 404였으나 정상 경로는 HTTP 200, 3,691,270 bytes 수신. 로그인, CAPTCHA, 접근 제한 우회 없음. key는 보존하지 않음.
- 직접 받은 원본 파일: sources/jlpt_n3/shin_kanzen_n3.apkg. SHA-256: 68b5daecfa825d859932213e9f82e552d3b4424320b2953aa233121ec4bcdbce.
- ZIP CRC 검사 통과. collection.anki21 SQLite(438,272 bytes)에서 PRAGMA integrity_check = ok. collection.anki2(호환용) 대신 collection.anki21을 분석. 1,017 notes, 1,017 cards, raw Expression.strip() 고유 1,017개, HTML 제거·NFC 정규화 후에도 1,017개. 표제어 내용 자체는 별도 추출하지 않았다.
- note type ID 1619291849563, 필드 Expression, Reading, Meaning, Notes. 비어 있지 않은 값 수 각각 1,017 / 1,017 / 1,017 / 166. 태그가 있는 note 1,017, 서로 다른 태그 58개, 태그 출현 합계 1,149. 후리가나는 Reading 원문 구조 보존. Notes는 선택적 정보이며 공란 851개는 채우지 않았다.
- 페이지의 0 audio & 0 images 표시와 별개로 APKG 안에 media map 및 TTF 글꼴(_irohamaru mikami.ttf, 3,485,676 bytes)이 포함되어 있었다. 원본을 수정하지 않았고 글꼴 설치나 실행을 하지 않았다. 사용자 개인 학습용으로만 포함한다. 별도 글꼴 권리 및 덱의 상업 배포·가공 재배포 허락은 확인하지 못했다.
- 재현 스크립트 fetch_anki.py / Fetch-N3.ps1, 상세 집계 manifests/n3_apkg_verification.json. 최초 실제 다운로드 후 스크립트 기존 파일 재실행 및 실제 검증 성공. 잠금 해시는 해당 파일만 보장하며 서버 갱신 시 달라질 수 있다.

## 3. 일본어 단어 사전 — JMdict_e

- 공식: [EDRDG JMdict](https://www.edrdg.org/jmdict/j_jmdict.html), [현행 문서](https://www.edrdg.org/dokuwiki/doku.php?id=start), [직접 배포](https://www.edrdg.org/pub/Nihongo/JMdict_e.gz). 무료·로그인/API 키 불필요(HTTP 다운로드 실측).
- 출처: James William Breen 및 Electronic Dictionary Research and Development Group (EDRDG). [공식 라이선스](https://www.edrdg.org/edrdg/licence.html), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). 재배포·가공은 출처 표시 및 적용 범위 내 동일조건변경허락 필요. EDRDG의 정기 업데이트 요구를 향후 서비스 유지 계획에 포함한다. 상업적 이용 가능 조건은 공식 원문 참고.
- 원본 root JMdict, entry 단위. ent_seq 219,537개 고유; k_ele/keb 234,382개, r_ele/reb 266,632개, sense 255,321개; pos 324,237개; gloss 446,813개(영어); ke_pri/re_pri, re_restr, stagk/stagr, misc, field, dial, xref, ant 등. 빈도 태그는 실제 JLPT 출제 빈도가 아니다.
- 공식 다국어판 제공 언어는 영어·독일어·프랑스어·러시아어·스페인어·헝가리어·슬로베니아어·네덜란드어로 소개된다. 한국어는 목록에 없고 별도 한국어 공식판도 확인하지 못했다. 비영어 번역에 별도 권리가 적용되므로 전체판을 확보하지 않았다. 영어판의 글로스는 한국어 뜻으로 간주하지 않는다.
- 2026년 NG(새 XML 구조) 버전과 기존 버전이 병행 배포됨. [공식 NG 안내](https://www.edrdg.org/jmdict_edict_list/2026/msg00014.html). 본 파일은 기존 JMdict_e 레거시 XML이다. NG 파일의 교차 참조 구조 변경 등은 이 스키마 가정과 별개로 취급.

## 4. 일본어 한자 사전 — KANJIDIC2

- 공식 [KANJIDIC 프로젝트](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project), [직접 다운로드](https://www.edrdg.org/kanjidic/kanjidic2.xml.gz). 최초 pub/Nihongo URL은 응답 오류가 있었고 위 공식 주소로 바꾸어 성공. 무료·무인증.
- Copyright James William Breen 및 EDRDG, [공식 라이선스](https://www.edrdg.org/edrdg/licence.html) 및 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). SKIP 코드 등 기여자의 특수 조건은 해당 공식 라이선스 8항 및 프로젝트 문서 확인. 코드 자체 재사용은 그 조건 별도 확인 후 진행.
- literal, codepoint/cp_value(Unicode/JIS), radical, misc/grade, stroke_count, variant, freq, jlpt, dic_number, query_code, reading_meaning/rmgroup, nanori. 읽기 요소: ja_on 21,012, ja_kun 16,036, korean_h 7,060, korean_r 9,325 (요소 수; 고유 글자 수 아님). 영어 meaning 24,824, 프랑스어 7,643, 스페인어 8,658, 포르투갈어 6,963; 한국어 대표 훈 없음. 별도 번역·특수 코드 권리는 실제 배포 용도에서 검토.
- misc/freq는 한자 신문 기반 순위이며 일반 단어 빈도와 다름. jlpt는 구 JLPT(1–4급), 현재 N3 출제 목록으로 취급하지 않는다. variant에는 유형별 색인/코드가 있으므로 직접 문자 대응으로 단정하지 않는다.

## 5. 한자 코드포인트/이체자 — Unicode Unihan

- [Unicode UAX #38](https://www.unicode.org/reports/tr38/), [조회](https://www.unicode.org/charts/unihan.html), [18.0.0 고정 다운로드](https://www.unicode.org/Public/18.0.0/ucd/Unihan.zip). 무료·로그인/API 키 불필요.
- Copyright Unicode, Inc. [Unicode License v3](https://www.unicode.org/license.txt). 원문 라이선스를 sources/unihan/LICENSE.txt에 함께 보존. 허락 고지 보존 시 가공·재배포 가능.
- 8개 TSV(각 행 codepoint, property, value). kHangul 8,525 속성 행(한글 독음 및 출처 코드), kKorean 9,050(로마자, 최신 권장 kHangul 우선), kDefinition 23,310(영어 gloss, 한국어 훈이 아니다).
- kJapaneseNewVariant 364, kJapaneseOldVariant 362(18.0에서 도입), kTraditionalVariant 6,840, kSimplifiedVariant 7,291, kCompatibilityVariant 1,002 및 의미/특수/기타 variant 속성. 이 속성 수는 대응 쌍 수가 아니라 속성 행 수. kKoreanEducationHanja는 교육용 목록 연도, kKoreanName은 인명용 목록 연도이며 한글 이름/훈이 아님.
- 신자체와 한국 한자 대응은 일본 신/구자체 필드를 방향과 함께 검토하며, 간체/번체는 중국어 대응이므로 한일 대응에 자동 대입하지 않는다. 모든 한자를 일대일 변환하거나 대표 훈을 생성할 수 없다.

## 6. 한국 한자음·훈 보완 — libhangul (제3자 공개 프로젝트)

- [libhangul 원본 파일(commit 고정)](https://github.com/libhangul/libhangul/blob/717409ce61524bb3d8426060a384822f21354c62/data/hanja/hanja.txt), [직접 다운로드](https://raw.githubusercontent.com/libhangul/libhangul/717409ce61524bb3d8426060a384822f21354c62/data/hanja/hanja.txt).
- **파일 자체**에 Copyright (c) 2005,2006 Choe Hwanjin 및 BSD 3-Clause 형태의 명시적 재배포 조건/면책 문구가 있음. 원래 헤더를 보존했다. 라이브러리 전체의 LGPL과 구분. 원 저자 표기, 조건, 면책 유지 및 저자 보증을 암시하지 않아야 함. 무료·무인증. 데이터의 구축에 이용된 개별 상류 자료 권리 사슬은 독립적으로 완전히 감사하지 못했으므로 공개/상업 사전 배포 전에 확인한다.
- 줄 형식 `reading:hanja:comment`. 303,495 비주석 행 중 한 글자 한(漢)문자 행 28,472개, 고유 글자 27,552개(코드포인트 범위 추정). 비어 있지 않은 comment를 보유한 한 글자 행 7,757개, 고유 글자 7,374개; comment 빈 행 20,715개. 한 글자 이외의 한자어/혼합표기도 포함.
- comment에는 훈음 표현이 들어갈 수 있지만 모든 값이 대표 훈이거나 공식 훈이라고 보장되지 않는다. reading과 한자, comment를 원문 그대로 구분하여 다음 단계에서 검토. 출처 신뢰도는 Unicode·국립국어원 같은 표준/기관과 구별.

### 미확보 후보

- [rycont/hanja-grade-dataset](https://github.com/rycont/hanja-grade-dataset): README는 한국어문회 자료를 CSV로 변환하고 저작권자를 한국어문회로 명시. 명시적 가공·재배포 허락은 확인하지 못해 미수집.
- [myungcheol/hanja](https://github.com/myungcheol/hanja): 한자별 kor/def 배열(README의 공개 표기 9,031자). 원자료 오류 및 두음법칙 누락 등을 스스로 설명. 출처·라이선스 불명확하여 미수집.
- [우리말샘](https://opendict.korean.go.kr/): 국립국어원의 [도움말](https://kli.korean.go.kr/term/bbs/indexHpcmList.do?lang=en)은 CC BY-SA 2.0 KR을 안내. [공식 안내 소책자 (2016)](https://korean.go.kr/common/download.do?c_file_name=c71746fa-f412-48f3-a08b-a0407bb7d348_0.pdf&file_path=etcData&o_file_name=%EC%9A%B0%EB%A6%AC%EB%A7%90%EC%83%98+%EC%95%88%EB%82%B4+%EC%86%8C%EC%B1%85%EC%9E%90.pdf#page=10) 회원가입/로그인 후 내려받기 안내. [공공데이터 API 안내](https://www.data.go.kr/data/1309/linkedData.do) 무료. 현재 무인증 직접 전체 파일 URL과 API 인증 세부조건은 미검증. 로그인/키를 우회하지 않음. 말뭉치 인용문/미디어 등 개별 권리 및 원하는 한자 훈 항목 수록 여부는 별도 검토.

## 7. 일본어 실제 빈도 — BCCWJ1 및 대체 자료

### BCCWJ1 SUW (로컬 개인 연구용 검증 완료, ZIP 미포함)
- National Institute for Japanese Language and Linguistics, Center for Corpus Development (국립국어연구소).
- [공식 배포](https://clrd.ninjal.ac.jp/bccwj/bcc-chu.html), [저장소 v1.1](https://repository.ninjal.ac.jp/records/3235), [DOI](https://doi.org/10.15084/00003219), [직접 ZIP](https://repository.ninjal.ac.jp/record/3235/files/BCCWJ_frequencylist_suw_ver1_1.zip), [공식 설명서 PDF](https://repository.ninjal.ac.jp/record/3299/files/BCCWJ_frequencylist_manual_1_1.pdf) (2017-08-31; 설명서 갱신 이력 2017-12-15). 로그인/키 없이 직접 다운로드 성공. 실제 ZIP 8,334,169 byte, SHA-256 06c642e6e4ffdeadd4d76ea7497615992dc913207f8502ee43277a60a64e8183.
- 실제 185,136개 데이터 행(헤더 제외), UTF-8 TSV 80개 열, ZIP CRC 및 모든 행의 열 수와 rank 확인통과. rank/lForm/lemma/pos/subLemma/wType/frequency/pmw, 각 레지스터/고정·가변 길이/core별 순위·빈도·pmw.
- 산출: BCCWJ 중納言 v1.1 NumTrans, 단단위(lexeme/reading/POS/sublemma/word type 조합), 빈도 1 이상, 부호/공백과 빈 어휘소 제외. 약 2% 형태 분석 오차가 설명서에 명시됨. pmw는 백만 어당 빈도. 장르/표본 길이 고려. BCCWJ1은 현대 일본어 문어 균형 말뭉치 약 1.043억 어 규모; [공식 말뭉치 개요](https://clrd.ninjal.ac.jp/bccwj/en/index.html). 채집 기준 연도는 자료 장르마다 다름; 1.1 공개표는 2017 갱신, 기관 저장소 2021 공개. JLPT 출제 빈도와 무관.
- **중요: 이용 조건 충돌.** 저장소 메타데이터는 CC BY-NC-ND 3.0으로 표시하나, 공식 설명서 6절 (2)는 재배포 불가, 영리 이용 문의를 명시한다. (1)은 연구/교육 이용 무료, 신청 불필요. 그러므로 원본은 실측 검증 후 로컬 분리 보관했으며 ZIP에 넣지 않았다. 개인 연구/교육에서 직접 공식 파일을 받는 옵션만 제공한다. 배포 또는 파생 데이터 공유·상업 활용 전 NINJAL에 확인 필요. 저장소 표시만 근거로 재배포를 허용한다고 단정하지 않는다.
- [LUW v1.1](https://repository.ninjal.ac.jp/records/3229): 직접 링크 HTTP 응답 200, Content-Length 63,159,368 byte 및 ZIP signature만 확인. 전체 파일 미다운로드/미검증. 크기와 우선순위, 동일 이용 제한으로 보류.
- JPDB/UniDic 관련 제3자 순위 파일은 라이선스·산출 조건 확인이 부족하여 수집하지 않았다. BCCWJ 목록 자체는 어휘소/읽기/품사 기준의 표로 확보 가능하므로 우선한다.

### FrequencyWords 일본어 OpenSubtitles 2018 (ZIP 포함)
- [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords), [원문 고정 commit](https://raw.githubusercontent.com/hermitdave/FrequencyWords/bd9e23103f0a7f89b4c604ecf8638e6f62ee0211/content/2018/ja/ja_full.txt), [OPUS OpenSubtitles2018](https://opus.nlpl.eu/OpenSubtitles2018.php). 저장소 README는 콘텐츠 CC BY-SA 4.0, 코드는 MIT로 구분한다. 출처 표기 및 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 준수. 상류 자막 권리의 개별 독립 감사 미수행.
- 34,504개 고유 토큰/양의 정수 출현 횟수 행, 횟수 내림차순 위반 0. 자막 말뭉치 2018 기반; punctuation/문장 기호 포함, 읽기·품사·표제어 없음. 순위를 새로 임의 생성하지 않음. 문어 빈도나 시험 출제 빈도로 간주하지 말 것. 향후 별도 표기 기반 참고용.

## 변경된 수집 범위
- 시험 출제 빈도 수집 제외. 일반 말뭉치 빈도 자료 유지.
- 한국어 단어 뜻 별도 확보 필수 아님. 추후 AI가 JMdict_e 및 일본어/영어 필드를 근거로 번역하고, 원문/AI 번역/검수 상태를 구분한다. 이번 단계 번역 생성 없음.
