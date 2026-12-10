export interface SpiralProject {
  title: string;
  slug: string;
  year: number;
  shortDescription: string;
  behanceUrl: string | null;
  playbackId: string;
  thumbTime: number;
  styleframeTimes: number[];
  accent: string;
  imageUrl?: string;
}

export const SPIRAL_PROJECTS: SpiralProject[] = [
  {
    title: "Paths of life",
    slug: "paths-of-life",
    year: 2024,
    shortDescription:
      "Paths of Life is a short film about the different paths we take through life; it features a main character and graphic forms that metaphorically and conceptually illustrate the journey of this main character.",
    behanceUrl: "https://www.behance.net/gallery/201777435/Paths-Of-Life",
    playbackId: "79CoZbPvtdGp00mUU3pkRZujFUDwR02LHciDlc9Gl7G7k",
    thumbTime: 6,
    styleframeTimes: [3, 11, 18],
    accent: "#e2b275",
  },
  {
    title: "The disease spread on Tiktok",
    slug: "the-disease-spread-on-tiktok",
    year: 2024,
    shortDescription:
      "Youtube content creator Leo Duff commissioned me for his video “The disease spread on TikTok”, in which he tackles the problem of ADD (attention deficit disorder). The goal was to create an animation that would simplify and popularize how the ADD brain works.",
    behanceUrl:
      "https://www.behance.net/gallery/221358177/The-disease-spread-on-Tiktok",
    playbackId: "tl4p3L4FYyKx6S4j2Vo1ONIsUu1q5QR3YoTvb76f0202o",
    thumbTime: 5,
    styleframeTimes: [2, 9, 15],
    accent: "#6c8cff",
  },
  {
    title: "Ah, Psychedelics",
    slug: "ah-psychedelics",
    year: 2025,
    shortDescription:
      "What if psychedelics weren't just drugs, but medical treatments? This motion design explores the therapeutic potential of psychedelics, using scientific research to deconstruct preconceived ideas.",
    behanceUrl:
      "https://www.behance.net/gallery/223730619/Ah-PsychedelicsExplainer",
    playbackId: "4T5ePLKwMgGBHjNGk018tJ198RPD5qEaIIc6HQ02MjF5c",
    thumbTime: 4,
    styleframeTimes: [8, 16, 24],
    accent: "#24d3ee",
  },
  {
    title: "Thought",
    slug: "thought",
    year: 2025,
    shortDescription: "Exploring the emergence of new, spontaneous ideas.",
    behanceUrl: "https://www.behance.net/gallery/217440473/Thought",
    playbackId: "xID01eUh12oDNh5MRbAh6fRHQtlq6upbqwinWRzWnE38",
    thumbTime: 4,
    styleframeTimes: [2, 7, 12],
    accent: "#e58854",
  },
  {
    title: "Jupiter",
    slug: "jupiter",
    year: 2026,
    shortDescription:
      "Release motion created a few months ago for Jupiter, to mark the launch of their stablecoin.",
    behanceUrl: null,
    playbackId: "00j0002c6600iaejjGj002bhmaJqSlW02PstH7do6QJRPJImM",
    thumbTime: 5,
    styleframeTimes: [2, 8, 14],
    accent: "#c4ff4d",
  },
  {
    title: "Chromatik",
    slug: "chromatik",
    year: 2025,
    shortDescription:
      "A visual and sound experiment. Shapes, blend tones, and retro tones collide to create a playful study in motion & texture.",
    behanceUrl: "https://www.behance.net/gallery/238825325/CHROMATIK",
    playbackId: "02Bf00ukchvF00C017njOiuDYNLW6HjDDgCFq6FL8eal1k8",
    thumbTime: 4,
    styleframeTimes: [2, 6, 11],
    accent: "#ff725c",
  },
  {
    title: "Digital Travel",
    slug: "digital-travel",
    year: 2024,
    shortDescription:
      "A personal project in which a user logs on to his computer and clicks on a simple play button, leading to the appearance of shapes, colors and anything else that might happen inside a computer while it's loading.",
    behanceUrl: "https://www.behance.net/gallery/191741223/DIgital-Travel",
    playbackId: "ju6elgST7uaWqO9MLc4ODA9V8dkOLmYFdrbSPtXTFaM",
    thumbTime: 5,
    styleframeTimes: [3, 9, 15],
    accent: "#a855f7",
  },
  {
    title: "Mercedes AMG",
    slug: "mercedes-amg",
    year: 2025,
    shortDescription:
      "AMG-GT is a 3D motion study project made at school, using Cinema4D and AfterEffects.",
    behanceUrl: null,
    playbackId: "J6q7eMxUJgjTxJbliCliQSeZtUQYN00iAONNIkyFEZYE",
    thumbTime: 4,
    styleframeTimes: [2, 8],
    accent: "#d4d4d8",
  },
  {
    title: "The purity revealed",
    slug: "the-purity-revealed",
    year: 2025,
    shortDescription:
      "A personal project in which I imagined a collaboration between the Swarovski brand and Evian. The collaboration would involve distributing limited edition products from both brands at events such as Roland Garros, Fashion Week, Dubai Week and the Met Gala.",
    behanceUrl: "https://www.behance.net/gallery/221365289/The-purity-revealed",
    playbackId: "qAQWnnz023A00z77cnBAm18r6vyFgkcde9EKurPYVIZAM",
    thumbTime: 5,
    styleframeTimes: [2, 9, 15],
    accent: "#7dd3fc",
  },
];

export function getMuxHlsUrl(playbackId: string): string {
  return `https://stream.mux.com/${playbackId}.m3u8`;
}

export function getMuxPoster(
  playbackId: string,
  time = 4,
  width = 1280,
  height = 720
): string {
  return `https://image.mux.com/${playbackId}/thumbnail.webp?width=${width}&height=${height}&fit_mode=smartcrop&time=${time}`;
}

export function getMuxThumb(
  playbackId: string,
  time = 4,
  width = 640
): string {
  return `https://image.mux.com/${playbackId}/thumbnail.webp?width=${width}&fit_mode=preserve&time=${time}`;
}

export function getSpiralProjectBySlug(slug: string): SpiralProject | null {
  return SPIRAL_PROJECTS.find((p) => p.slug === slug) ?? null;
}

export function getNextSpiralProject(slug: string): SpiralProject {
  const idx = SPIRAL_PROJECTS.findIndex((p) => p.slug === slug);
  if (idx === -1) return SPIRAL_PROJECTS[0];
  return SPIRAL_PROJECTS[(idx + 1) % SPIRAL_PROJECTS.length];
}
