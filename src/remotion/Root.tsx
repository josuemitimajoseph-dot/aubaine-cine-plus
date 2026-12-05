import { Composition } from "remotion";
import { Intro } from "./Intro";
import { Publicite, TOTAL } from "./Publicite";
import { PubliciteVertical, TOTAL_V } from "./PubliciteVertical";
import { PubliciteFinale, TOTAL_FINALE } from "./PubliciteFinale";
import { PubliciteFinaleVertical, TOTAL_FINALE_V } from "./PubliciteFinaleVertical";
import { PubliciteFinale4K, TOTAL_FINALE as TOTAL_FINALE_4K } from "./PubliciteFinale4K";
import { PubliciteFinaleVertical4K, TOTAL_FINALE_V as TOTAL_FINALE_V_4K } from "./PubliciteFinaleVertical4K";

export const RemotionRoot = () => (
  <>
    <Composition
      id="Intro"
      component={Intro}
      durationInFrames={90}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="Publicite"
      component={Publicite}
      durationInFrames={TOTAL}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="PubliciteVertical"
      component={PubliciteVertical}
      durationInFrames={TOTAL_V}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="PubliciteFinale"
      component={PubliciteFinale}
      durationInFrames={TOTAL_FINALE}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="PubliciteFinaleVertical"
      component={PubliciteFinaleVertical}
      durationInFrames={TOTAL_FINALE_V}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="PubliciteFinale4K"
      component={PubliciteFinale4K}
      durationInFrames={TOTAL_FINALE_4K}
      fps={30}
      width={3840}
      height={2160}
    />
    <Composition
      id="PubliciteFinaleVertical4K"
      component={PubliciteFinaleVertical4K}
      durationInFrames={TOTAL_FINALE_V_4K}
      fps={30}
      width={2160}
      height={3840}
    />
  </>
);
