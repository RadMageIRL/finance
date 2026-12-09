// Errors RadMage Finance reported to a data source, and what the source has said since (owner
// brief P117, 2026-12-09). The facts are the report and Treasury's reply; the status a page shows
// is worked out from the dataset it is built from, so a page never claims that the published data
// carries a correction it does not carry yet:
//   R1. A report the source says it corrected is `corrected` when the dataset's value for the
//       period equals the corrected value, `corrected-at-source` when it still equals the value
//       first published, and `changed` when it equals neither (a later change to read in the log
//       of the changes we observed).
//   R2. A report the source says it is still working on is `pending`, whatever the dataset holds.
// Dates are Eastern Time dates. Amounts are decimal strings exactly as Fiscal Data publishes them.
import { observations, type EconDataset } from './econ';
import { formatDay, groupDigits } from './format';

export const TREASURY_CASE = 'Fiscal Data case 00106818';
/** The Eastern Time date on which the report went to Treasury's Fiscal Data team. */
export const REPORTED_ON = '2026-11-21';
/** The date of Treasury's reply. */
export const RESPONDED_ON = '2026-12-09';
/** The record, on the Corrections page, that the home page and the debt page link to. */
export const RECORD_PATH = 'corrections/#treasury-debt-2025-08-04';

export type ReportState = 'corrected' | 'corrected-at-source' | 'changed' | 'pending';

export interface SourceReport {
  series: 'debt-total';
  period: string;
  /** What the source said in its reply. */
  reply: 'corrected' | 'pending';
  /** The value first published and collected. */
  original: string;
  /** The corrected value, for a correction the source confirmed. */
  corrected: string | null;
}

export const DEBT_REPORTS: readonly SourceReport[] = [
  { series: 'debt-total', period: '2011-02-01', reply: 'pending', original: '14109842878903.50', corrected: null },
  { series: 'debt-total', period: '2025-08-04', reply: 'corrected', original: '36828164797914.31', corrected: '36838164797914.31' },
];

export const reportFor = (period: string): SourceReport | null => DEBT_REPORTS.find((r) => r.period === period) ?? null;

/** R1, R2: the state of a report, given the dataset's value for its period (null: no value). */
export function reportState(report: SourceReport, value: string | null): ReportState {
  if (report.reply === 'pending' || report.corrected === null) return 'pending';
  if (value === report.corrected) return 'corrected';
  if (value === report.original) return 'corrected-at-source';
  return 'changed';
}

/** "$36,838,164,797,914.31" (the debt page's exact display, D9; the amounts here are positive). */
const usd = (value: string): string => `$${groupDigits(value)}`;

/** The status of a report as a sentence or two, for the debt page and the Corrections page. */
export function reportStatusText(report: SourceReport, state: ReportState): string {
  const reply = `${TREASURY_CASE}, ${formatDay(RESPONDED_ON)}`;
  const corrected = report.corrected === null ? '' : usd(report.corrected);
  switch (state) {
    case 'pending':
      return `Reported to Treasury on ${formatDay(REPORTED_ON)}. Treasury says it is working on a correction (${reply}). Shown as published until then.`;
    case 'corrected':
      return `Corrected by Treasury after RadMage Finance reported it (${reply}): the total, first published as ${usd(report.original)}, is now ${corrected}, the sum of the published parts. The value first collected stays on record in Changes we observed.`;
    case 'corrected-at-source':
      return `Corrected by Treasury in its own data after RadMage Finance reported it (${reply}): the total is now ${corrected}, the sum of the published parts. This dataset still has the value first collected; the corrected value replaces it after our weekly check of the full history finds it and a person approves it.`;
    case 'changed':
      return `Treasury reported a correction to ${corrected} (${reply}), but this dataset has neither that value nor the one first published. See Changes we observed.`;
  }
}

/** A short note for the charts of the debt page. */
export function reportChartNote(report: SourceReport, state: ReportState): string {
  switch (state) {
    case 'pending':
      return 'Reported to Treasury, which says it is working on a correction.';
    case 'corrected':
      return `Corrected by Treasury after RadMage Finance reported it; the chart shows the corrected total, ${report.corrected === null ? '' : usd(report.corrected)}.`;
    case 'corrected-at-source':
      return 'Treasury has since corrected it in its own data; the correction reaches this chart after our review.';
    case 'changed':
      return 'Treasury reported a correction; see Changes we observed.';
  }
}

/** Each report with its state in a dataset (null without a dataset for a confirmed correction), oldest record date first. */
export function datasetReportStates(ds: EconDataset | null): { report: SourceReport; state: ReportState | null }[] {
  const total = ds ? observations(ds, 'debt-total') : null;
  // R2 needs no dataset: a pending report is pending whatever the data holds.
  return DEBT_REPORTS.map((report) => ({ report, state: report.reply === 'pending' ? 'pending' : total ? reportState(report, total.find((o) => o.period === report.period)?.value ?? null) : null }));
}

/** The status line of the Corrections page record, for RadMage Finance's own published data. */
export function recordStatusText(state: ReportState | null): string {
  switch (state) {
    case 'pending':
      return 'Pending. Treasury says it is working on a correction; until then the three amounts are shown as published.';
    case 'corrected':
      return "Corrected by Treasury, and the correction is in RadMage Finance's data. The National Debt Tracker lists the change in its log of the changes we observed, with the value first collected; earlier snapshots keep that value unchanged.";
    case 'corrected-at-source':
      return "Corrected by Treasury. RadMage Finance's data still shows the value first collected: the correction replaces it after our weekly check of Treasury's full history finds it and a person approves it. The National Debt Tracker then lists the change in its log of the changes we observed, and earlier snapshots keep the value first collected.";
    case 'changed':
      return "Corrected by Treasury, but RadMage Finance's data holds a different value; see the National Debt Tracker's log of the changes we observed.";
    case null:
      return "Corrected by Treasury. In RadMage Finance's data the correction replaces the value first collected after our weekly check of Treasury's full history and a person's approval, and the change is listed in the National Debt Tracker's log of the changes we observed.";
  }
}
