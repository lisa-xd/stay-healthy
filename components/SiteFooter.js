'use client';

import Link from 'next/link';
import { openAgeGate } from './AgeGate';

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Link href="/" aria-label="Stay Healthy Home">
            <img src="/assets/img/logo.svg?v=20261210" alt="Stay Healthy" width="180" height="44" loading="lazy" />
          </Link>
          <p>
            Fast, privacy-first adult streaming with dedicated cinema pages. Built for adults — <b>18+ only</b>.
          </p>
        </div>

        <div className="footer-col">
          <h4>Browse</h4>
          <Link href="/#browse">New releases</Link>
          <Link href="/?feed=trending#browse">Trending now</Link>
          <Link href="/?feed=4k#browse">4K Ultra HD</Link>
          <Link href="/?feed=longest#browse">Full length</Link>
        </div>

        <div className="footer-col">
          <h4>Explore</h4>
          <Link href="/?source=eporner#browse">Eporner</Link>
          <Link href="/?source=pornhub#browse">Pornhub</Link>
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => openAgeGate()}
          >
            Age verification
          </button>
        </div>

        <div className="footer-col footer-note">
          <h4>Privacy &amp; Safety</h4>
          <p>
            No account required and no personal viewing history stored on our servers.
          </p>
          <p className="muted-small">Must be 18 or older to enter.</p>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {year} Stay Healthy. All rights reserved.</span>
        <span className="badge-18">18+ ADULTS ONLY</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}
