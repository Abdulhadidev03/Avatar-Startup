import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteNav } from "@/components/site-chrome";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import PricingClient from "./pricing-client";
import PricingReveal from "./pricing-reveal";
import "../site.css";
import "./pricing.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Ruhana AI pricing. Expressive AI avatars for businesses, priced by live minutes and calls at once. Plans from $39 a month, or save 20% yearly.",
};

const FAQS = [
  ["What counts as a minute?", "Only time on a live call with one of your avatars. If nobody's talking, it costs nothing."],
  ["What does \"calls at once\" mean?", "How many people can be on a live call with your avatars at the same moment. Starter has 1, Growth has 5, Scale has 10, and Enterprise goes from 100 to unlimited."],
  ["Can we make an avatar of our own person or brand?", "Yes. Upload a photo you have permission to use and you'll have a talking avatar in about a minute. On Enterprise, our team designs one for you."],
  ["Where can our avatar appear?", "On your website and app, on screens in your stores, or on kiosks in your branches. It's the same avatar with the same knowledge everywhere."],
  ["What happens if we use all our minutes?", "Your avatars keep talking, and extra minutes are charged at your plan's per-minute rate."],
  ["Can we change plans or cancel?", "Yes, whenever you like. Yearly plans save 20% compared with paying monthly."],
  ["Who made the Ruhana avatars?", "We did. Every avatar in the Ruhana library is made by our team."],
] as const;

export default async function PricingPage() {
  let authenticated = false;
  try {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase.auth.getUser();
    authenticated = Boolean(data.user);
  } catch {
    // Pricing stays public while authentication is being configured.
  }
  const appHref = authenticated ? "/dashboard/billing" : "/sign-in";

  return (
    <div className="rh-root">
      <a className="rh-skip" href="#rh-main">Skip to pricing</a>
      <SiteNav animate authenticated={authenticated} current="pricing" />
      <main id="rh-main">
        <PricingClient appHref={appHref} />

        <section className="rp-faq rh-soft" aria-labelledby="faq-title">
          <div className="rh-wrap rp-faq-in">
            <h2 data-reveal id="faq-title">Questions people ask us.</h2>
            <div className="rp-faq-list" data-reveal>
              {FAQS.map(([question, answer]) => (
                <details key={question}>
                  <summary>{question}<span aria-hidden="true">+</span></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="rp-final">
          <div className="rh-wrap" data-reveal>
            <h2>Not sure yet? Talk to Sarah.<span>She&apos;s live right now and knows our pricing.</span></h2>
            <div className="rp-final-cta">
              <Link className="rh-btn rh-btn-talk" href="/?call=sarah">Talk to Sarah</Link>
              <Link className="rh-btn rh-btn-soft" href={authenticated ? "/dashboard/agents" : "/sign-in"}>Create your avatar</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <PricingReveal />
    </div>
  );
}
