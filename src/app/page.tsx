import { DefaultLanding } from "@/components/landing/DefaultLanding";
import { LOOK_PAGES } from "@/components/looks/pages";
import { getLook } from "@/lib/look/server";

/** The landing page, drawn by whichever look this browser is trying. */
export default async function Home() {
  const Landing = LOOK_PAGES[await getLook()].Landing ?? DefaultLanding;
  return <Landing />;
}
