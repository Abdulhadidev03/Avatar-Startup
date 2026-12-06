// Ruhana's own avatars, as shown and called on the public site.
// Every face here is a custom avatar on our Anam account, made from our own
// images. Never add Anam stock avatars to this list.

export type AvatarStyle = "Realistic" | "Animated" | "Cartoon" | "Character";

export type LibraryAvatar = {
  slug: string;
  name: string;
  role: string;
  style: AvatarStyle;
  /** Still portrait, 768px square. */
  image: string;
  /** Silent square talking loop for bubbles, cut from a portrait render so the whole head shows. */
  bubble: string;
  /** First frame of the bubble loop, so the still and the video line up. */
  bubblePoster: string;
  /** Silent 3:4 talking loop for cards, cut from the same portrait render. */
  card: string;
  /** First frame of the card loop. */
  cardPoster: string;
  anamAvatarId: string;
  voiceId: string;
};

// Bump when the clips are re-rendered, so browsers and the CDN fetch the new files.
const MEDIA_VERSION = "portrait-1";

const media = (slug: string) => ({
  image: `/avatars/library/${slug}.webp`,
  bubble: `/avatars/library/${slug}-bubble.mp4?v=${MEDIA_VERSION}`,
  bubblePoster: `/avatars/library/${slug}-bubble.jpg?v=${MEDIA_VERSION}`,
  card: `/avatars/library/${slug}-card.mp4?v=${MEDIA_VERSION}`,
  cardPoster: `/avatars/library/${slug}-card.jpg?v=${MEDIA_VERSION}`,
});

const VOICES = {
  gemma: "c48ee44f-5050-11f1-9076-5e955d484d11", // British female, confident
  rachel: "90a1acd3-4fc0-11f1-84b0-52bacf74fa75", // American female, polished
  michelle: "90919e2e-4fc0-11f1-84b0-52bacf74fa75", // American female, reassuring
  cooper: "90c1fb05-4fc0-11f1-84b0-52bacf74fa75", // American male, friendly
  carl: "8cc80e1f-4fc0-11f1-84b0-52bacf74fa75", // Mature male, calm
  cole: "8ebf24c3-4fc0-11f1-84b0-52bacf74fa75", // American male, clear
  corey: "91a47e5a-4fc0-11f1-84b0-52bacf74fa75", // Young male, cheerful
} as const;

export const avatarLibrary: readonly LibraryAvatar[] = [
  { slug: "sarah", name: "Sarah", role: "Sales partner", style: "Realistic", ...media("sarah"), anamAvatarId: "ec159d73-586b-4097-9f15-39cd89d105ff", voiceId: VOICES.gemma },
  { slug: "adam", name: "Adam", role: "Sales consultant", style: "Realistic", ...media("adam"), anamAvatarId: "69089537-0185-4d8c-9ab2-dc1c5bebad07", voiceId: VOICES.cooper },
  { slug: "grace", name: "Grace", role: "Customer care", style: "Realistic", ...media("grace"), anamAvatarId: "ce221913-9791-4407-9088-590a1d179e7c", voiceId: VOICES.michelle },
  { slug: "tomas", name: "Tomas", role: "Senior advisor", style: "Realistic", ...media("tomas"), anamAvatarId: "8b8d7ede-9541-4124-8729-54785721d4e6", voiceId: VOICES.carl },
  { slug: "isabel", name: "Isabel", role: "Product guide", style: "Realistic", ...media("isabel"), anamAvatarId: "af4a18c7-9068-4cc2-a2b1-3215a820cc28", voiceId: VOICES.rachel },
  { slug: "kenji", name: "Kenji", role: "Product specialist", style: "Realistic", ...media("kenji"), anamAvatarId: "a1400cb0-e055-4cd4-8624-e21f2914aee0", voiceId: VOICES.cole },
  { slug: "sarah-animated", name: "Sarah", role: "Animated", style: "Animated", ...media("sarah-animated"), anamAvatarId: "fa870cdf-9a78-4f04-a4b6-172d6915aea0", voiceId: VOICES.gemma },
  { slug: "sarah-cartoon", name: "Sarah", role: "Cartoon", style: "Cartoon", ...media("sarah-cartoon"), anamAvatarId: "7e81289f-1a3e-4737-953f-895971fadee8", voiceId: VOICES.gemma },
  { slug: "rumi", name: "Rumi", role: "Character", style: "Character", ...media("rumi"), anamAvatarId: "28a0f3a1-9f0a-4a06-a4c3-a6bc49c4802a", voiceId: VOICES.corey },
];

export function libraryAvatar(slug: string | null | undefined): LibraryAvatar | undefined {
  return slug ? avatarLibrary.find((avatar) => avatar.slug === slug) : undefined;
}

/** Names a homepage demo call may use, so a request can't put any other name in the prompt. */
export const libraryAvatarNames: ReadonlySet<string> = new Set(avatarLibrary.map((avatar) => avatar.name));
