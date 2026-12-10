// A SYNTHETIC example framework, for this package's tests, docs and storybook-style previews only. It is not
// any real scorecard: consumers pass their own framework from their own (private) code.
import type { CQFramework } from './types';

export const exampleFramework: CQFramework = {
  gates: [
    { n: 1, name: 'Alpha' },
    { n: 2, name: 'Bravo' },
    { n: 3, name: 'Charlie' },
  ],
  detail: {
    outcome: 2,
    title: 'Bravo in detail',
    groups: [
      { key: 'one', label: 'Group one' },
      { key: 'two', label: 'Group two' },
    ],
    checkpoints: [
      { name: 'b1', group: 'one', label: 'Checkpoint B1' },
      { name: 'b2', group: 'one', label: 'Checkpoint B2' },
      { name: 'b3', group: 'two', label: 'Checkpoint B3' },
    ],
  },
  checkpoints: [
    { outcome: 1, name: 'a1', label: 'Checkpoint A1' },
    { outcome: 1, name: 'a2', label: 'Checkpoint A2' },
    { outcome: 2, name: 'b1', label: 'Checkpoint B1' },
    { outcome: 2, name: 'b2', label: 'Checkpoint B2' },
    { outcome: 2, name: 'b3', label: 'Checkpoint B3' },
    { outcome: 3, name: 'c1', label: 'Checkpoint C1' },
  ],
  scoreBands: [
    { key: 'low', label: 'Under 50%', min: 0, max: 0.5 },
    { key: 'mid', label: '50% to 74%', min: 0.5, max: 0.75 },
    { key: 'high', label: '75% and over', min: 0.75 },
  ],
  baseline: { from: '2030-01-01', to: '2030-01-31', label: 'January baseline' },
  clientQuoteLabel: 'Client',
};
