import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter, SiteNav } from "./site-chrome";

export type LegalSectionLink = {
  href: string;
  label: string;
};

type LegalDocumentProps = {
  current: "privacy" | "terms";
  eyebrow: string;
  title: string;
  summary: ReactNode;
  updated: string;
  sections: LegalSectionLink[];
  children: ReactNode;
};

export function LegalDocument({
  current,
  eyebrow,
  title,
  summary,
  updated,
  sections,
  children,
}: LegalDocumentProps) {
  return (
    <div className="rh-root legal-page">
      <a className="legal-skip-link" href="#legal-document">
        Skip to document
      </a>

      <SiteNav authenticated={false} />

      <nav aria-label="Legal documents" className="legal-switch">
        <Link aria-current={current === "privacy" ? "page" : undefined} href="/privacy">Privacy Policy</Link>
        <Link aria-current={current === "terms" ? "page" : undefined} href="/terms">Terms of Service</Link>
      </nav>

      <main className="legal-main" id="legal-document">
        <section className="legal-intro">
          <p className="legal-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <div className="legal-summary">{summary}</div>
          <p className="legal-updated">
            <span>Effective</span>
            <time dateTime="2026-09-07">{updated}</time>
          </p>
        </section>

        <div className="legal-layout">
          <aside className="legal-index">
            <p>In this document</p>
            <nav aria-label={`${title} sections`}>
              {sections.map((section, index) => (
                <a href={section.href} key={section.href}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {section.label}
                </a>
              ))}
            </nav>
          </aside>

          <article className="legal-content">{children}</article>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
