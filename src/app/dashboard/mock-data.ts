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

/**
 * Avatars that existing agents may still point at: Anam stock faces from before
 * Ruhana had its own collection, and faces made on an earlier Anam account.
 * They are kept only so those agents keep their photo; they are not offered in
 * the avatar library.
 */
const existingAgentAvatars: AvatarProfile[] = [
  {
    id: "mia",
    name: "Mia",
    title: "Studio assistant",
    category: "General",
    languages: ["English"],
    imageUrl: "https://newgxnc1uqs0jnqm.public.blob.vercel-storage.com/avatars/stock/mia_studio.webp",
    anamAvatarId: "edf6fdcb-acab-44b8-b974-ded72665ee26",
    description: "A woman with long dark hair in a casual professional setting.",
    tone: "Warm",
  },
  {
    id: "liv",
    name: "Liv",
    title: "Home advisor",
    category: "Sales",
    languages: ["English"],
    imageUrl: "https://newgxnc1uqs0jnqm.public.blob.vercel-storage.com/avatars/stock/liv_home.webp",
    anamAvatarId: "071b0286-4cce-4808-bee2-e642f1062de3",
    description: "A woman with curly brown hair and a beige blazer, professional and neutral.",
    tone: "Confident",
  },
  {
    id: "gabriel",
    name: "Gabriel",
    title: "Senior consultant",
    category: "Sales",
    languages: ["English"],
    imageUrl: "https://newgxnc1uqs0jnqm.public.blob.vercel-storage.com/avatars/stock/gabriel_table.webp",
    anamAvatarId: "6cc28442-cccd-42a8-b6e4-24b7210a09c5",
    description: "A mature man with salt-and-pepper hair and a calm, trustworthy presence.",
    tone: "Polished",
  },
  {
    id: "anne",
    name: "Anne",
    title: "Customer care",
    category: "Support",
    languages: ["English"],
    imageUrl: "https://newgxnc1uqs0jnqm.public.blob.vercel-storage.com/avatars/stock/anne_home.webp",
    anamAvatarId: "27e12daa-50fc-4384-93c2-ebca73f1f78d",
    description: "A woman with short dark hair in a modern setting with warm lighting.",
    tone: "Reassuring",
  },
  {
    id: "bella",
    name: "Bella",
    title: "Product guide",
    category: "General",
    languages: ["English"],
    imageUrl: "https://newgxnc1uqs0jnqm.public.blob.vercel-storage.com/avatars/stock/bella_sofa.webp",
    anamAvatarId: "dc9aa3e1-32f2-499e-9921-ecabac1076fc",
    description: "A woman in business casual on a couch, approachable and direct.",
    tone: "Friendly",
  },
  {
    id: "rayan",
    name: "Rayan",
    title: "Support specialist",
    category: "Support",
    languages: ["English"],
    imageUrl: "/avatars/rayan-portrait.jpg",
    anamAvatarId: "5ad02cee-607a-4364-a841-3e5555f89b6c",
    description: "Made on an earlier Anam account; kept so agents that use it keep their photo.",
    tone: "Friendly",
  },
  {
    id: "leah",
    name: "Leah",
    title: "Customer care",
    category: "Support",
    languages: ["English"],
    imageUrl: "/avatars/leah-portrait.jpg",
    anamAvatarId: "52fa1294-f6f0-4879-a0a3-3cca3e8dcf27",
    description: "Made on an earlier Anam account; kept so agents that use it keep their photo.",
    tone: "Friendly",
  },
  {
    id: "daniel",
    name: "Daniel",
    title: "Product guide",
    category: "General",
    languages: ["English"],
    imageUrl: "/avatars/daniel-portrait.jpg",
    anamAvatarId: "6f1e37d4-e8db-4ceb-a67f-4d90f9117dbf",
    description: "Made on an earlier Anam account; kept so agents that use it keep their photo.",
    tone: "Friendly",
  },
  {
    id: "sofia",
    name: "Sofia",
    title: "Website host",
    category: "General",
    languages: ["English"],
    imageUrl: "/avatars/sofia-portrait.jpg",
    anamAvatarId: "8ab4ea01-d65c-4a62-b494-878e5d4946dc",
    description: "Made on an earlier Anam account; kept so agents that use it keep their photo.",
    tone: "Friendly",
  },
];

// No mock agents — real agents come from the database
export const agents: AgentProfile[] = [];

// No mock conversations — real conversations come from Supabase
export const conversations: Conversation[] = [];

export function avatarById(id: string) {
  return (
    avatars.find((avatar) => avatar.id === id) ??
    existingAgentAvatars.find((avatar) => avatar.id === id) ??
    avatars[0]
  );
}
