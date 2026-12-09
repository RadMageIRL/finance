// The errors RadMage Finance reported to Treasury (src/lib/data/source-reports.ts, rules R1 and R2;
// owner brief P117): the state a page shows comes from the dataset it is built from.
import { describe, expect, it } from 'vitest';
import {
  DEBT_REPORTS,
  RECORD_PATH,
  datasetReportStates,
  recordStatusText,
  reportChartNote,
  reportFor,
  reportState,
  reportStatusText,
  type ReportState,
} from '../../../src/lib/data/source-reports';

const corrected = reportFor('2025-08-04');
const pending = reportFor('2011-02-01');

describe('the reports to Treasury', () => {
  it('records the two dates, the values Fiscal Data published and the confirmed correction', () => {
    expect(DEBT_REPORTS.map((r) => [r.period, r.reply])).toEqual([['2011-02-01', 'pending'], ['2025-08-04', 'corrected']]);
    expect(corrected).toMatchObject({ original: '36828164797914.31', corrected: '36838164797914.31' });
    expect(pending?.corrected).toBeNull();
    expect(reportFor('2025-08-05')).toBeNull();
    expect(RECORD_PATH).toBe('corrections/#treasury-debt-2025-08-04');
  });

  it('R1: a confirmed correction is corrected only when the dataset holds the corrected value', () => {
    if (!corrected) throw new Error('no report');
    expect(reportState(corrected, '36838164797914.31')).toBe('corrected');
    expect(reportState(corrected, '36828164797914.31')).toBe('corrected-at-source');
    expect(reportState(corrected, '36838164797914.30')).toBe('changed');
    expect(reportState(corrected, null)).toBe('changed');
  });

  it('R2: a report Treasury is still working on is pending whatever the dataset holds', () => {
    if (!pending) throw new Error('no report');
    for (const v of ['14109842878903.50', '14109842878903.53', null]) expect(reportState(pending, v)).toBe('pending');
    expect(datasetReportStates(null).map((r) => [r.report.period, r.state])).toEqual([['2011-02-01', 'pending'], ['2025-08-04', null]]);
  });

  it('says what each state means, exact to the cent, and never claims a correction the data lacks', () => {
    if (!corrected || !pending) throw new Error('no report');
    expect(reportStatusText(corrected, 'corrected')).toBe('Corrected by Treasury after RadMage Finance reported it (Fiscal Data case 00106818, December 9, 2026): the total, first published as $36,828,164,797,914.31, is now $36,838,164,797,914.31, the sum of the published parts. The value first collected stays on record in Changes we observed.');
    expect(reportStatusText(corrected, 'corrected-at-source')).toMatch(/^Corrected by Treasury in its own data .* the total is now \$36,838,164,797,914\.31, the sum of the published parts\. This dataset still has the value first collected; /);
    expect(reportStatusText(pending, 'pending')).toBe('Reported to Treasury on November 21, 2026. Treasury says it is working on a correction (Fiscal Data case 00106818, December 9, 2026). Shown as published until then.');
    expect(reportChartNote(corrected, 'corrected')).toBe('Corrected by Treasury after RadMage Finance reported it; the chart shows the corrected total, $36,838,164,797,914.31.');
    const states: (ReportState | null)[] = ['corrected', 'corrected-at-source', 'changed', 'pending', null];
    const texts = states.map(recordStatusText);
    expect(new Set(texts).size).toBe(states.length);
    expect(texts[1]).toMatch(/still shows the value first collected/);
    expect(texts[3]).toMatch(/^Pending\. Treasury says it is working on a correction/);
    // House rules: no em or en dashes in public text.
    for (const t of [...texts, ...states.filter((s): s is ReportState => s !== null).flatMap((s) => [reportStatusText(corrected, s), reportChartNote(corrected, s)])]) expect(t).not.toMatch(/[\u2013\u2014]/);
  });
});
