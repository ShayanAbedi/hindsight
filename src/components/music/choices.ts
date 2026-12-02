/**
 * The recap's background music: three instrumental loops and "off". The
 * tracks are static files under `public/audio/`, generated once (see
 * `public/audio/README.md`); nothing is fetched from a music service at run
 * time.
 */

export type MusicTrack = "lofi" | "house" | "classical";
export type MusicChoice = MusicTrack | "off";

export const MUSIC_CHOICES: readonly { id: MusicChoice; label: string }[] = [
  { id: "lofi", label: "Lo-fi" },
  { id: "house", label: "House" },
  { id: "classical", label: "Classical" },
  { id: "off", label: "Off" },
];

/** What plays for someone who has never chosen. They see the choice before any sound starts. */
export const DEFAULT_MUSIC: MusicChoice = "house";

/** localStorage key for the last choice. It holds one of the ids above and nothing else. */
export const MUSIC_STORAGE_KEY = "pr_music";

export const musicLabel = (choice: MusicChoice) => MUSIC_CHOICES.find((c) => c.id === choice)?.label ?? "Off";

export const trackUrl = (track: MusicTrack) => `/audio/${track}.mp3`;

/** Anything that is not a known id (a cleared or tampered value) reads as the default. */
export function parseMusicChoice(raw: unknown): MusicChoice {
  return MUSIC_CHOICES.some((c) => c.id === raw) ? (raw as MusicChoice) : DEFAULT_MUSIC;
}

/** The toggle's order: Lo-fi, House, Classical, Off, and round again. */
export function nextMusicChoice(choice: MusicChoice): MusicChoice {
  const i = MUSIC_CHOICES.findIndex((c) => c.id === choice);
  return MUSIC_CHOICES[(i + 1) % MUSIC_CHOICES.length].id;
}
