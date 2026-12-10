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
  { slug: "sarah", name: "Sarah", role: "Sales partner", style: "Realistic", ...media("sarah"), anamAvatarId: "b52f072b-84c6-4d8f-aca5-1a26b9e39589", voiceId: VOICES.gemma },
  { slug: "adam", name: "Adam", role: "Sales consultant", style: "Realistic", ...media("adam"), anamAvatarId: "2998b941-20e0-4f7a-af8a-00246341945a", voiceId: VOICES.cooper },
  { slug: "grace", name: "Grace", role: "Customer care", style: "Realistic", ...media("grace"), anamAvatarId: "7793d53c-d013-46ab-b55b-d4e4aac42cd9", voiceId: VOICES.michelle },
  { slug: "tomas", name: "Tomas", role: "Senior advisor", style: "Realistic", ...media("tomas"), anamAvatarId: "303a3670-398b-4ceb-92a6-56b2f35c7282", voiceId: VOICES.carl },
  { slug: "isabel", name: "Isabel", role: "Product guide", style: "Realistic", ...media("isabel"), anamAvatarId: "de7cfce9-19c1-4ed8-b536-7752b0c8d63d", voiceId: VOICES.rachel },
  { slug: "kenji", name: "Kenji", role: "Product specialist", style: "Realistic", ...media("kenji"), anamAvatarId: "bb0524fd-8cfa-419e-a85f-d69c3f702c58", voiceId: VOICES.cole },
  { slug: "sarah-animated", name: "Sarah", role: "Animated", style: "Animated", ...media("sarah-animated"), anamAvatarId: "0b23c932-2138-47ed-a879-b643d573ccc2", voiceId: VOICES.gemma },
  { slug: "sarah-cartoon", name: "Sarah", role: "Cartoon", style: "Cartoon", ...media("sarah-cartoon"), anamAvatarId: "65d7d970-c226-4491-a455-f54a36d6d5fc", voiceId: VOICES.gemma },
  { slug: "rumi", name: "Rumi", role: "Character", style: "Character", ...media("rumi"), anamAvatarId: "99821f58-6cd9-4943-9b67-88ef1522660b", voiceId: VOICES.corey },
];

export function libraryAvatar(slug: string | null | undefined): LibraryAvatar | undefined {
  return slug ? avatarLibrary.find((avatar) => avatar.slug === slug) : undefined;
}

/** Names a homepage demo call may use, so a request can't put any other name in the prompt. */
export const libraryAvatarNames: ReadonlySet<string> = new Set(avatarLibrary.map((avatar) => avatar.name));
