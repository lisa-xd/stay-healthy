import Link from 'next/link';

export const metadata = { title: 'Not found — Stay Healthy' };

export default function NotFound() {
  return (
    <main className="notfound">
      <img src="/assets/img/logo.svg?v=20261210" alt="Stay Healthy" width="220" height="54" />
      <h1>Page not found</h1>
      <p>The link you followed doesn’t exist — but the library is right where you left it.</p>
      <Link className="btn btn-primary" href="/">Back to Stay Healthy</Link>
    </main>
  );
}
