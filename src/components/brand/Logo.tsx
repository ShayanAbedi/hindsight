import { APP } from "@/lib/config";
import { MARK, markWidth } from "./mark";

/**
 * The mark alone, in one colour. Sized by `height` in px, or by the caller's
 * class when `height` is left out. Safe to draw in a share image: fills only.
 */
export function BrandMark({ height, color = "currentColor", plain = false, className }: { height?: number; color?: string; plain?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox={`0 ${MARK.top} ${MARK.width} ${MARK.height}`} width={height && markWidth(height)} height={height} className={className}>
      <path d={MARK.mount} fill={color} />
      <path d={MARK.frame} fill={color} fillRule="evenodd" />
      <path d={plain ? MARK.roadPlain : MARK.road} fill={color} fillRule="evenodd" />
    </svg>
  );
}

/**
 * The mark and the wordmark together: the mirror standing on the baseline of
 * the name, which is set in the serif's italic. The caller sets the size with
 * a text-size class; everything else scales from it.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-[0.26em] leading-none ${className}`}>
      <BrandMark className="h-[0.75em] w-auto shrink-0" />
      <i className="font-display tracking-[-0.03em]">{APP.name}</i>
    </span>
  );
}
