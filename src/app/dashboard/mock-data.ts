export type AvatarCategory = "Sales" | "Support" | "General";

export type AvatarProfile = {
  id: string;
  name: string;
  title: string;
  category: AvatarCategory;
  languages: string[];
  imageUrl: string;
  anamAvatarId: string;
  description: string;
  tone: string;
};

export type AgentStatus = "Live" | "Draft" | "Paused";

export type AgentProfile = {
  id: string;
  name: string;
  role: string;
  website: string;
  status: AgentStatus;
  avatarId: string;
  conversations: number;
  outcomes: number;
  conversionRate: string;
  lastActive: string;
};

export type ConversationOutcome = "Purchase" | "Lead" | "Resolved" | "Booked" | "Open";

export type Conversation = {
  id: string;
  visitor: string;
  agent: string;
  avatarId: string;
  startedAt: string;
  duration: string;
  intent: string;
  page: string;
  outcome: ConversationOutcome;
  value?: string;
  summary: string;
  messages: Array<{ speaker: "Visitor" | "Agent"; time: string; text: string }>;
  events: Array<{ time: string; label: string; detail: string }>;
};

// Ruhana's own avatar collection. Every face here is ours: made from our own
// images and created as custom avatars on our Anam account. Never add Anam's
// stock avatars to this list.
export const avatars: AvatarProfile[] = [
  {
    id: "sarah",
    name: "Sarah",
    title: "Sales partner",
    category: "Sales",
    languages: ["English"],
    imageUrl: "/avatars/library/sarah.webp",
    anamAvatarId: "ec159d73-586b-4097-9f15-39cd89d105ff",
    description: "Warm and sharp. Our main guide, great at helping people compare and choose.",
    tone: "Professional",
  },
  {
    id: "isabel",
    name: "Isabel",
    title: "Product guide",
    category: "General",
    languages: ["English"],
    imageUrl: "/avatars/library/isabel.webp",
    anamAvatarId: "af4a18c7-9068-4cc2-a2b1-3215a820cc28",
    description: "Friendly and easy to talk to. Walks visitors through products and plans.",
    tone: "Friendly",
  },
  {
    id: "adam",
    name: "Adam",
    title: "Sales consultant",
    category: "Sales",
    languages: ["English"],
    imageUrl: "/avatars/library/adam.webp",
    anamAvatarId: "69089537-0185-4d8c-9ab2-dc1c5bebad07",
    description: "Confident and relaxed. Good for demos, bookings and closing questions.",
    tone: "Confident",
  },
  {
    id: "grace",
    name: "Grace",
    title: "Customer care",
    category: "Support",
    languages: ["English"],
    imageUrl: "/avatars/library/grace.webp",
    anamAvatarId: "ce221913-9791-4407-9088-590a1d179e7c",
    description: "Calm and patient. Made for support questions and anything that needs care.",
    tone: "Reassuring",
  },
  {
    id: "tomas",
    name: "Tomas",
    title: "Senior advisor",
    category: "Sales",
    languages: ["English"],
    imageUrl: "/avatars/library/tomas.webp",
    anamAvatarId: "8b8d7ede-9541-4124-8729-54785721d4e6",
    description: "Experienced and trustworthy. Fits finance, property and high-value sales.",
    tone: "Polished",
  },
  {
    id: "kenji",
    name: "Kenji",
    title: "Product specialist",
    category: "Support",
    languages: ["English"],
    imageUrl: "/avatars/library/kenji.webp",
    anamAvatarId: "a1400cb0-e055-4cd4-8624-e21f2914aee0",
    description: "Upbeat and clear. Great for tech products, onboarding and how-to questions.",
    tone: "Upbeat",
  },
  {
    id: "sarah-animated",
    name: "Sarah (animated)",
    title: "Animated guide",
    category: "General",
    languages: ["English"],
    imageUrl: "/avatars/library/sarah-animated.webp",
    anamAvatarId: "fa870cdf-9a78-4f04-a4b6-172d6915aea0",
    description: "Sarah in a polished 3D animated style. Friendly without looking like a real person.",
    tone: "Friendly",
  },
  {
    id: "sarah-cartoon",
    name: "Sarah (cartoon)",
    title: "Cartoon guide",
    category: "General",
    languages: ["English"],
    imageUrl: "/avatars/library/sarah-cartoon.webp",
    anamAvatarId: "7e81289f-1a3e-4737-953f-895971fadee8",
    description: "Sarah as a hand-drawn cartoon. Light and playful for casual brands.",
    tone: "Playful",
  },
  {
    id: "rumi",
    name: "Rumi",
    title: "Character",
    category: "General",
    languages: ["English"],
    imageUrl: "/avatars/library/rumi.webp",
    anamAvatarId: "28a0f3a1-9f0a-4a06-a4c3-a6bc49c4802a",
    description: "A friendly red panda. Made for kids' brands, games and fun products.",
    tone: "Cheerful",
  },
];

// No mock agents — real agents come from the database
export const agents: AgentProfile[] = [];

// No mock conversations — real conversations come from Supabase
export const conversations: Conversation[] = [];

export function avatarById(id: string) {
  return avatars.find((avatar) => avatar.id === id) ?? avatars[0];
}
