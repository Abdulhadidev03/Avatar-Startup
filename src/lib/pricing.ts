export type SelfServePlanName = "Launch" | "Growth" | "Scale";

// Ruhana sells live avatar time, like other real-time avatar platforms:
// a monthly plan with included minutes, a per-minute rate after that, and a
// limit on how many calls can run at the same time. No per-website pricing.
export type PricingPlan = {
  name: SelfServePlanName | "Enterprise";
  priceMonthly: number;
  priceLabel: string;
  minutes: number;
  minutesLabel: string;
  overage: string;
  concurrency: string;
  customAvatars: string;
  languages: string;
  bestFor: string;
  description: string;
  features: readonly string[];
  support: string;
  tone: "sky" | "mineral" | "clay" | "lavender";
  recommended?: boolean;
};

export const selfServePricingPlans: readonly PricingPlan[] = [
  {
    name: "Launch",
    priceMonthly: 39,
    priceLabel: "$39",
    minutes: 100,
    minutesLabel: "100 live minutes",
    overage: "$0.32 / minute",
    concurrency: "1 call",
    customAvatars: "1",
    languages: "52",
    bestFor: "A first pilot with real customers",
    description: "For trying a talking avatar with real customers before you commit.",
    features: ["Every Ruhana avatar", "Voice and chat", "Transcripts"],
    support: "Email support",
    tone: "sky",
  },
  {
    name: "Growth",
    priceMonthly: 129,
    priceLabel: "$129",
    minutes: 400,
    minutesLabel: "400 live minutes",
    overage: "$0.29 / minute",
    concurrency: "3 calls",
    customAvatars: "5",
    languages: "52",
    bestFor: "Sales or support, every day",
    description: "For teams putting a face on sales or support every day.",
    features: ["Every Ruhana avatar", "Your own avatar from a photo", "Transcripts and outcomes"],
    support: "Priority support",
    tone: "mineral",
    recommended: true,
  },
  {
    name: "Scale",
    priceMonthly: 349,
    priceLabel: "$349",
    minutes: 1200,
    minutesLabel: "1,200 live minutes",
    overage: "$0.27 / minute",
    concurrency: "6 calls",
    customAvatars: "20",
    languages: "52",
    bestFor: "Busy products and peak hours",
    description: "For busy products where lots of people talk to your avatars at once.",
    features: ["Everything in Growth", "Webhooks and team access", "Launch review with our team"],
    support: "Priority support + launch review",
    tone: "clay",
  },
];
export const enterprisePricingPlan: PricingPlan = {
  name: "Enterprise",
  priceMonthly: 999,
  priceLabel: "From $999",
  minutes: 3500,
  minutesLabel: "3,500+ live minutes",
  overage: "From $0.26 / minute",
  concurrency: "Custom",
  customAvatars: "Unlimited",
  languages: "52",
  bestFor: "Banks, retail chains and kiosks",
  description: "For branches, kiosks and big teams that need many calls at once.",
  features: ["Kiosks and in-store screens", "Private cloud and data controls", "A team that builds it with you"],
  support: "Dedicated team",
  tone: "lavender",
};

export const pricingPlans: readonly PricingPlan[] = [
  ...selfServePricingPlans,
  enterprisePricingPlan,
];
