export interface FeatureClaim {
  id: string;
  title: string;
  where: string;
  action: string;
  expected: string;
  status: 'Built' | 'Not built';
}

export const FEATURE_CLAIMS: FeatureClaim[] = [
  {
    id: 'F1',
    title: 'Ingest and extract',
    where: '/app',
    action: 'Choose "Sample brief", click Analyze RFP',
    expected: 'REQ rows with priority, source sentence, and Readiness score.',
    status: 'Built',
  },
  {
    id: 'F2',
    title: 'Expired evidence warning',
    where: '/app',
    action: 'Open RFP-101, view REQ-03',
    expected: 'Red EXPIRED badge on EV-04; requirement cannot be approved.',
    status: 'Built',
  },
  {
    id: 'F3',
    title: 'Cited AI draft',
    where: '/app',
    action: 'On RFP-101 REQ-02 click Generate Draft',
    expected: 'Draft citing [EV-02], confidence, missing information, word count.',
    status: 'Built',
  },
  {
    id: 'F4',
    title: 'Human approval',
    where: '/app',
    action: 'Edit the REQ-02 draft, click Approve',
    expected: 'Status Approved, Readiness rises, entry appears at /audit.',
    status: 'Built',
  },
  {
    id: 'F5',
    title: 'Submission gate and tracker',
    where: '/app',
    action: 'Click Submit Proposal on RFP-101',
    expected: 'Blocked with the exact missing REQ codes; stage timeline shown.',
    status: 'Built',
  },
  {
    id: 'F6',
    title: 'Collaboration',
    where: '/app',
    action: 'Assign an owner to a requirement and post a comment',
    expected: 'Owner chip and timestamped comment remain after refresh.',
    status: 'Built',
  },
  {
    id: 'F7',
    title: 'Addendum check',
    where: '/app',
    action: 'On RFP-101 click "Apply sample addendum"',
    expected: 'Changed requirement flagged "Changed", its approval reset, score updated.',
    status: 'Built',
  },
  {
    id: 'F8',
    title: 'Knowledge base and memory',
    where: '/data',
    action: 'Search "water", set Tone to "concise"',
    expected: 'EV results with expiry status; next draft shows "Tone used: concise".',
    status: 'Built',
  },
  {
    id: 'F9',
    title: 'Admin controls',
    where: '/demo-admin',
    action: 'Renew EV-04 with a future date',
    expected: 'RFP-101 REQ-03 is no longer EXPIRED; change logged.',
    status: 'Built',
  },
  {
    id: 'F10',
    title: 'Self-audit',
    where: '/audit',
    action: 'Click Run Audit',
    expected: 'T1-T8 with expected, actual, PASS/FAIL and JSON export.',
    status: 'Built',
  },
];
