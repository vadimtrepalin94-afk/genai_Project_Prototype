import { Link } from "wouter";

export default function NotFound() {
  return (
    <main className="shell">
      <section className="card" data-testid="page-not-found">
        <h1>Page not found</h1>
        <p>There is nothing at this address. Saved jobs are only visible to the account that saved them.</p>
        <div className="row"><Link href="/" className="btn" data-testid="link-back-home">Go to start</Link></div>
      </section>
    </main>
  );
}
