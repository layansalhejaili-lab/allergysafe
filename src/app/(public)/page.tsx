import Link from "next/link";
import { Icon } from "@/components/Icon";
import { getDict } from "@/lib/i18n/server";

/** W1 — Welcome (new in M3). */
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ loggedout?: string }> }) {
  const { t } = await getDict();
  const { loggedout } = await searchParams;
  const w = t.welcome;
  return (
    <div className="hero">
      <div>
        {loggedout && (
          <div className="notice notice-ok" role="status" style={{ marginBottom: 20 }}>
            <Icon name="check" /> <span>{t.auth.loggedOut}</span>
          </div>
        )}
        <h1>{w.title}</h1>
        <p className="lead">{w.body}</p>
        <div className="hero-actions">
          <Link href="/signup" className="btn btn-primary">{w.create}</Link>
          <Link href="/login" className="btn btn-secondary">{w.login}</Link>
        </div>
      </div>
      <section className="hero-card" aria-labelledby="how">
        <h2 id="how">{w.how}</h2>
        <ol className="steps">
          <li>{w.step1}</li>
          <li>{w.step2}</li>
          <li>{w.step3}</li>
        </ol>
        <div className="notice notice-warn small">
          <Icon name="alert" /> <span>{t.app.disclaimer}</span>
        </div>
      </section>
    </div>
  );
}
