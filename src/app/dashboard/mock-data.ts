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

// Real Anam avatars — these are actual faces that work in video calls
export const avatars: AvatarProfile[] = [
  {
    id: "sarah",
    name: "Sarah",
    title: "Sales partner",
    category: "Sales",
    languages: ["English"],
    imageUrl: "/avatars/sarah-portrait.jpg",
    anamAvatarId: "bad18fde-3969-44c5-852c-47cf34687033",
    description: "A woman with wavy dark hair in a cream sweater. Ruhana’s own avatar for sales conversations.",
    tone: "Warm",
  },
  {
    id: "rayan",
    name: "Rayan",
    title: "Support specialist",
    category: "Support",
    languages: ["English"],
    imageUrl: "/avatars/rayan-portrait.jpg",
    anamAvatarId: "5ad02cee-607a-4364-a841-3e5555f89b6c",
    description: "A man with a short beard in a navy sweater. Ruhana’s own avatar for support conversations.",
    tone: "Reassuring",
  },
  {
    id: "grace",
    name: "Grace",
    title: "Enterprise advisor",
    category: "Sales",
    languages: ["English"],
    imageUrl: "/avatars/grace-portrait.jpg",
    anamAvatarId: "886bec4f-1f7a-4a1d-9499-289c3894c77a",
    description: "A woman with short natural hair in a charcoal blazer. Ruhana’s own avatar for larger buyers.",
    tone: "Polished",
  },
  {
    id: "leah",
    name: "Leah",
    title: "Customer care",
    category: "Support",
    languages: ["English"],
    imageUrl: "/avatars/leah-portrait.jpg",
    anamAvatarId: "52fa1294-f6f0-4879-a0a3-3cca3e8dcf27",
    description: "A woman with straight black hair in a sage shirt. Ruhana’s own avatar for patient, clear support.",
    tone: "Gentle",
  },
  {
    id: "daniel",
    name: "Daniel",
    title: "Product guide",
    category: "General",
    languages: ["English"],
    imageUrl: "/avatars/daniel-portrait.jpg",
    anamAvatarId: "6f1e37d4-e8db-4ceb-a67f-4d90f9117dbf",
    description: "A man with silver hair in a light blue shirt. Ruhana’s own avatar for calm product walkthroughs.",
    tone: "Calm",
  },
  {
    id: "sofia",
    name: "Sofia",
    title: "Website host",
    category: "General",
    languages: ["English"],
    imageUrl: "/avatars/sofia-portrait.jpg",
    anamAvatarId: "8ab4ea01-d65c-4a62-b494-878e5d4946dc",
    description: "A woman with dark hair in a terracotta cardigan. Ruhana’s own avatar for a friendly first hello.",
    tone: "Friendly",
  },
];

/**
 * Anam stock avatars that agents created before Ruhana had its own collection
 * still use. They are kept only so those agents keep their photo; they are not
 * offered in the avatar library.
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
