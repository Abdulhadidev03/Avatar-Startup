import type { Metadata } from "next";
import Link from "next/link";
import { RuhanaLogo } from "@/components/ruhana-logo";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { pricingPlans } from "@/lib/pricing";
import "./pricing.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Ruhana pricing. Plans by live minutes and calls at once, with our own avatar library, voice and chat, and transcripts included.",
};

function CheckIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 16 16">
      <path d="m3.3 8.2 2.8 2.7 6.5-6.2" />
    </svg>
  );
}
function ArrowIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
      <path d="M3 10h13M11.5 5.5 16 10l-4.5 4.5" />
    </svg>
  );
}
export default async function PricingPage() {
  let authenticated = false;

  try {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase.auth.getUser();
    authenticated = Boolean(data.user);
  } catch {
    // Pricing stays public while authentication is being configured.
  }

  const appHref = authenticated ? "/dashboard/agents" : "/sign-in";
  const appLabel = authenticated ? "Go to app" : "Build your agent";

  return (
    <div className="pricing-root">
      <a className="pricing-skip" href="#pricing-main">Skip to pricing</a>

      <header className="pricing-nav">
        <RuhanaLogo href="/" />
        <nav aria-label="Main navigation">
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#use-cases">Use cases</Link>
          <Link href="/#impact">Impact</Link>
          <Link aria-current="page" href="/pricing">Pricing</Link>
        </nav>
        <div className="pricing-nav-actions">
          {!authenticated ? <Link className="pricing-sign-in" href="/sign-in">Sign in</Link> : null}
          <Link className="pricing-button pricing-button-dark pricing-button-small" href={appHref}>
            {appLabel}<ArrowIcon />
          </Link>
        </div>
      </header>

      <main id="pricing-main">
        <section className="pricing-hero">
          <div className="pricing-hero-copy">
            <span className="pricing-eyebrow"><i /> Pricing</span>
            <h1>Pay for the time your avatar spends <em>talking to people.</em></h1>
            <p>
              Every plan comes with our avatar library, voice and chat, transcripts and the
              website widget. You pay for live minutes. When nobody&apos;s talking, you&apos;re not paying.
            </p>
            <p>
              Want to try it first? <Link href="/">Talk to Sarah on our homepage.</Link> It&apos;s free.
            </p>
          </div>
          <aside className="pricing-hero-note" aria-label="How Ruhana bills">
            <span>How billing works</span>
            <strong>A monthly plan plus live minutes.</strong>
            <p>Minutes only count while a call is live. Need more people talking at the same time? Move up a plan.</p>
            <div><b>USD</b><b>Monthly</b><b>Cancel anytime</b></div>
          </aside>
        </section>

        <section className="pricing-plans" aria-labelledby="plans-heading">
          <div className="pricing-section-heading">
            <span>01 · Plans</span>
            <h2 id="plans-heading">Pick a plan by minutes and calls at once.</h2>
            <p>If you run out of minutes, your avatar keeps talking at your plan&apos;s per-minute rate.</p>
          </div>

          <div className="pricing-grid">
            {pricingPlans.map((plan) => {
              const enterprise = plan.name === "Enterprise";
              return (
                <article
                  className={`pricing-card tone-${plan.tone}${plan.recommended ? " is-recommended" : ""}`}
                  key={plan.name}
                >
                  <div className="pricing-card-accent" />
                  <div className="pricing-card-head">
                    <h3>{plan.name}</h3>
                    {plan.recommended ? <span>Most useful</span> : null}
                  </div>
                  <p className="pricing-card-description">{plan.description}</p>
                  <div className="pricing-price">
                    <strong>{plan.priceLabel}</strong>
                    <span>/ month</span>
                  </div>
                  <div className="pricing-capacity">
                    <span>{plan.minutesLabel}</span>
                    <small>{plan.overage} after that</small>
                  </div>
                  <dl className="pricing-plan-facts">
                    <div><dt>At once</dt><dd>{plan.concurrency}</dd></div>
                    <div><dt>Custom avatars</dt><dd>{plan.customAvatars}</dd></div>
                    <div><dt>Languages</dt><dd>{plan.languages}</dd></div>
                  </dl>
                  <div className="pricing-analytics">
                    <span>Best for</span>
                    <strong>{plan.bestFor}</strong>
                  </div>
                  <ul>
                    {plan.features.map((feature) => (
                      <li key={feature}><CheckIcon /><span>{feature}</span></li>
                    ))}
                  </ul>
                  <Link className={`pricing-button ${plan.recommended ? "pricing-button-paper" : "pricing-button-outline"}`} href={enterprise ? "mailto:sales@ruhanaai.com?subject=Ruhana%20Enterprise" : appHref}>
                    {enterprise ? "Talk to us" : authenticated ? "Choose plan" : "Start with this plan"}<ArrowIcon />
                  </Link>
                </article>
              );
            })}
          </div>
          <p className="pricing-fine-print">Prices exclude taxes. Minutes are measured by actual live call time.</p>
        </section>

        <section className="pricing-included" aria-labelledby="included-heading">
          <div className="pricing-section-heading pricing-section-heading-light">
            <span>02 · Included</span>
            <h2 id="included-heading">Every plan comes with this.</h2>
          </div>
          <div className="pricing-included-grid">
            {[
              ["Real faces", "Our own realistic avatars, or one made from your photo."],
              ["Voice and chat", "People can talk or type, and the avatar answers in their language."],
              ["Knows the page", "It sees what the visitor is looking at and helps with exactly that."],
              ["Transcripts", "Read every conversation and see what it led to."],
            ].map(([title, body], index) => (
              <article key={title}><span>0{index + 1}</span><h3>{title}</h3><p>{body}</p></article>
            ))}
          </div>
        </section>

        <section className="pricing-compare" aria-labelledby="compare-heading">
          <div className="pricing-section-heading">
            <span>03 · Compare</span>
            <h2 id="compare-heading">Every plan side by side.</h2>
          </div>
          <div className="pricing-table-wrap">
            <table>
              <thead>
                <tr><th scope="col">What you get</th>{pricingPlans.map((plan) => <th scope="col" key={plan.name}>{plan.name}</th>)}</tr>
              </thead>
              <tbody>
                <tr><th scope="row">Live minutes included</th>{pricingPlans.map((plan) => <td key={plan.name}>{plan.minutesLabel.replace(" live minutes", "")}</td>)}</tr>
                <tr><th scope="row">Each extra minute</th>{pricingPlans.map((plan) => <td key={plan.name}>{plan.overage.replace(" / minute", "")}</td>)}</tr>
                <tr><th scope="row">Calls at once</th>{pricingPlans.map((plan) => <td key={plan.name}>{plan.concurrency}</td>)}</tr>
                <tr><th scope="row">Custom avatars</th>{pricingPlans.map((plan) => <td key={plan.name}>{plan.customAvatars}</td>)}</tr>
                <tr><th scope="row">Ruhana avatar library</th>{pricingPlans.map((plan) => <td className="has-check" key={plan.name}><CheckIcon /><span className="pricing-visually-hidden">Included</span></td>)}</tr>
                <tr><th scope="row">Voice and chat in 52 languages</th>{pricingPlans.map((plan) => <td className="has-check" key={plan.name}><CheckIcon /><span className="pricing-visually-hidden">Included</span></td>)}</tr>
                <tr><th scope="row">Transcripts and history</th>{pricingPlans.map((plan) => <td className="has-check" key={plan.name}><CheckIcon /><span className="pricing-visually-hidden">Included</span></td>)}</tr>
                <tr><th scope="row">Support</th>{pricingPlans.map((plan) => <td key={plan.name}>{plan.support}</td>)}</tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="pricing-enterprise">
          <div>
            <span className="pricing-eyebrow pricing-eyebrow-light"><i /> Enterprise</span>
            <h2>Avatars for branches, kiosks and <em>big teams.</em></h2>
          </div>
          <div className="pricing-enterprise-copy">
            <p>For banks, retail chains and anyone who needs lots of calls at once, avatars made just for their brand, or a private setup.</p>
            <ul>
              <li><CheckIcon /> As many calls at once as you need</li>
              <li><CheckIcon /> Your own branded avatars</li>
              <li><CheckIcon /> Private cloud and data controls</li>
            </ul>
            <a className="pricing-button pricing-button-paper" href="mailto:sales@ruhanaai.com?subject=Ruhana%20Enterprise">Talk to us<ArrowIcon /></a>
          </div>
        </section>

        <section className="pricing-faq" aria-labelledby="faq-heading">
          <div className="pricing-section-heading">
            <span>04 · Questions</span>
            <h2 id="faq-heading">Questions people ask us.</h2>
          </div>
          <div className="pricing-faq-list">
            <details>
              <summary>What counts as a minute?<span>+</span></summary>
              <p>Only time on a live call with your avatar. If the widget is closed, it costs nothing.</p>
            </details>
            <details>
              <summary>What does &quot;calls at once&quot; mean?<span>+</span></summary>
              <p>It&apos;s how many people can be on a live call with your avatars at the same moment.</p>
            </details>
            <details>
              <summary>Can I use my own face or my own avatar?<span>+</span></summary>
              <p>Yes. Upload a photo you have the rights to and we&apos;ll turn it into a talking avatar. Or pick one of ours.</p>
            </details>
            <details>
              <summary>Who made the Ruhana avatars?<span>+</span></summary>
              <p>We did. Every avatar in the Ruhana library is made by our team.</p>
            </details>
            <details>
              <summary>What happens when I run out of minutes?<span>+</span></summary>
              <p>Your avatar keeps talking, and extra minutes are charged at your plan&apos;s rate.</p>
            </details>
            <details>
              <summary>Can we start with a pilot?<span>+</span></summary>
              <p>Yes. Tell us what you want to test and we&apos;ll set it up with you.</p>
            </details>
          </div>
        </section>

        <section className="pricing-final">
          <span>Start today</span>
          <h2>Start with one avatar.</h2>
          <p>Pick a face, tell it what it should know, and put it on your site today.</p>
          <Link className="pricing-button pricing-button-dark" href={appHref}>{appLabel}<ArrowIcon /></Link>
        </section>
      </main>

      <footer className="pricing-footer">
        <div className="pricing-footer-top"><RuhanaLogo href="/" /><p>Real-time video avatars for sales and support.</p></div>
        <nav aria-label="Footer navigation">
          <Link href="/">Home</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms of Service</Link>
          <a href="mailto:support@ruhanaai.com">Contact</a>
        </nav>
        <p>© {new Date().getFullYear()} Ruhana AI · Built for useful conversations.</p>
      </footer>
    </div>
  );
}
