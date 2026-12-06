import { DEFAULT_AUTH_REDIRECT, getSafeAuthRedirect } from "@/lib/auth-redirect";
import { RuhanaLogo } from "@/components/ruhana-logo";
import { getAuthenticatedRuhanaUser } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "./sign-in-form";
import "./sign-in.css";

type SignInPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function signInMessage(error: string | undefined, authReason: string) {
  if (error === "configuration" || authReason === "configuration") {
    return "Sign-in is not configured for this deployment yet. Add the public Supabase URL and key, then try again.";
  }

  if (error === "unavailable" || authReason === "unavailable") {
    return "We could not reach the sign-in service. Please try again in a moment.";
  }

  if (error === "callback") {
    return "That sign-in link could not be confirmed. Request a fresh code and try again.";
  }

  return null;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const query = await searchParams;
  const auth = await getAuthenticatedRuhanaUser();

  // Visiting the sign-in screen while already authenticated should always
  // return to the product's primary dashboard destination.
  if (auth.user) {
    redirect(DEFAULT_AUTH_REDIRECT);
  }

  const nextPath = getSafeAuthRedirect(firstValue(query.next));
  const initialMessage = signInMessage(firstValue(query.error), auth.reason);
  const configured = auth.reason !== "configuration";

  return (
    <main className="ruh-auth-page">
      <a className="ruh-auth-skip-link" href="#sign-in-form">Skip to sign in</a>

      <section className="ruh-auth-story" aria-labelledby="ruh-auth-story-title">
        <Link className="ruh-auth-logo-link" href="/" aria-label="Ruhana AI home">
          <RuhanaLogo href={null} />
        </Link>

        <div className="ruh-auth-faces" aria-hidden="true">
          {[
            ["sarah", 168, "50%", "38%"],
            ["adam", 112, "24%", "22%"],
            ["grace", 118, "78%", "24%"],
            ["tomas", 92, "18%", "62%"],
            ["sarah-cartoon", 96, "80%", "64%"],
            ["rumi", 78, "52%", "78%"],
          ].map(([slug, size, left, top], index) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" key={slug} src={`/avatars/library/${slug}.webp`} style={{ "--s": `${size}px`, "--x": left, "--y": top, "--i": index } as React.CSSProperties} />
          ))}
        </div>

        <div className="ruh-auth-story-copy">
          <h1 id="ruh-auth-story-title">Create expressive avatars for your business.</h1>
          <p>Sign in to build, test and launch avatars your customers can see and talk to.</p>
        </div>

        <Link className="ruh-auth-story-note" href="/?call=sarah">
          <span aria-hidden="true">●</span>
          <p>Not sure yet? Talk to Sarah first. It&apos;s free.</p>
        </Link>
      </section>

      <section className="ruh-auth-panel" aria-labelledby="sign-in-title">
        <div className="ruh-auth-panel-inner">
          <Link className="ruh-auth-mobile-logo" href="/" aria-label="Ruhana AI home"><RuhanaLogo href={null} /></Link>
          <div className="ruh-auth-heading">
            <p className="ruh-auth-eyebrow">Welcome back</p>
            <h2 id="sign-in-title">Sign in</h2>
            <p>Use Google or a one-time code sent to your email.</p>
          </div>

          <SignInForm
            configured={configured}
            initialMessage={initialMessage}
            nextPath={nextPath}
          />
          <p className="ruh-auth-legal">
            By continuing, you agree to the <Link href="/terms">Terms of Service</Link>
            {" "}and acknowledge the <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </div>
      </section>
    </main>
  );
}
