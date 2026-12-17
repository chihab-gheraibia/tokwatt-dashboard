import React, {useEffect, useState} from 'react';

const STEPS = [
  ['Global filters', 'Every route shares the same filters. Use Search, Family, Task and Source to narrow the evidence, then Undo or Reset.'],
  ['Chart controls', 'Open a panel gear drawer to change metric, aggregation, scale, bins, sorting and chart type.'],
  ['Cross-filtering', 'Click a bar or point to use it as a global filter. Remove the selection from the chip row.'],
  ['Exports and sharing', 'Each chart exports CSV and JSON; SVG charts also export SVG/PNG. Share copies the exact URL state.'],
  ['Layer honesty', 'EMPIRICAL charts use published rows. REFERENCE panels use curated tables. SCENARIO outputs are conditional.'],
];

export default function Guide() {
  const [step, setStep] = useState<number | null>(() => {
    try {
      return localStorage.getItem('tokwatt-guide-complete') === '1' ? null : 0;
    } catch {
      return 0;
    }
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStep(null);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
  const finish = () => {
    setStep(null);
    try {
      localStorage.setItem('tokwatt-guide-complete', '1');
    } catch {}
  };
  if (step === null) return null;
  const [title, body] = STEPS[step];
  return (
    <div className="guide-backdrop" data-testid="guide">
      <div className="guide-card" role="dialog" aria-label="Dashboard tour">
        <span className="eyebrow">QUICK TOUR {step + 1} / {STEPS.length}</span>
        <h3>{title}</h3>
        <p>{body}</p>
        <div className="guide-actions">
          <button className="btn secondary small" onClick={finish}>Skip</button>
          <button className="btn primary small" onClick={() => step === STEPS.length - 1 ? finish() : setStep(step + 1)}>{step === STEPS.length - 1 ? 'Done' : 'Next'}</button>
        </div>
      </div>
    </div>
  );
}
