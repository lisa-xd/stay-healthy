'use client';

import { useEffect, useRef, useState } from 'react';
import { ShieldIcon } from './Icons';

export function openAgeGate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sh:open-age-gate'));
  }
}

export default function AgeGate() {
  const dialogRef = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const hasCookie = document.cookie.split('; ').some((c) => c.startsWith('sh_age=1'));
    if (!hasCookie) {
      const timer = setTimeout(() => setOpen(true), 220);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('sh:open-age-gate', handler);
    return () => window.removeEventListener('sh:open-age-gate', handler);
  }, []);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (typeof dlg.showModal === 'function' && !dlg.open) {
        try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
      } else {
        dlg.setAttribute('open', '');
      }
      document.body.classList.add('modal-open');
    } else {
      if (typeof dlg.close === 'function' && dlg.open) {
        dlg.close();
      } else {
        dlg.removeAttribute('open');
      }
      document.body.classList.remove('modal-open');
    }
    return () => document.body.classList.remove('modal-open');
  }, [open]);

  function handleConfirm() {
    document.cookie = `sh_age=1; max-age=${60 * 60 * 24 * 365}; path=/; SameSite=Lax`;
    setOpen(false);
  }

  return (
    <dialog
      ref={dialogRef}
      id="ageGate"
      className="gate"
      aria-labelledby="gateTitle"
      onCancel={(e) => e.preventDefault()}
    >
      <div className="gate-card">
        <div className="gate-badge" aria-hidden="true">
          <ShieldIcon size={30} />
        </div>
        <h2 id="gateTitle">Are you 18 or older?</h2>
        <p className="gate-sub">
          Stay Healthy is for adults only. Confirm your age to browse and stream. We store one small local cookie so we won’t ask again.
        </p>
        <div className="gate-actions">
          <button className="btn btn-primary" type="button" onClick={handleConfirm}>
            Yes, I’m 18+ — Enter
          </button>
          <a className="btn btn-ghost" href="https://www.google.com/" rel="noopener">
            No, take me back
          </a>
        </div>
        <p className="gate-foot">
          <ShieldIcon size={14} />
          <span>No personal data is collected — age check only.</span>
        </p>
      </div>
    </dialog>
  );
}
