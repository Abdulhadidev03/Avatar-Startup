import Link from "next/link";
import { RuhanaLogo } from "@/components/ruhana-logo";

// Shared header and footer for the public site, so every page has the same chrome.

export function SiteNav({ authenticated, current, animate = false }: { authenticated: boolean; current?: "home" | "pricing"; animate?: boolean }) {
  const appHref = authenticated ? "/dashboard/agents" : "/sign-in";
  const appLabel = authenticated ? "Go to your avatars" : "Create your avatar";
  return (
    <header className={`rh-nav${animate ? " rh-enter" : ""}`}>
      <div className="rh-wrap rh-nav-in">
        <RuhanaLogo href="/" />
        <nav aria-label="Main navigation" className="rh-links">
          <Link href="/#avatars">Avatars</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#use-cases">Use cases</Link>
          <Link aria-current={current === "pricing" ? "page" : undefined} href="/pricing">Pricing</Link>
        </nav>
        <div className="rh-nav-actions">
          {!authenticated && <Link className="rh-signin" href="/sign-in">Sign in</Link>}
          <Link className="rh-btn rh-btn-dark rh-btn-sm" href={appHref}>{appLabel}</Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="rh-footer">
      <div className="rh-wrap rh-foot">
        <div className="rh-foot-brand"><RuhanaLogo href="/" /><p>Expressive AI avatars for businesses.</p></div>
        <nav aria-label="Footer navigation">
          <Link href="/#avatars">Avatars</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href="mailto:support@ruhanaai.com">Contact</a>
        </nav>
        <p>&copy; {new Date().getFullYear()} Ruhana AI</p>
      </div>
    </footer>
  );
}
