/**
 * The app's mark: a rear-view mirror with the road behind in it. The owner's
 * drawing, with the frame centred on the mount (it sat 1.5 units to the right
 * and ran past the edge) and the mount stopped inside the frame.
 *
 * Filled shapes only, with holes cut by the even-odd rule, so the mark takes
 * one colour, sits on any ground, and the page, the share images and the icons
 * all draw the same thing.
 */
export const MARK = {
  /** The box the shapes sit in: x from 0 to `width`, y from `top` to `top + height`. */
  width: 48,
  top: 5,
  height: 33,
  /** The stalk the mirror hangs from. */
  mount: "M21 5.5h6a1.5 1.5 0 0 1 1.5 1.5v7h-9V7A1.5 1.5 0 0 1 21 5.5Z",
  /** The mirror's frame: the outline with the glass cut out. */
  frame:
    "M13.1 12.5h21.8c6.1 0 10.1 4.2 11.2 10.1l1.1 5.8c1.1 5.8-2.1 9.1-8.1 9.1H9c-6 0-9.2-3.3-8.1-9.1L2 22.6c1.1-5.9 5-10.1 11.1-10.1Z" +
    "M14.4 14.7h19.2c5.2 0 8.3 3.1 9.2 8.2l.9 5c.8 4.2-1.3 6.5-5.9 6.5H10.2c-4.6 0-6.7-2.3-5.9-6.5l.9-5c.9-5.1 4-8.2 9.2-8.2Z",
  /** The road running away behind, with three lane marks cut out. */
  road: "M21.4 17.3h5.2L42 34.4H6L21.4 17.3ZM23.1 18.7h1.8l.5 2.7h-2.8l.5-2.7Zm-1.2 5.8h4.2l.8 3.8h-5.8l.8-3.8Zm-1.7 7.1h7.6l.67 2.8h-8.94l.67-2.8Z",
  /** The road with no lane marks, for sizes where they would blur: the favicon. */
  roadPlain: "M21.4 17.3h5.2L42 34.4H6L21.4 17.3Z",
} as const;

/** The mark's width at a given height. */
export function markWidth(height: number): number {
  return (height * MARK.width) / MARK.height;
}
