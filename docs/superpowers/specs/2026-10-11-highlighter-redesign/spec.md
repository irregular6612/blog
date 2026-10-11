# 형광펜 리디자인 구현 스펙 (2026-10-11)

승인된 시안: `mockup.html` (같은 폴더). 이 HTML이 시각적 기준(source of truth)이다. 세 페이지가 들어 있다:
`#pg-home`(랜딩), `#pg-wiki`(위키 대시보드), `#pg-note`(논문 노트 읽기 페이지). CSS는 `<style>`에, 상호작용은 `<script>`에 있다.
`keyword-graph-sample.json`은 Topic 키워드 그래프의 예시 출력(노드/엣지/좌표)이다.

## 공통 원칙

- Quartz v4 (Preact, SCSS). CLAUDE.md의 코드 스타일을 따른다. 세미콜론 없음, Prettier, strict TS, `any`/`@ts-ignore` 금지(기존 inline-script import의 `@ts-ignore`만 예외).
- 라이트/다크 둘 다. Quartz는 `<html saved-theme="light|dark">`로 테마를 바꾼다. 모든 색은 CSS 변수로만 쓴다.
- 랜딩은 KO/EN 둘 다. 기존 `T` 컴포넌트(`quartz/components/LangText.tsx`)와 `<html saved-lang>` 체계를 그대로 쓴다. 보이는 모든 문구를 `<T en ko />` 또는 `localizedPair`로 제공한다.
- 커밋하지 않는다. 작업 끝에 `npm run check`(tsc 기존 에러 19개는 Bases/contentIndex 쪽 기존 문제라 허용, 새 에러 0), `npm run test`, 그리고 build 담당만 `npx quartz build`.
- em dash(—), en dash(–) 를 UI 문구에 쓰지 않는다. 가운뎃점(·)도 한 줄에 하나까지만.
- 섹션 제목 위의 대문자 eyebrow 라벨, 카드 남용, 트랙이 깔린 진행 막대는 쓰지 않는다. 시안이 쓴 것만 쓴다.

## 토큰 (워크스트림 A가 정의, 나머지는 이름만 쓴다)

`quartz/styles/custom.scss`에 `:root`와 `:root[saved-theme="dark"]`로 정의한다. 값은 mockup.html의 `:root` / dark 블록을 그대로 옮긴다.

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| `--bg` | #fffdf7 | #12141a | 페이지 배경 (Quartz `--light`와 같은 값) |
| `--card` | #ffffff | #191c24 | 카드, 표, 툴바 배경 |
| `--tint` | #fff6c2 | #332d12 | 연노랑 틴트(행 hover, lab 배지) |
| `--line` | #ebe6d6 | #272c37 | 1px 경계선 (Quartz `--lightgray`와 같은 값) |
| `--line2` | #f3efe2 | #1f232c | 더 옅은 경계선 |
| `--ink` | #14213d | #f1f2f5 | 제목, 강조 글자 (Quartz `--dark`) |
| `--fg` | #303a55 | #c8cdd6 | 본문 글자 (Quartz `--darkgray`) |
| `--mute` | #6f7890 | #8a92a3 | 보조 글자 (Quartz `--gray`) |
| `--accent` | #ffe14d | #ffd93d | 노란 마커 |
| `--pen` | #1f4fe0 | #96abff | 링크, 볼펜 파랑 (Quartz `--secondary`) |
| `--mark` / `--markink` | #ffe566 / #14213d | #5a4a10 / #ffeaa7 | 본문 하이라이트 바탕/글자 |
| `--red` `--amber` `--green` | #d6453a #e39a2c #2e8b57 | #ff8a7a #f0b45a #6fcf97 | 상태색 |
| `--n1..--n4` | #ffe14d #ffb3c7 #b9f0d6 #cfe0ff | #e8c83a #e39ab0 #8fd4b4 #a9bff0 | 데이터 색 |
| `--shadow` | mockup 참조 | mockup 참조 | 툴바 그림자 |
| `--display` | "Bricolage Grotesque", … | | 라틴 제목과 숫자 |
| `--kr` | "IBM Plex Sans KR", … | | 본문(한글 포함) |
| `--mono` | "IBM Plex Mono", … | | 코드 |
| `--hand` | "Gaegu", cursive | | 손글씨 주석 하나 |
| `--r` | 12px | | radius lock |

Quartz 자체 변수(`--light --lightgray --gray --darkgray --dark --secondary --tertiary --highlight --textHighlight`)는 `quartz.config.ts`의 colors로 같은 값을 넣어 기존 컴포넌트(검색, 팝오버, 그래프)도 새 톤을 따르게 한다. `--tertiary`는 라이트 #1f4fe0 / 다크 #96abff, `--highlight`는 `--tint`, `--textHighlight`는 `--mark`.

폰트는 `quartz.config.ts` typography로: header `Bricolage Grotesque`(weights 500,600,700,800), body `IBM Plex Sans KR`(400,500,600,700), code `IBM Plex Mono`. Gaegu(700)는 Head의 Google Fonts 링크에 추가하거나 custom.scss 상단 `@import url(...)`로 로드한다.

## 워크스트림 A: 기반 (토큰, 폰트, 내비, 전역 타이포)

소유 파일: `quartz.config.ts`, `quartz/styles/custom.scss`, `quartz/components/TopNav.tsx`, `quartz/components/Head.tsx`(폰트 링크만), `quartz/components/Darkmode.tsx`/`styles/darkmode.scss`(아이콘 크기만), `quartz/components/LangToggle.tsx`(색만).

1. 위 토큰을 custom.scss에 정의. 본문 기본: `body { font-family: var(--kr); font-size: 16px; line-height: 1.6; color: var(--fg); background: var(--bg) }`. 제목 `h1..h3`는 `font-family: var(--display); font-weight: 700; letter-spacing: -0.02em`. 단, 한글이 섞인 제목은 Bricolage에 한글 글리프가 없어 Plex KR로 폴백되므로 자연스럽다.
2. TopNav를 mockup `.topnav`처럼: 높이 64px, 반투명 배경 + blur, 왼쪽 브랜드, 오른쪽 링크(홈, CV, 논문, 프로젝트, 발표, 수상, 위키) + LangToggle + Darkmode 버튼(34px 원형 테두리 버튼). 현재 Wiki 드롭다운(현황/논문/개념)은 유지하되 mockup 톤으로. `#quartz-body:has(.portfolio-root)` 1열 규칙은 유지. 모바일 규칙도 mockup `@media (max-width: 560px)` 참조.
3. 전역 `.btn`, `.chip`, `.card`, `.lnk`, `.pill` 클래스를 custom.scss에 mockup 값 그대로 넣는다(다른 워크스트림이 공유).
4. `npx quartz build` 성공 확인. 내비가 index/papers/wiki/논문 노트 페이지에서 깨지지 않는지 빌드 결과 HTML을 grep으로 확인.

## 워크스트림 B: 논문 노트(콘텐츠) 페이지

소유 파일: `quartz.layout.ts`(defaultContentPageLayout만), `quartz/components/Properties.tsx`, `quartz/components/ArticleTitle.tsx`, `quartz/components/TableOfContents.tsx` + `styles/toc.scss`, `quartz/components/Backlinks.tsx` + `styles/backlinks.scss`, `quartz/components/Breadcrumbs.tsx` + `styles/breadcrumbs.scss`, `quartz/components/ReadingProgress.tsx` + `styles/readingprogress.scss`, 새 파일 `quartz/components/NoteMeta.tsx`, 새 파일 `quartz/styles/note.scss`(A가 custom.scss에서 `@use "./note.scss";`로 끌어온다. B가 그 한 줄을 추가한다).

mockup `#pg-note` 기준:

1. 레이아웃: 가운데 본문(최대 44rem) + 오른쪽 13.5rem 레일. 왼쪽 Explorer 사이드바와 Graph는 콘텐츠 페이지에서 제거한다(검색은 TopNav 아니면 레일 상단 작은 검색 버튼으로 유지). 레일: 목차(활성 항목에 `--accent` 세로줄), 그 아래 "연결"(Base 링크 `linked-bases`, 백링크, type). 모바일에서는 레일이 본문 아래로.
2. 제목: `.note-title` 규칙 그대로. `font-size 2.05rem; line-height 1.25; font-weight 700; text-wrap: pretty; word-break: keep-all; overflow-wrap: anywhere`. 마커 span 없음.
3. `NoteMeta`(Properties 대체): 제목 아래 3열 격자 카드. 표시 순서와 라벨: 저자(Author), 출처(Journal/Conference + Published Year), 분류(Category), 읽은 깊이(Read-Depth, 이모지 제거 + Reading-Status를 "읽는 중/완료/시작 전"으로), 리뷰(Review-Date, YYYY-MM-DD), 원문(URL, 도메인+경로만 표시). `type: paper`가 아닌 노트는 존재하는 필드만 2열로. `Topic`은 쉼표로 나눠 `.chip`으로. `Comment`는 `.comment`(왼쪽 4px 노란 선) 리드로. frontmatter에 없는 필드는 생략. 제외 키: title, draft, tags, linked-bases, Lab(빈 값).
4. 본문 타이포: `.body` 규칙(1.02rem, 1.78). 표는 `overflow-x:auto` 래퍼 + 머리글 아래 2px `--ink` 선. callout은 얇은 테두리 상자 하나, 종류별 색은 제목 글자색으로만(`callouts.scss`의 `--color` 유지하되 `--bg`를 `--card`, `--border`를 `--line`으로).
5. 하이라이트 수정(핵심): note.scss에
   ```scss
   article mark, article .text-highlight, article span[style*="#d4b106"], article font[color="#ffff00"] {
     background: var(--mark) !important; color: var(--markink) !important;
     padding: 0.04em 0.22em; border-radius: 4px; box-decoration-break: clone; -webkit-box-decoration-break: clone;
   }
   article font[color="#ff0000"] { color: var(--red) !important; font-weight: 600; }
   ```
   `font` 태그와 inline style이 sanitizer를 통과해 실제 HTML에 남는지 `public/public/AI/Papers/*.html`로 확인(현재 남아 있음).
6. 읽기 진행 바는 상단 3px `--accent`. Breadcrumbs는 `.crumbs` 톤. ContentMeta(날짜, 읽기 시간)는 메타 카드 안 "리뷰" 옆이 아니라 제목 위 crumbs 줄 오른쪽 끝에 작게.
7. 테스트: `NoteMeta` 포맷 함수(깊이/상태 정규화, URL 축약)는 순수 함수로 분리해 `quartz/components/NoteMeta.test.ts`로 검증.

## 워크스트림 C: 위키 대시보드

소유 파일: `quartz/components/pages/WikiDashboard.tsx`(+ `.test.tsx`), `quartz/plugins/emitters/wikiDashboard.tsx`, `quartz/util/wiki.ts`(+ `.test.ts`), 새 파일 `quartz/util/keywordGraph.ts`(+ `.test.ts`), 새 파일 `quartz/components/scripts/wikiDashboard.inline.ts`, 새 파일 `quartz/components/styles/wikiDashboard.scss`.

mockup `#pg-wiki` 기준. 데이터는 두 군데에서 온다: `content/_generated/wiki-summary.json`(기존 `loadWikiSummary`)과 `allFiles`의 paper frontmatter(`extractPaperRecord` 재사용, `quartz/util/papers.ts`).

1. 헤더: h1 "Research Wiki" + 설명 + 세그먼트(전체/논문/개념/강의, 숫자는 summary `notes.by_type`). 세그먼트는 아래 탐색 표의 type 필터와 연동(개념/강의는 표에 행이 없으면 빈 상태 문구).
2. 지표 카드 4장(mockup `.metric`): 노트(합계, 이번 달 증가 = Review-Date가 이번 달인 노트 수, 유형별 바 3줄), 읽은 깊이(Full/Summary/Abstract 수, 분모는 논문 수), 점검 대기(summary health), 리뷰 활동(올해 월별 미니 막대). 손글씨 주석 `.annot` "lint가 자동으로 만든 리포트"(`--hand`).
3. 관심 지도(mockup `.graphbox`): `quartz/util/keywordGraph.ts`에 `buildKeywordGraph(records, { top: 34, minEdge: 2 })`를 만든다. 입력은 paper record의 `topic` 원문(쉼표/세미콜론/슬래시로 분리). 동의어 사전은 keyword-graph-sample.json을 만든 매핑을 참고해 모듈 상수로 둔다(LLM Agent→LLM agents, ARC→ARC-AGI, Mechanistic interpretability/XAI→Interpretability, safety/LLM Safety→AI Safety, RL→Reinforcement Learning, LLM Self-Awareness→Self-awareness, LLM self-knowledge/LLM introspection→Self-knowledge, LLM Benchmark→Benchmark, Recurrent depth→Looped transformer 등). 힘 기반 배치는 빌드 시 결정론적으로(고정 시드, 600회 반복, viewBox 760x520, 반지름 `8 + sqrt(count) * 3.2`). 출력 `{ nodes: {id, count, x, y, r}[], edges: {s, t, w}[] }`. 컴포넌트는 SVG를 정적으로 렌더(원, 선, 라벨; `count >= 25`는 `.hot`), inline script가 hover(이웃만 켜기)와 click(키워드 필터 + 표로 스크롤)을 붙인다. 테스트: 동의어 병합, top-N, 고립 노드가 최소 1개 엣지를 갖는지, 좌표가 viewBox 안에 있는지.
4. 차트 2개: 월별 리뷰 수(올해, Review-Date 기준, 막대 위 숫자), 분야(summary `notes.by_domain` 상위 7 + 그 외).
5. 탐색(mockup `.explorer`): 모든 paper record를 행으로. 열: 제목(+학회 small), 저자, 연도, 카테고리 pill, 깊이(3칸 점 + 라벨), 상태 pill, 리뷰(MM-DD). 행에 `data-title data-author data-year data-cat data-dp data-st data-review data-venue data-topics`(topics는 정규화된 키워드를 `|`로). 툴바(sticky): 검색, 정렬 select, 건수. 칩 facet: 카테고리(TOP_CATEGORIES, 건수), 상태, 깊이. inline script는 mockup `<script>`의 explorer 부분을 옮긴다(필터 AND, 열 머리글 정렬, 빈 상태, 필터 지우기). 행이 600개가 넘으므로 초기에는 최근 리뷰순 상위 50행만 보이고 "더 보기" 버튼으로 50씩 추가, 검색/필터 시에는 전체에서 거른다.
6. 품질 큐 strip(mockup `.queues`). 푸터 문구는 mockup 그대로.
7. 기존 `/papers`, `/concepts` 페이지는 손대지 않는다(토큰만 상속).

## 워크스트림 D: 랜딩 (index)

소유 파일: `quartz/components/pages/Portfolio.tsx`, `quartz/util/portfolio.ts`(+ `.test.ts`), `data/profile.yaml`(필드 추가만), `quartz/components/pages/Projects.tsx`(ProjectCard 스타일만).

mockup `#pg-home` 기준. KO/EN 필수.

1. 2단: 왼쪽 17rem sticky `.me`(사진 4:5, 이름, 역할, 소속, 연락처 목록 아이콘 15px), 오른쪽 본문. 960px 이하에서 1단.
2. 상단 문장: `.lede`(bio 두 문장, `<br>`로 두 줄) + `.statement`(질문 한 줄, `white-space: nowrap`, 560px 이하 normal) + "사람으로" 부분 마커 밑줄 `.u`. profile.yaml에 `question: { en: "What makes us human?", ko: "무엇이 우리를 사람으로 만드는가?" }`와 `questionMark: { en: "human", ko: "사람으로" }`를 추가하고, 컴포넌트가 질문 문자열에서 마크 부분을 찾아 `<span class="u">`로 감싼다(없으면 그냥 출력). bio는 기존 `bio` 필드를 쓰되 문장 끝 마침표 뒤에서 `<br>`로 나눈다.
3. about 문단 `.about`(1.05rem, 1.75, 60ch). 관심사 `.chip` 목록.
4. 섹션 `.hsec`: 소식(연도 거터 + 문장), 주요 논문(`.pub` 행: 연도 거터, 제목 + `.lab` 배지, 저자(본인 bold), 한 줄 설명 = abstract 첫 문장 요약은 하지 말고 projects.yaml에 `summary: {en, ko}` 필드를 추가해 쓴다. 지금은 두 논문에 mockup의 한국어 설명을 `ko`로, 영어는 abstractEn 첫 문장을 `en`으로 넣는다), 버튼 `.chip`(초록 토글은 기존 `<details>` 유지, PDF 없으면 `.chip.dis` "PDF 준비 중").
5. "읽고 정리한 것들" 섹션은 넣지 않는다. 푸터는 mockup 문구를 KO/EN으로.
6. 사진은 기존 `profile.photo` 경로를 그대로.
7. 테스트: 질문 마크 감싸기, bio 줄나눔 함수.

## 검증 (오케스트레이터)

- `npm run check`, `npm run test`, `npx quartz build`.
- 빌드 산출물에서 `public/index.html`, `public/wiki.html`, `public/public/AI/Papers/The-Superintelligent-Will-*.html`을 열어 토큰 변수와 클래스가 들어갔는지 확인.
