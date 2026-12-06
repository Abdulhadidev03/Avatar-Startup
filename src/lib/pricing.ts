export type SelfServePlanName = "Starter" | "Growth" | "Scale";

// Ruhana sells AI avatars for businesses, priced like other real-time avatar
// platforms: a monthly plan with included live minutes, a per-minute rate
// after that, how many calls can run at once, and how many custom avatars
// you can make. Yearly billing saves 20%.
export type PricingPlan = {
  name: SelfServePlanName | "Enterprise";
  /** Monthly price when billed monthly. 0 for Enterprise (custom). */
  priceMonthly: number;
  /** Per-month price when billed yearly. 0 for Enterprise (custom). */
  priceYearly: number;
  priceLabel: string;
  minutes: number;
  minutesLabel: string;
  /** Price of each minute past the included ones; null when custom. */
  overageRate: number | null;
  overage: string;
  concurrency: string;
  customAvatars: string;
  /** One line for the homepage pricing tiles. */
  summary: string;
  description: string;
  includesLabel: string;
  features: readonly string[];
  support: string;
  recommended?: boolean;
};

export const YEARLY_DISCOUNT = 0.2;

export const selfServePricingPlans: readonly PricingPlan[] = [
  {
    name: "Starter",
    priceMonthly: 39,
    priceYearly: 31,
    priceLabel: "$39",
    minutes: 100,
    minutesLabel: "100 live minutes a month",
    overageRate: 0.32,
    overage: "$0.32 / min after that",
    concurrency: "1 call at a time",
    customAvatars: "1",
    summary: "100 live minutes. 1 call at a time.",
    description: "For trying an AI avatar with real customers.",
    includesLabel: "Includes",
    features: [
      "All 9 Ruhana avatars",
      "1 custom avatar from your photo",
      "Voice and chat in 52 languages",
      "Answers from your documents and website",
      "Conversation transcripts",
      "Email support",
    ],
    support: "Email",
  },
  {
    name: "Growth",
    priceMonthly: 129,
    priceYearly: 103,
    priceLabel: "$129",
    minutes: 400,
    minutesLabel: "400 live minutes a month",
    overageRate: 0.29,
    overage: "$0.29 / min after that",
    concurrency: "5 calls at once",
    customAvatars: "5",
    summary: "400 live minutes. 5 calls at once.",
    description: "For businesses that talk to customers every day.",
    includesLabel: "Everything in Starter, plus",
    features: [
      "5 calls at the same time",
      "5 custom avatars",
      "Books meetings and captures leads",
      "Hands conversations to your team",
      "Conversation analytics",
      "Priority support",
    ],
    support: "Priority",
    recommended: true,
  },
  {
    name: "Scale",
    priceMonthly: 349,
    priceYearly: 279,
    priceLabel: "$349",
    minutes: 1200,
    minutesLabel: "1,200 live minutes a month",
    overageRate: 0.27,
    overage: "$0.27 / min after that",
    concurrency: "10 calls at once",
    customAvatars: "20",
    summary: "1,200 live minutes. 10 calls at once.",
    description: "For busy teams with lots of conversations at once.",
    includesLabel: "Everything in Growth, plus",
    features: [
      "10 calls at the same time",
      "20 custom avatars",
      "Webhooks and integrations",
      "Team access",
      "Launch review with our team",
    ],
    support: "Priority + launch review",
  },
];

export const enterprisePricingPlan: PricingPlan = {
  name: "Enterprise",
  priceMonthly: 0,
  priceYearly: 0,
  priceLabel: "Custom",
  minutes: 0,
  minutesLabel: "Volume minutes",
  overageRate: null,
  overage: "Volume rates for high usage",
  concurrency: "100 to unlimited",
  customAvatars: "Unlimited",
  summary: "Kiosks, branches and big teams.",
  description: "For branches, kiosks and brands that want a face of their own.",
  includesLabel: "Everything in Scale, plus",
  features: [
    "100 to unlimited calls at once",
    "Avatars designed by our team for your brand",
    "Kiosk and in-store setup",
    "Private cloud and data controls",
    "SSO and uptime SLA",
    "A dedicated team",
  ],
  support: "Dedicated team",
};

export const pricingPlans: readonly PricingPlan[] = [
  ...selfServePricingPlans,
  enterprisePricingPlan,
];

/** Monthly cost of a self-serve plan for a given number of live minutes. */
export function monthlyCost(plan: PricingPlan, minutes: number, yearly: boolean): number {
  const base = yearly ? plan.priceYearly : plan.priceMonthly;
  const extra = Math.max(0, minutes - plan.minutes) * (plan.overageRate ?? 0);
  return Math.round((base + extra) * 100) / 100;
}
