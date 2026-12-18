const LINK_RULE = `
## 출처 규칙 (필수)
- **근거** 줄에 [매체명](https://실제URL) 형식
- 웹 검색으로 확인한 URL만 사용`;

export function dailiesLogsToMarkdown(logs: { iso: string; content: string }[]): string {
  return logs
    .map((d) => {
      if (!d.content.trim()) return '';
      return `# ${d.iso}\n\n${d.content}`;
    })
    .filter(Boolean)
    .join('\n\n');
}

/** 주간 상위 LLM — 제목·요약만 (분석·본문 제외) */
export function compactDailyLogForTrend(content: string): string {
  const lines: string[] = [];
  for (const line of content.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    if (/^#{1,3}\s/.test(t)) lines.push(t);
    else if (/^\*\*요약\*\*/.test(t)) lines.push(t.length > 320 ? `${t.slice(0, 317)}…` : t);
  }
  return lines.join('\n');
}

const WEEKLY_TREND_INPUT_MAX = 45_000;

/** Prompt is too long 방지 — 최근 일부터 넣고 상한까지만 */
export function dailiesLogsToMarkdownForWeekly(logs: { iso: string; content: string }[]): string {
  const sorted = [...logs].sort((a, b) => a.iso.localeCompare(b.iso));
  const chunks: string[] = [];
  let total = 0;

  for (let i = sorted.length - 1; i >= 0; i--) {
    const d = sorted[i];
    const body = compactDailyLogForTrend(d.content);
    if (!body.trim()) continue;
    const chunk = `# ${d.iso}\n\n${body}\n`;
    if (total + chunk.length > WEEKLY_TREND_INPUT_MAX && chunks.length > 0) break;
    chunks.unshift(chunk);
    total += chunk.length;
  }

  if (chunks.length < sorted.filter((d) => compactDailyLogForTrend(d.content).trim()).length) {
    console.warn(
      `주간 상위 입력 축소 — ${sorted.length}일 중 ${chunks.length}일만 프롬프트에 포함 (${total}자)`,
    );
  }
  return chunks.join('\n\n');
}

export function dailyTrendingPrompt(
  runStamp: string,
  newsDateIso: string,
  newsDateHuman: string,
  dailyMarkdown: string,
): string {
  return `지금은 ${runStamp}이다. 아래는 **${newsDateHuman} (${newsDateIso}, KST)** 일일 리서치에 **이미 수집된** 기사·이슈다. 새 기사를 찾거나 수집하지 마.

## 임무
웹 검색으로 **지난 24시간(KST, ${newsDateHuman} 하루)** 각 이슈의 **보도 건수**·**SNS 언급 횟수**를 추정하고, **데일리 급등 순위**를 매겨라.
입력에 없는 새 이슈를 만들지 마. **주간·과거 날짜 이슈는 제외** — 아래 수집본·24시간 보도만.

## 입력 (오늘 수집본 — 읽기 전용)
${dailyMarkdown}

## 작성 규칙
- 비슷한 사건은 **하나의 이슈**로 묶어라
- **3~5개**만, 파급 큰 순 (**제목 앞에 1· 2· 같은 순번 붙이지 마**)
- **보도** · N편 — 오늘 웹에서 확인된 관련 보도·기사 건수 (숫자+편만, 설명 금지)
- **언급** · N회 — X·Reddit·링크드인 등 SNS·커뮤니티 언급 추정 횟수 (숫자+회만, 설명 금지)
- **급등** · 예/아니오
- **요약** · 2문장 이내 (모달용)
- **근거** · [매체명](실제URL) 1개 이상
- **점수**·**조회**·**종합**·**%** 는 **쓰지 마**
${LINK_RULE}

## 출력 형식 (마크다운 — 다른 말 없이 본문만)

### ## 데일리 급등 스냅샷
**업데이트** · ${runStamp}
**대상일** · ${newsDateIso}

### ## 급등 이슈

### (통합 이슈명 — 짧은 헤드라인)
**보도** · 5편
**언급** · 12회
**급등** · 예
**요약** · (2문장 이내)
**근거** · [매체1](URL), [매체2](URL)

(3~5개 반복. 해당 없으면 ### ## 급등 이슈 아래 \`- 오늘 급등 이슈 없음\` 한 줄)`;
}

export function weeklyTrendingPrompt(
  runStamp: string,
  dateFrom: string,
  dateTo: string,
  weekMarkdown: string,
  windowDays: number,
): string {
  return `지금은 ${runStamp}이다. 아래는 **${dateFrom} ~ ${dateTo} (KST, 최근 ${windowDays}일)** 일일 리서치에 **이미 수집된** 기사·이슈다. 새 기사를 찾거나 수집하지 마.

## 임무
웹 검색으로 **해당 기간(KST)** 각 이슈의 **보도 건수**를 추정하고, **주간 상위 언급 순위**를 매겨라.
입력에 없는 새 이슈를 만들지 마.

## 입력 (주간 수집본 — 읽기 전용)
${weekMarkdown}

## 작성 규칙
- 비슷한 사건은 **하나의 이슈**로 묶어라
- **3~5개**만, 기간 내 파급 큰 순 (**제목 앞에 1· 2· 같은 순번 붙이지 마**)
- **보도** · N편 — 기간 내 관련 보도·기사 건수 (숫자+편만, 설명 금지)
- **언급**·**SNS**·**조회** 는 **쓰지 마**
- **요약** · 2문장 이내 (모달용)
- **근거** · [매체명](실제URL) 1개 이상
- **급등**·**점수**·**%** 는 **쓰지 마**
${LINK_RULE}

## 출력 형식 (마크다운 — 다른 말 없이 본문만)

### ## 주간 상위 스냅샷
**업데이트** · ${runStamp}
**대상** · ${dateFrom} ~ ${dateTo}

### ## 상위 이슈

### (통합 이슈명 — 짧은 헤드라인)
**보도** · 8편
**요약** · (2문장 이내)
**근거** · [매체1](URL), [매체2](URL)

(3~5개 반복. 해당 없으면 ### ## 상위 이슈 아래 \`- 해당 기간 상위 이슈 없음\` 한 줄)`;
}
