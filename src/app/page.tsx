import LandingPage from "./landing-page";
import "./site.css";
import "./landing.css";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Home({ searchParams }: HomeProps) {
  const query = await searchParams;
  const initialCall = typeof query.call === "string" ? query.call : null;
  let authenticated = false;

  try {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase.auth.getUser();
    authenticated = Boolean(data.user);
  } catch {
    // The public page remains available while auth is being configured.
  }

  return <LandingPage authenticated={authenticated} initialCall={initialCall} />;
}
