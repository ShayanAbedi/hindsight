import type { ComponentType } from "react";
import type { SlideId } from "@/lib/contracts";
import type { Piece } from "@/lib/piece";
import type { SlideProps } from "@/components/slides/types";

/** One slide of a look: what the player needs to show it. */
export interface LookSlideDef {
  /** Short name for screen readers. */
  label: string;
  /** ms on screen. */
  duration: number;
  Component: ComponentType<SlideProps>;
}

/** What the player hands a look's chrome: the progress bars, pause control and anything else drawn over every slide. */
export interface PlayerChromeProps {
  slides: SlideId[];
  /** Index of the slide on screen. */
  index: number;
  /** 0 to 1 for the slide at `i`: done slides are 1, the current one is partway, later ones 0. */
  progress: (i: number) => number;
  /** True when the person paused (not when a hold or a hidden tab did). */
  paused: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  /** The person's piece, and how many of its tiles are in place on this slide. */
  piece: Piece;
  tilesRevealed: number;
}

/** A look's part of the player. Any slide left out falls back to the Trading Floor slide. */
export interface LookPlayer {
  slides: Partial<Record<SlideId, LookSlideDef>>;
  Chrome?: ComponentType<PlayerChromeProps>;
}

/** A look's whole pages. Anything left out falls back to the default page, restyled by the look's tokens. */
export interface LookPages {
  Landing?: ComponentType;
}
