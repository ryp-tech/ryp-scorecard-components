// Conversation Quality: the data shapes. Everything that describes a particular scoring framework (outcome
// names, checkpoint labels, score bands, the baseline window) comes from the consumer as a `CQFramework`;
// this package ships none, only a synthetic example for its own tests.

/** One scored call. Field names are the compact keys of the consumer's call rows. */
export interface CQCall {
  /** Call date, 'YYYY-MM-DD' (local business date). */
  date: string;
  /** Call time, 'HH:MM' (optional). */
  tm?: string;
  /** Coordinator's id (any stable string). */
  cu?: string;
  /** Coordinator's display name. */
  co?: string;
  /** Call id (the consumer's key for one call; used by its own link builders). */
  call_id?: string;
  /** Case id. */
  ci?: string;
  /** Case number shown on the link. */
  cn?: string;
  /** Call score 0 to 100 (newer rows). */
  sp?: number | null;
  /** Each outcome's percentage 0 to 100, in framework order; null where the outcome does not apply. */
  p?: Array<number | null> | null;
  /** The detail outcome's group percentages 0 to 100, in framework order; null where a group does not apply. */
  p2?: Array<number | null> | null;
  /** The detail outcome's checkpoints, one character each: '1' met, '0' not met, '-' does not apply. */
  c2?: string | null;
  /** Open questions on the call (a coaching count, in no score). */
  oq?: number | null;
  /** Reference call score 0 to 1 (older rows). */
  s?: number | null;
  /** Reference outcome scores, one character each: '0', '1', '2' or '-' (older rows). */
  g?: string | null;
  /** 1: the case is old enough to count towards the booking rate. */
  el?: number;
  /** 1: the call gets the booking credit. */
  bk?: number;
  /** Every checkpoint, coded as `c2`, in the order of `framework.checkpoints`. */
  ck?: string | null;
  /** Quotes per outcome (q1..qN) and the client line (qf). */
  [quote: `q${number}`]: string | undefined;
  qf?: string;
  /** Recording link or path (the consumer's link builder decides what to do with it). */
  lk?: string | null;
  /** 1 when the call has a recording (for consumers that serve recordings by call id instead of `lk`). */
  rec?: number | boolean | null;
  /** Sample weight for the call's own period (missing = 1; 0 = not in the sample). */
  w?: number | null;
  /** Baseline sample weight (missing = 1; 0 = not in the baseline sample). */
  wb?: number | null;
}

export interface CQGate { n: number; name: string }
export interface CQGroup { key: string; label: string }
export interface CQDetailCheckpoint { name: string; group: string; label: string }
export interface CQCheckpoint { outcome: number; name: string; label: string }
/** A call score band: `min` inclusive (missing = no lower bound), `max` exclusive (missing = no upper bound). JSON-safe. */
export interface CQScoreBand { key: string; label: string; min?: number | null; max?: number | null }

/** The scoring framework. Supplied by the consumer from its private code. */
export interface CQFramework {
  /** The outcomes, in order (n = 1..N). */
  gates: CQGate[];
  /** The outcome broken down into groups and checkpoints (its `p2` and `c2`), and the open-questions count. */
  detail: { outcome: number; title: string; groups: CQGroup[]; checkpoints: CQDetailCheckpoint[] };
  /** Every checkpoint, outcome by outcome, in the order of `ck`. */
  checkpoints: CQCheckpoint[];
  /** Call score bands on the score as a fraction: min inclusive, max exclusive. */
  scoreBands: CQScoreBand[];
  /** The baseline window, inclusive 'YYYY-MM-DD' dates. */
  baseline: { from: string; to: string; label: string };
  /** The label of the client line quote (qf). */
  clientQuoteLabel?: string;
}

/**
 * Link builders, each given the whole call row. Return a URL, or null / undefined for no link; without a
 * builder no link is shown. A returned URL is used as is (e.g. a short-lived signed link, or an app path).
 */
export interface CQLinks {
  /** The case, opened in a new tab. */
  caseUrl?: (call: CQCall) => string | null | undefined;
  /** The recording, opened in a new tab. */
  listenUrl?: (call: CQCall) => string | null | undefined;
  /** The call's own page in the consumer's app (same tab), linked from the call's date and time. */
  scoreUrl?: (call: CQCall) => string | null | undefined;
}

/** Explanatory text (the ⓘ hints). Every key is optional; a missing one shows no hint. */
export interface CQCopy {
  outcomes?: string;
  detail?: string;
  weekly?: string;
  coordinators?: string;
  bookingRate?: string;
  scoreVsBooked?: string;
  bookedByScore?: string;
  criteria?: string;
  /** The booking-rate column and axis label. */
  bookingRateLabel?: string;
}

export interface CQGateSummary extends CQGate { calls: number; avg: number | null }
export interface CQSummary { calls: number; avgScore: number | null; gates: CQGateSummary[]; openQuestions: number | null }
export interface CQBooked { n: number; booked: number; rate: number | null }

export interface CQCoordinatorRow {
  cu: string;
  name: string;
  calls: number;
  avgScore: number | null;
  gates: CQGateSummary[];
  openQuestions: number | null;
  focus: number | null;
  focusAvg: number | null;
  creditN: number;
  creditBooked: number;
  bookedAfterCall: number | null;
  [gate: `g${number}`]: number | null;
}

export interface CQWeekPoint { week: string; calls: number; avgScore: number | null; [gate: `g${number}`]: number | null }
export interface CQDot { name: string; x: number; y: number; z: number }

/** A date range as the selector reports it. */
export interface DateRange { from: string; to: string; preset: string }
