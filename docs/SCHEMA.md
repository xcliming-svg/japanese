# 데이터 스키마

## 식별자와 관계

- 원본 단어 식별자는 `words.note_id` (INTEGER)이다. 신규 학습 레코드의 `source_word_id` 및 복습 ID는 이 값을 참조한다.
- `source_ordinal`은 원본 카드 순번이고, 결번이 있어 학습 순서와 일치하지 않는다.
- `priority_rank`는 학습 우선순위 순위, `learning_order`는 최종 학습 순서다. 두 값은 각각 1~972의 순열이다.
- 원본 SQLite는 읽기 전용으로 열고 SQLite backup API로 별개 DB를 생성한다. `words`, `kanji`, `word_kanji`, `jmdict_candidates`, `frequency_candidates`, `excluded`의 스키마 및 레코드를 그대로 유지한다.
- 모든 CSV는 UTF-8 BOM, JSONL과 JSON은 UTF-8이다. CSV의 복합 필드는 JSON 문자열, null은 빈 셀이다. JSONL은 각 행이 독립된 JSON 객체이다.

## output/learning_sequence.csv 및 .jsonl

| 필드 | 의미 |
|---|---|
| learning_order | 최종 학습 순서 |
| source_word_id, source_ordinal | 원본 SQLite PK, 원본 행 순번 |
| target_headword, target_reading | 원본 표제어 및 표제어 독음 |
| target_korean_meaning, target_source_english | 원본의 한국어 뜻 초안과 영문 의미 |
| target_pos | 원본 JMdict 품사 후보 배열(문맥상 확정 품사와 다를 수 있음) |
| jmdict_status, jmdict_entry_id, jmdict_candidate_entry_ids | 원본 매칭 상태, 확정 ID(없으면 null), 후보 ID 배열 |
| bccwj_status, bccwj_rank, bccwj_count, bccwj_pmw | BCCWJ 1.1 단일 매칭 상태 및 실제 측정값; 다중/미매칭에 확정값을 채우지 않음 |
| bccwj_candidates | 원본 다중 후보를 포함한 후보 레코드 |
| opensubtitles_count, opensubtitles_surface | 원본 자막 코퍼스 표면형 카운트 및 표기 |
| observed_frequency_component, frequency_component_basis | 관측 빈도에서 산출한 0~100 상대 점수 및 사용 자료. 관측 빈도 자체가 아님; 없으면 null / none |
| ai_utility_score | AI 활용도 0~100 (빈도와 구분) |
| ai_daily_1_5, ai_collocability_1_5, ai_sentence_productivity_1_5, ai_relation_1_5 | 주관적 학습 활용도 지표(1~5) |
| priority_score, priority_rank | 결합한 점수 및 정렬 순위 |
| review_1_id, review_2_id | 이전 학습 단어의 note_id; 첫 문장에는 둘 다 null, 둘째에는 하나만 존재 |
| review_1_headword, review_2_headword | 복습 표제어 |
| review_1_introduction_order, review_2_introduction_order | 해당 복습 단어를 최초 도입한 학습 단계 |
| review_1_surface, review_2_surface | 문장에서 지정 복습어가 실현된 형태 |
| sentence_ja, sentence_reading, sentence_ko | 일본어 예문, 전체 가나 독음, 한국어 번역 |
| target_surface | 문장에 사용한 신규 어휘의 실현형 |
| usage_forms | 신규 및 복습어의 문맥 위치와 활용형, 읽기, 형태 규칙 판정 등 |
| collocation_and_transitivity | 관계가 등록된 어휘쌍, 사전 자동사/타동사 후보, 조사 후보와 해당 문맥, 특별 용법 메모 |
| machine_validation_status | 기계적 구조/형태 규칙 통과 여부 |
| linguistic_validation_status | AI 작성 및 문맥 검토, 독립 원어민 검수를 하지 않았다는 별도 표시 |
| future_exact_surface_candidates | 미도입 다문자 표제어의 독립적 표면형 휴리스틱 후보. 정확한 형태소 분석 결과가 아님 |
| prior_incidental_exact_surface_candidates | 지정 복습 외에 우연히 등장한 선행 단어 후보; 복습 집계에 미포함 |
| exception_notes | 개별 문장 관련 예외/주의사항 |
| author_order | 편집 원문에서의 작성 순서. 최종 학습 순서가 아님 |

### usage_forms 배열

각 객체의 `word_id`, `role`(target/review), `headword`, `lexical_surface`, `surface`, `surface_reading`, `start`, `end`, `form_check`, `source_pos_candidates`, `source_transitivity_candidates`, `following_particle_candidate`, `context_excerpt`를 제공한다. 필요한 경우 `source_pos_note`, `ai_usage_note`가 추가된다.

문자 위치는 Python 유니코드 문자열의 0-based 반개구간 [start,end)이다. 일본어 예문의 해당 부분과 surface가 일치한다. する형 접미어가 확인되는 경우 surface에 する 활용형을 포함하고 lexical_surface에는 표제어 어간을 남긴다. 조사 후보는 인접 문자열 규칙의 결과이며 통사적 격 관계를 확정하지는 않는다.

`form_check`: dictionary_form (표제어 그대로), rule_match (사전 품사/활용 규칙에 일치), suru_rule_match (する 계열 규칙에 일치), manual_check_required (규칙 밖 형태).

## output/review_statistics.csv

단어별 972행. `word_id`, `headword`, `learning_order`, `priority_rank`, `review_count`, `review_steps`, `review_intervals`, `first_review_gap`, `mean_review_gap`, `max_review_gap`, `last_review_order`, `steps_since_last_occurrence`, `opportunities_after_introduction`, `unreviewed`.

최초 도입에서 첫 지정 복습까지의 간격과 이후 지정 복습 사이의 간격을 단계 수로 계산한다. 지정되지 않은 우연한 출현은 집계하지 않는다. 0회 단어는 빈 배열을 사용하며 간격 평균·최댓값·마지막 복습 단계는 null이다.

## output/exceptions.csv

`category`, `learning_order`, `word_id`, `headword`, `detail`, `status`.

구조적 오류뿐만 아니라 검증 경고와 복습 커버리지 한계도 기록한다. `no_designated_review`는 지정 복습 0회, `review_concentration`은 선정한 경보 기준인 12회 이상, `source_pos_sense_mismatch`는 원본 품사와 예문 용법 불일치 주의이다. 동일 단어가 여러 범주에 기록될 수 있다.

## output/validation_report.json

원본 SHA-256, 매칭 상태/빈도 자료 가용성, 생성 건수, 기계 검증, 언어 검토 범위/한계, 복습 횟수·간격 통계, 예외 유형, 학습 순서 계산 방법을 기록한다.

## SQLite 추가 객체

| 이름 | 설명 |
|---|---|
| learning_sequence | 각 단계 한 행. 주요 검색 필드와 전체 record_json |
| learning_usage | 각 단계·단어 역할별 실제 활용형 2,913행. PK(learning_order,word_id) |
| learning_priority | 원본 ID별 우선순위 972행 및 점수 상세 record_json |
| learning_review_statistics | 원본 ID별 복습 통계 972행 |
| learning_exceptions | 예외/주의사항 |
| learning_with_dictionary | 신규 학습 레코드와 원본 words를 결합한 VIEW |

SQLite 3.8+의 기본 기능으로 사용 가능하며, JSON 필드 조회에는 JSON1 지원 환경을 권장한다.

```sql
SELECT learning_order, headword, reading, sentence_ja, sentence_reading, sentence_ko
FROM learning_with_dictionary ORDER BY learning_order LIMIT 20;

SELECT l.learning_order, u.role, w.headword, u.surface, u.surface_reading
FROM learning_usage u
JOIN learning_sequence l USING(learning_order)
JOIN words w ON w.note_id=u.word_id
WHERE u.word_id=(SELECT note_id FROM words WHERE headword='確認')
ORDER BY l.learning_order;

SELECT w.headword, s.review_count, s.learning_order
FROM learning_review_statistics s JOIN words w ON w.note_id=s.word_id
WHERE s.review_count=0 ORDER BY s.learning_order;
```
