import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/brand/Logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The home-screen icon: the mark on the look's cream ground. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#F5F4F0" }}>
        <BrandMark height={90} color="#161616" />
      </div>
    ),
    size,
  );
}
