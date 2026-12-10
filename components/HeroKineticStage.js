'use client';

import { useEffect, useRef, useState } from 'react';

const PALETTES = ['mood-rose', 'mood-peach', 'mood-violet'];

export default function HeroKineticStage() {
  const stageRef = useRef(null);
  const rafRef = useRef(0);
  const pulseTimerRef = useRef(null);
  const [moodIdx, setMoodIdx] = useState(0);
  const [pulsing, setPulsing] = useState(false);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, []);

  function handlePointerMove(e) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const ry = (nx * 16).toFixed(2);
    const rx = (-ny * 13).toFixed(2);
    const px = (nx * 18).toFixed(2);
    const py = (ny * 14).toFixed(2);
    const gx = (50 + nx * 42).toFixed(1);
    const gy = (50 + ny * 42).toFixed(1);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--rx', `${rx}deg`);
      el.style.setProperty('--ry', `${ry}deg`);
      el.style.setProperty('--px', `${px}px`);
      el.style.setProperty('--py', `${py}px`);
      el.style.setProperty('--gx', `${gx}%`);
      el.style.setProperty('--gy', `${gy}%`);
    });
  }

  function handlePointerLeave() {
    const el = stageRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--px', '0px');
    el.style.setProperty('--py', '0px');
    el.style.setProperty('--gx', '50%');
    el.style.setProperty('--gy', '50%');
  }

  function handleActivate() {
    setMoodIdx((prev) => (prev + 1) % PALETTES.length);
    setPulsing(true);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => setPulsing(false), 780);
  }

  return (
    <button
      ref={stageRef}
      type="button"
      className={`hero-stage ${PALETTES[moodIdx]} ${pulsing ? 'is-pulsing' : ''}`}
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      onClick={handleActivate}
      aria-label="Interactive cinema prism light sculpture — click to shift lighting mood"
    >
      <div className="stage-aurora" aria-hidden="true" />

      <div className="stage-rig" aria-hidden="true">
        <div className="stage-grid-halo" />

        <div className="stage-plane stage-plane-back">
          <span className="stage-sheen" />
        </div>

        <div className="stage-ring stage-ring-outer">
          <span className="stage-orbit-arc stage-orbit-arc-a" />
        </div>

        <div className="stage-ring stage-ring-mid">
          <span className="stage-orbit-arc stage-orbit-arc-b" />
        </div>

        <div className="stage-ring stage-ring-inner" />

        <div className="stage-ripple" />

        <div className="stage-plane stage-plane-front">
          <span className="stage-sheen stage-sheen-front" />
        </div>

        <div className="stage-core">
          <span className="stage-core-ring" />
          <div className="stage-core-medallion">
            <img
              src="/assets/img/favicon.svg?v=20261210"
              alt=""
              width="54"
              height="54"
            />
          </div>
          <div className="stage-spectrum">
            <span className="spec-bar spec-bar-1" />
            <span className="spec-bar spec-bar-2" />
            <span className="spec-bar spec-bar-3" />
            <span className="spec-bar spec-bar-4" />
            <span className="spec-bar spec-bar-5" />
            <span className="spec-bar spec-bar-6" />
            <span className="spec-bar spec-bar-7" />
          </div>
        </div>
      </div>
    </button>
  );
}
