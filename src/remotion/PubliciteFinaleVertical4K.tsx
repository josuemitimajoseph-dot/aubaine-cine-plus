import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const C = {
  deep: "#0c2a15",
  green: "#2e7d32",
  leaf: "#7cb342",
  gold: "#c9a227",
  cream: "#fbfaf2",
  white: "#ffffff",
};

const HEAD = "Georgia, 'Times New Roman', serif";
const BODY = "'Segoe UI', Tahoma, Arial, sans-serif";
const FADE = 12;

const D = [190, 220, 190, 190, 190, 190, 180];
export const TOTAL_FINALE_V = 1290;
const STARTS = [0, 180, 390, 570, 750, 930, 1110];

const useFade = (dur: number) => {
  const frame = useCurrentFrame();
  const i = interpolate(frame, [0, FADE], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const o = interpolate(frame, [dur - FADE, dur], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return Math.min(i, o);
};

const Rise = ({
  children,
  delay,
  style,
}: {
  children: ReactNode;
  delay: number;
  style?: CSSProperties;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({
    frame: frame - delay,
    fps,
    config: { damping: 200, mass: 0.7 },
  });
  return (
    <div
      style={{
        opacity: s,
        transform: `translateY(${interpolate(s, [0, 1], [40, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const BrandBar = () => (
  <div
    style={{
      position: "absolute",
      top: 60,
      left: 50,
      fontFamily: BODY,
      fontSize: 20,
      letterSpacing: 3,
      fontWeight: 700,
      color: C.gold,
      textTransform: "uppercase",
      textShadow: "0 2px 14px rgba(0,0,0,.8)",
    }}
  >
    Aubaine du Kivu <span style={{ opacity: 0.6 }}>•</span> Zira
  </div>
);

const Clip = ({
  src,
  startFrom = 0,
  muted = true,
}: {
  src: string;
  startFrom?: number;
  muted?: boolean;
}) => (
  <OffthreadVideo
    src={staticFile(src)}
    muted={muted}
    startFrom={startFrom}
    style={{ width: "100%", height: "100%", objectFit: "cover" }}
  />
);

const Shade = ({ side = "left" }: { side?: "left" | "bottom" }) => (
  <AbsoluteFill
    style={{
      background:
        side === "left"
          ? "linear-gradient(90deg, rgba(7,32,16,.94) 0%, rgba(7,32,16,.72) 42%, rgba(7,32,16,.05) 82%)"
          : "linear-gradient(0deg, rgba(7,32,16,.95) 0%, rgba(7,32,16,.55) 45%, rgba(7,32,16,.05) 85%)",
    }}
  />
);

const Panel = ({ children }: { children: ReactNode }) => (
  <AbsoluteFill
    style={{
      justifyContent: "center",
      alignItems: "flex-start",
      padding: "0 70px",
      textAlign: "left",
    }}
  >
    {children}
  </AbsoluteFill>
);

const Caption = ({ text, delay = 14 }: { text: string; delay?: number }) => {
  const frame = useCurrentFrame();
  const s = spring({
    frame: frame - delay,
    fps: 30,
    config: { damping: 200, mass: 0.7 },
  });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 90,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        opacity: s,
        transform: `translateY(${interpolate(s, [0, 1], [18, 0])}px)`,
      }}
    >
      <div
        style={{
          maxWidth: "94%",
          background: "rgba(7, 32, 16, .82)",
          border: `1px solid ${C.gold}`,
          borderRadius: 18,
          padding: "12px 30px",
          fontFamily: BODY,
          fontSize: 28,
          color: C.white,
          textAlign: "center",
          boxShadow: "0 10px 30px rgba(0,0,0,.45)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

const Kicker = ({ text }: { text: string }) => (
  <div
    style={{
      display: "inline-block",
      background: C.gold,
      color: C.deep,
      fontFamily: BODY,
      fontWeight: 700,
      fontSize: 22,
      letterSpacing: 3,
      padding: "10px 26px",
      borderRadius: 999,
      textTransform: "uppercase",
      marginBottom: 26,
    }}
  >
    {text}
  </div>
);

const Title = ({ children, size = 82 }: { children: ReactNode; size?: number }) => (
  <div
    style={{
      fontFamily: HEAD,
      fontSize: size,
      fontWeight: 700,
      color: C.white,
      lineHeight: 1.06,
      textShadow: "0 8px 34px rgba(0,0,0,.55)",
    }}
  >
    {children}
  </div>
);

const Sub = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) => (
  <div
    style={{
      fontFamily: BODY,
      fontSize: 28,
      color: "rgba(255,255,255,.92)",
      lineHeight: 1.45,
      marginTop: 22,
      textShadow: "0 3px 16px rgba(0,0,0,.7)",
      ...style,
    }}
  >
    {children}
  </div>
);

/* 1 — Accroche : logo Zira animé + homme réel */
const S1 = () => {
  const opacity = useFade(D[0] + FADE);
  return (
    <AbsoluteFill style={{ opacity, background: C.deep }}>
      <Clip src="clip-zira-logo.mp4" muted={false} />
      <Shade />
      <BrandBar />
      <Panel>
        <Rise delay={16}>
          <Kicker text="Fabriqué au Kivu • RDC" />
        </Rise>
        <Rise delay={34}>
          <Title size={74}>
            AUBAINE
            <br />
            <span style={{ color: C.gold }}>DU KIVU</span> &amp; ZIRA
          </Title>
        </Rise>
        <Rise delay={62}>
          <Sub>Le soin naturel de votre peau</Sub>
        </Rise>
      </Panel>
      <Caption text="Découvrez la pommade Aubaine du Kivu, votre solution naturelle." />
    </AbsoluteFill>
  );
};

/* 2 — Lait & Crème : homme réel applique le soin */
const S2 = () => {
  const opacity = useFade(D[1] + FADE);
  return (
    <AbsoluteFill style={{ opacity, background: C.deep }}>
      <Clip src="clip-cream-1.mp4" muted={false} />
      <Shade />
      <BrandBar />
      <Panel>
        <Rise delay={18}>
          <Kicker text="100% ingrédients naturels" />
        </Rise>
        <Rise delay={36}>
          <Title size={58}>
            Lait &amp; Crème{" "}
            <span style={{ color: C.leaf }}>Éclaircissante</span>
          </Title>
        </Rise>
        <Rise delay={64}>
          <Sub>
            ✓ Unifie le teint
            <br />
            ✓ Réduit les taches
            <br />
            ✓ Hydrate et adoucit la peau
          </Sub>
        </Rise>
      </Panel>
      <Caption text="Rudisha ngozi yenye afya na salama. Aubaine na Zira, suluhisho lako." />
    </AbsoluteFill>
  );
};

/* 3 — Application réelle, naturité */
const S3 = () => {
  const opacity = useFade(D[2] + FADE);
  return (
    <AbsoluteFill style={{ opacity, background: C.deep }}>
      <Clip src="clip-cream-2.mp4" muted={false} />
      <Shade />
      <BrandBar />
      <Panel>
        <Rise delay={18}>
          <Kicker text="Des produits vivants" />
        </Rise>
        <Rise delay={36}>
          <Title size={64}>
            La nature{" "}
            <span style={{ color: C.leaf }}>prend soin</span>
            <br />
            de votre peau
          </Title>
        </Rise>
        <Rise delay={66}>
          <Sub>Fabriqué au Kivu, en République Démocratique du Congo</Sub>
        </Rise>
      </Panel>
      <Caption text="Pour toutes les infections de la peau : Aubaine et Zira, votre solution." />
    </AbsoluteFill>
  );
};

/* 4 — Duo de soins : plan produit */
const S4 = () => {
  const opacity = useFade(D[3] + FADE);
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, D[3]], [1.03, 1.1], {
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ opacity, background: C.deep }}>
      <Img
        src={staticFile("pub-duo.png")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${zoom})`,
        }}
      />
      <Shade />
      <BrandBar />
      <Panel>
        <Rise delay={18}>
          <Kicker text="Le duo complet" />
        </Rise>
        <Rise delay={36}>
          <Title size={62}>
            Duo de soins{" "}
            <span style={{ color: C.leaf }}>éclaircissants</span>
          </Title>
        </Rise>
        <Rise delay={66}>
          <Sub>
            Lait 250 ml + Crème 50 g
            <br />
            Un seul rituel pour une peau lumineuse.
          </Sub>
        </Rise>
      </Panel>
      <Caption text="Le duo complet : lait deux cent cinquante ml et crème cinquante grammes." />
    </AbsoluteFill>
  );
};

/* 5 — Zira : gros plan étiquette */
const S5 = () => {
  const opacity = useFade(D[4] + FADE);
  return (
    <AbsoluteFill style={{ opacity, background: C.deep }}>
      <Clip src="clip-label.mp4" muted={false} />
      <Shade />
      <BrandBar />
      <Panel>
        <Rise delay={18}>
          <Kicker text="Pommade naturelle" />
        </Rise>
        <Rise delay={36}>
          <Title size={86}>
            ZIRA
          </Title>
        </Rise>
        <Rise delay={58}>
          <div
            style={{
              fontFamily: HEAD,
              fontStyle: "italic",
              fontSize: 50,
              color: C.leaf,
              textShadow: "0 4px 20px rgba(0,0,0,.7)",
            }}
          >
            Force &amp; Nature
          </div>
        </Rise>
        <Rise delay={82}>
          <Sub>Soulage les douleurs et renforce toute la famille</Sub>
        </Rise>
      </Panel>
      <Caption text="Zira ya Kivu, guvu ya asili. Soulage les douleurs." />
    </AbsoluteFill>
  );
};

/* 6 — Planche produits : fabrication locale */
const S6 = () => {
  const opacity = useFade(D[5] + FADE);
  return (
    <AbsoluteFill style={{ opacity, background: C.deep }}>
      <Clip src="clip-board.mp4" muted={false} />
      <Shade />
      <BrandBar />
      <Panel>
        <Rise delay={18}>
          <Kicker text="100% naturelles" />
        </Rise>
        <Rise delay={36}>
          <Title size={58}>
            Des soins pour{" "}
            <span style={{ color: C.leaf }}>toute la famille</span>
          </Title>
        </Rise>
        <Rise delay={66}>
          <Sub>Au quotidien, naturellement. Fabriqué au Kivu, RDC.</Sub>
        </Rise>
      </Panel>
      <Caption text="Aubaine Service Pro : des solutions naturelles pour votre bien-être." />
    </AbsoluteFill>
  );
};

/* 7 — Appel à l'action */
const S7 = () => {
  const opacity = useFade(D[6]);
  const frame = useCurrentFrame();
  const pulse = 1 + Math.sin(frame / 9) * 0.014;
  return (
    <AbsoluteFill
      style={{
        opacity,
        background: `radial-gradient(120% 120% at 55% 45%, #1f6b39 0%, ${C.deep} 78%)`,
      }}
    >
      <Img
        src={staticFile("pub-produits.png")}
        style={{
          position: "absolute",
          right: -80,
          top: 0,
          height: "100%",
          width: "100%",
          objectFit: "cover",
          opacity: 0.42,
        }}
      />
      <Shade />
      <BrandBar />
      <Panel>
        <Rise delay={14}>
          <Kicker text="Aubaine du Kivu & Zira" />
        </Rise>
        <Rise delay={34}>
          <Title size={70}>
            Commandez
            <br />
            <span style={{ color: C.leaf }}>maintenant</span>
          </Title>
        </Rise>
        <Rise delay={66} style={{ marginTop: 34 }}>
          <div style={{ transform: `scale(${pulse})` }}>
            <div
              style={{
                display: "inline-flex",
                flexDirection: "column",
                background: C.white,
                padding: "22px 48px",
                borderRadius: 999,
                boxShadow: "0 22px 55px rgba(0,0,0,.45)",
              }}
            >
              <div
                style={{
                  fontFamily: BODY,
                  fontSize: 22,
                  letterSpacing: 5,
                  color: C.green,
                  fontWeight: 700,
                  textTransform: "uppercase",
                }}
              >
                WhatsApp
              </div>
              <div
                style={{
                  fontFamily: BODY,
                  fontSize: 38,
                  fontWeight: 700,
                  color: C.deep,
                }}
              >
                +243 851 306 600
              </div>
            </div>
          </div>
        </Rise>
        <Rise delay={96}>
          <Sub style={{ fontSize: 28 }}>
            Livraison partout au Kivu • Fabriqué en RDC
          </Sub>
        </Rise>
      </Panel>
      <Caption text="Commandez maintenant sur WhatsApp. Aubaine du Kivu et Zira." />
    </AbsoluteFill>
  );
};

export const PubliciteFinaleVertical4K = () => (
  <AbsoluteFill style={{ background: C.deep }}>
    <AbsoluteFill
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "1080px",
        height: "1920px",
        transform: "scale(2)",
      }}
    >
      <Audio src={staticFile("audio-parlant.mp3")} volume={1} />
      {D.map((dur, i) => (
        <Sequence key={i} from={STARTS[i]} durationInFrames={dur}>
          {[
            <S1 />,
            <S2 />,
            <S3 />,
            <S4 />,
            <S5 />,
            <S6 />,
            <S7 />,
          ][i]}
        </Sequence>
      ))}
    </AbsoluteFill>
  </AbsoluteFill>
);


