"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { YEARLY_DISCOUNT, enterprisePricingPlan, monthlyCost, pricingPlans, selfServePricingPlans, type PricingPlan } from "@/lib/pricing";

const SALES_MAIL = "mailto:sales@ruhanaai.com?subject=Ruhana%20Enterprise";
const USAGE_STEPS = [100, 250, 500, 1000, 2000, 4000];

function Check() {
  return <svg aria-hidden="true" fill="none" height="16" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" viewBox="0 0 24 24" width="16"><path d="m5 12 4.5 4.5L19 7" /></svg>;
}

function money(value: number) {
  return value % 1 === 0 ? `$${value.toLocaleString("en-US")}` : `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

type Row = { label: string; values: (string | boolean)[] };

export default function PricingClient({ appHref }: { appHref: string }) {
  const [yearly, setYearly] = useState(false);
  const [usageIndex, setUsageIndex] = useState(2);
  const minutes = USAGE_STEPS[usageIndex];

  const estimate = useMemo(() => {
    const costs = selfServePricingPlans.map((plan) => ({ plan, cost: monthlyCost(plan, minutes, yearly) }));
    const best = costs.reduce((a, b) => (b.cost < a.cost ? b : a));
    return { costs, best };
  }, [minutes, yearly]);

  const rows: Row[] = [
    { label: "Live minutes included", values: pricingPlans.map((p) => (p.name === "Enterprise" ? "Volume" : p.minutes.toLocaleString("en-US"))) },
    { label: "Each extra minute", values: pricingPlans.map((p) => (p.overageRate === null ? "Volume rates" : money(p.overageRate))) },
    { label: "Calls at once", values: pricingPlans.map((p) => (p.name === "Enterprise" ? "100 to unlimited" : p.concurrency.split(" ")[0])) },
    { label: "Custom avatars", values: pricingPlans.map((p) => p.customAvatars) },
    { label: "All 9 Ruhana avatars", values: [true, true, true, true] },
    { label: "Voice and chat in 52 languages", values: [true, true, true, true] },
    { label: "Answers from your documents and website", values: [true, true, true, true] },
    { label: "Conversation transcripts", values: [true, true, true, true] },
    { label: "Meeting booking and lead capture", values: [false, true, true, true] },
    { label: "Hand over to your team", values: [false, true, true, true] },
    { label: "Conversation analytics", values: [false, true, true, true] },
    { label: "Webhooks and integrations", values: [false, false, true, true] },
    { label: "Team access", values: [false, false, true, true] },
    { label: "Avatars designed by our team", values: [false, false, false, true] },
    { label: "Kiosk and in-store setup", values: [false, false, false, true] },
    { label: "Private cloud, SSO and uptime SLA", values: [false, false, false, true] },
    { label: "Support", values: pricingPlans.map((p) => p.support) },
  ];

  const ctaFor = (plan: PricingPlan) => (plan.name === "Enterprise" ? { href: SALES_MAIL, label: "Talk to sales" } : { href: appHref, label: "Get started" });

  return (
    <>
      <section className="rp-top">
        <div className="rh-wrap">
          <h1 className="rh-enter" style={{ "--i": 1 } as React.CSSProperties}>
            AI avatar pricing.<span>Plans from {money(yearly ? selfServePricingPlans[0].priceYearly : selfServePricingPlans[0].priceMonthly)} a month.</span>
          </h1>
          <p className="rh-enter" style={{ "--i": 2 } as React.CSSProperties}>Every plan includes all of our avatars, 52 languages and transcripts. You only pay for live minutes.</p>
          <div className="rp-toggle rh-enter" role="group" aria-label="Billing period" style={{ "--i": 3 } as React.CSSProperties}>
            <button aria-pressed={!yearly} className={!yearly ? "is-on" : ""} onClick={() => setYearly(false)} type="button">Monthly</button>
            <button aria-pressed={yearly} className={yearly ? "is-on" : ""} onClick={() => setYearly(true)} type="button">Yearly <em>Save {Math.round(YEARLY_DISCOUNT * 100)}%</em></button>
          </div>
        </div>
      </section>

      <section aria-label="Plans" className="rp-plans">
        <div className="rh-wrap rp-grid">
          {pricingPlans.map((plan, index) => {
            const enterprise = plan.name === "Enterprise";
            const price = enterprise ? null : yearly ? plan.priceYearly : plan.priceMonthly;
            const cta = ctaFor(plan);
            return (
              <article className={`rp-card${plan.recommended ? " is-pop" : ""}`} key={plan.name} style={{ "--i": index + 3 } as React.CSSProperties}>
                <header>
                  <h2>{plan.name}{plan.recommended && <em>Most popular</em>}</h2>
                  <p>{plan.description}</p>
                </header>
                <div className="rp-price">
                  {price === null ? <strong>Custom</strong> : <><strong>{money(price)}</strong><span>/ month</span></>}
                </div>
                <p className="rp-billed">
                  {enterprise ? "Volume pricing for high usage" : yearly ? `${money(price! * 12)} billed yearly` : "Billed monthly"}
                </p>
                <div className="rp-usage">
                  <b>{plan.minutesLabel}</b>
                  <span>{plan.overage}</span>
                  <span>{enterprise ? "100 to unlimited calls at once" : plan.concurrency}</span>
                </div>
                <a className={`rh-btn ${plan.recommended ? "rh-btn-talk" : enterprise ? "rh-btn-dark" : "rh-btn-line"} rp-cta`} href={cta.href}>{cta.label}</a>
                <div className="rp-features">
                  <span>{plan.includesLabel}</span>
                  <ul>
                    {plan.features.map((feature) => <li key={feature}><Check />{feature}</li>)}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
        <p className="rh-wrap rp-try">Not ready to choose? <Link href="/?call=sarah">Talk to Sarah first</Link>. It&apos;s free, and she can answer any pricing question.</p>
      </section>

      <section className="rp-estimate rh-soft" aria-labelledby="estimate-title">
        <div className="rh-wrap rp-estimate-in">
          <div data-reveal>
            <h2 id="estimate-title">Estimate your monthly cost.<span>Find the plan that fits.</span></h2>
            <label className="rp-slider">
              <span>Live minutes a month</span>
              <strong>{minutes.toLocaleString("en-US")} min</strong>
              <input aria-label="Live minutes a month" max={USAGE_STEPS.length - 1} min={0} onChange={(event) => setUsageIndex(Number(event.target.value))} step={1} type="range" value={usageIndex} />
              <small className="rp-ticks">{USAGE_STEPS.map((step) => <i key={step}>{step >= 1000 ? `${step / 1000}k` : step}</i>)}</small>
            </label>
            <p className="rp-hint">That&apos;s about {Math.round(minutes / 4).toLocaleString("en-US")} four-minute conversations.</p>
          </div>
          <div className="rp-estimates" data-reveal>
            {estimate.costs.map(({ plan, cost }) => (
              <div className={`rp-est${plan.name === estimate.best.plan.name ? " is-best" : ""}`} key={plan.name}>
                <span>{plan.name}{plan.name === estimate.best.plan.name && <em>Lowest cost</em>}</span>
                <strong>{money(cost)}<small> / month</small></strong>
              </div>
            ))}
            <p className="rp-est-note">
              {minutes >= 4000
                ? <>At this volume, <a href={SALES_MAIL}>Enterprise volume rates</a> will likely cost less.</>
                : <>{estimate.best.plan.name} is the lowest cost at this usage: {money(estimate.best.cost)} a month{yearly ? ", billed yearly" : ""}.</>}
            </p>
          </div>
        </div>
      </section>

      <section className="rp-compare" aria-labelledby="compare-title">
        <div className="rh-wrap">
          <header className="rh-head" data-reveal>
            <h2 id="compare-title">Compare every plan.</h2>
            <p>All prices in US dollars{yearly ? ", shown per month and billed yearly" : ""}.</p>
          </header>
          <div className="rp-table" data-reveal>
            <table>
              <thead>
                <tr>
                  <th scope="col"><span className="rh-sr">Feature</span></th>
                  {pricingPlans.map((plan) => (
                    <th key={plan.name} scope="col">
                      <strong>{plan.name}</strong>
                      <span>{plan.name === "Enterprise" ? "Custom" : `${money(yearly ? plan.priceYearly : plan.priceMonthly)} / month`}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {row.values.map((value, index) => (
                      <td key={`${row.label}-${pricingPlans[index].name}`}>
                        {value === true ? <span className="rp-yes"><Check /><span className="rh-sr">Included</span></span> : value === false ? <span className="rp-no" aria-label="Not included">–</span> : value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rp-enterprise" data-reveal>
            <div>
              <h3>Need a face that&apos;s only yours?</h3>
              <p>{enterprisePricingPlan.description} Our team designs the avatar, sets up your kiosks and screens, and keeps your data private.</p>
            </div>
            <a className="rh-btn rh-btn-dark" href={SALES_MAIL}>Talk to sales</a>
          </div>
        </div>
      </section>
    </>
  );
}
