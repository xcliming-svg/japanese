# 데이터 출처 및 라이선스

## 입력 및 파생 자료
- 사용자가 제공한 `jlpt_n3_learning(1).zip`을 `original/`에 그대로 압축 해제했다. 원본 SHA256SUMS 검증. 애플리케이션은 `public/learning.json`만 읽는다.
- 일본어 원문, 전체 읽기, 한국어 번역, 원본 ID, 목표·복습 위치는 원본 JSONL과 SQLite를 기준으로 하며 CSV와 일치 검사했다. 원래 문장과 학습 순서를 변경하지 않았다.
- 원본 SQLite의 words/kanji 자료에서 표제어, 한국어 뜻, 읽기, 한자 훈음, 음독·훈독을 추출했다. 없는 한국 훈은 '훈 정보 없음'으로 표시한다. 한국 한자 음은 libhangul 직접 행에서 확보했다. 음·훈독의 점/하이픈은 KANJIDIC2의 형태 표기이며 화면용 문자열에서만 제거했다. 직접 원본의 한자 훈음 후보를 임의로 다른 문자에 복제하지 않았다.
- Janome 0.5.0을 전처리 전용 형태소 분석기로 사용했다(https://github.com/mocobeta/janome, Apache-2.0). 원본 DB의 표제어·읽기와 형태소 전체가 유일하게 일치하고 문장 전체 독음과 교차 검증되는 일반 단어만 연결했다. Janome의 자체 사전 뜻은 사용하지 않는다.
- 원본 日本語/한국어 뜻은 AI 작성 초안으로 독립적 원어민·전문가 검수되지 않았다. 이는 가공 과정에서도 변경하지 않았다.

## 사전·빈도 자료의 고지
- JMdict 및 KANJIDIC2: Electronic Dictionary Research and Development Group (EDRDG), https://www.edrdg.org/edrdg/licence.html (원본 manifest 표기 CC BY-SA 4.0 및 EDRDG 추가 조건). 파생 사전 필드에 적용되는 저작자 표시·동일조건 조항을 유지한다. https://www.edrdg.org/jmdict/j_jmdict.html, https://www.edrdg.org/kanjidic/kanjidic_legacy.html
- Unicode Unihan: Unicode License v3, https://www.unicode.org/license.txt; 원본 고지 `source_attribution/UNICODE_LICENSE.txt`.
- libhangul hanja.txt: BSD-3-Clause (Choe Hwanjin), 원본 고지 `source_attribution/LIBHANGUL_LICENSE.txt`. https://github.com/libhangul/libhangul/blob/717409ce61524bb3d8426060a384822f21354c62/data/hanja/hanja.txt
- 원본 어휘의 Anki 공유 덱 기반 자료, 원본의 BCCWJ 빈도 관련 자료: 공개 재배포 및 상업 이용 권한이 확인되지 않았다. **개인 학습용으로만 유지**하며 공개 배포 전 권리자와 이용조건 확인이 필요하다. BCCWJ 원본 코퍼스와 빈도 목록 자체는 입력 ZIP에 미포함이며 웹용 JSON에도 빈도/영문 뜻/내부 점수를 넣지 않았다.
- FrequencyWords: 원본 manifest 기준 CC BY-SA 4.0. 해당 빈도 값은 웹용 데이터에 포함하지 않았다.
- 원본 출처 및 버전, SHA, 포함·제외 사유, 라이선스 제약은 `source_attribution/source_manifest.csv`, `RAW_SOURCE_NOTES.md`, `snapshot_lock.json` 참조. 원본 별도 사전 파일의 실제 원시 다운로드 파일은 첨부 ZIP에 없으므로 새로 확보했다고 보고하지 않는다.
- 네이버 일본어 사전: 외부 검색 링크만 연결. 사전 콘텐츠를 수집하거나 재배포하지 않았다. 확인 URL: https://ja.dict.naver.com/#/search?query=%E7%A2%BA%E8%AA%8D (2026-12-21 브라우저에서 검색어 確認과 결과 확인).
