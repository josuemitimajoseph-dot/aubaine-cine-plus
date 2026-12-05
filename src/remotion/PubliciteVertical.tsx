import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/* ————— Palette de marque ————— */
const C = {
  deep: "#0c2a15",
  green: "#2e7d32",
  leaf: "#7cb342",
  gold: "#c9a227",
  cream: "#fbfaf2",
  white: "#ffffff",
  ink: "#14401f",
};

const HEAD = "Georgia, 'Times New Roman', serif";
const BODY = "'Segoe UI', Tahoma, Arial, sans-serif";
const FADE = 10;

const D = { s1: 150, s2: 180, s3: 180, s4: 180, s5: 180 };
export const TOTAL_V = D.s1 + D.s2 + D.s3 + D.s4 + D.s5;

const BENEFITS = [
  "Unifie le teint",
  "Réduit les taches",
  "Hydrate et adoucit la peau",
];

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
        transform: `translateY(${interpolate(s, [0, 1], [46, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Particles = ({ count = 26 }: { count?: number }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const r = (i * 137) % 1000;
        const x = (r * 1.7) % 100;
        const size = 5 + (r % 16);
        const speed = 0.15 + (r % 100) / 400;
        const y = (((i * 53) % 100) - frame * speed + 500) % 100;
        const o = 0.05 + (r % 12) / 100;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              borderRadius: "50%",
              background: `rgba(255,255,255,${o})`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const BrandBar = ({ dark = true }: { dark?: boolean }) => (
  <div
    style={{
      position: "absolute",
      top: 48,
      left: 0,
      right: 0,
      textAlign: "center",
      fontFamily: BODY,
      fontSize: 22,
      letterSpacing: 4,
      fontWeight: 700,
      color: dark ? C.gold : C.green,
      textTransform: "uppercase",
    }}
  >
    Aubaine du Kivu <span style={{ opacity: 0.55 }}>•</span> Zira
  </div>
);

const ProductShot = ({
  src,
  w,
  h,
  zoom,
  border,
}: {
  src: string;
  w: number;
  h: number;
  zoom: number;
  border: string;
}) => (
  <div
    style={{
      width: w,
      height: h,
      overflow: "hidden",
      borderRadius: 30,
      border: `5px solid ${border}`,
      boxShadow: "0 34px 80px rgba(0,0,0,.5)",
      background: C.white,
    }}
  >
    <Img
      src={staticFile(src)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        transform: `scale(${zoom})`,
      }}
    />
  </div>
);

/* ————— Scène 1 — Accroche ————— */
const Scene1V = () => {
  const opacity = useFade(D.s1 + FADE);
  const frame = useCurrentFrame();
  const line = interpolate(frame, [14, 50], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity,
        background: `radial-gradient(130% 120% at 50% 35%, #1c5c31 0%, ${C.deep} 72%)`,
      }}
    >
      <Particles count={30} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 80px",
        }}
      >
        <div
          style={{
            width: line * 420,
            height: 4,
            background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)`,
            borderRadius: 4,
            marginBottom: 46,
          }}
        />
        <Rise delay={16}>
          <div
            style={{
              fontFamily: HEAD,
              fontSize: 104,
              fontWeight: 700,
              color: C.white,
              letterSpacing: 6,
              lineHeight: 1.05,
              textShadow: "0 8px 34px rgba(0,0,0,.45)",
            }}
          >
            AUBAINE
            <br />
            <span style={{ color: C.gold }}>DU KIVU</span>
          </div>
        </Rise>
        <Rise delay={44} style={{ marginTop: 40 }}>
          <div
            style={{
              fontFamily: BODY,
              fontSize: 42,
              color: "rgba(255,255,255,.92)",
            }}
          >
            Le soin naturel de votre peau
          </div>
        </Rise>
        <Rise delay={72} style={{ marginTop: 50 }}>
          <div
            style={{
              display: "inline-block",
              padding: "14px 38px",
              border: `2px solid ${C.gold}`,
              borderRadius: 999,
              fontFamily: BODY,
              fontSize: 24,
              letterSpacing: 5,
              color: C.gold,
              textTransform: "uppercase",
            }}
          >
            Fabriqué au Kivu • RDC
          </div>
        </Rise>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ————— Scène 2 — Lait & Crème ————— */
const Scene2V = () => {
  const dur = D.s2 + FADE;
  const opacity = useFade(dur);
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, dur], [1, 1.08], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity,
        background: `linear-gradient(160deg, ${C.deep} 0%, #1f6b39 100%)`,
      }}
    >
      <Particles count={18} />
      <BrandBar />
      <AbsoluteFill
        style={{ alignItems: "center", justifyContent: "center", padding: "0 70px", textAlign: "center" }}
      >
        <Rise delay={20}>
          <ProductShot
            src="pub-produits.png"
            w={820}
            h={820}
            zoom={zoom}
            border={C.gold}
          />
        </Rise>
        <Rise delay={52} style={{ marginTop: 44 }}>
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
            }}
          >
            100% ingrédients naturels
          </div>
        </Rise>
        <Rise delay={68} style={{ marginTop: 24 }}>
          <div
            style={{
              fontFamily: HEAD,
              fontSize: 62,
              fontWeight: 700,
              color: C.white,
              lineHeight: 1.1,
            }}
          >
            Lait &amp; Crème{" "}
            <span style={{ color: C.leaf }}>Éclaircissante</span>
          </div>
        </Rise>
        <div
          style={{
            marginTop: 34,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 18,
          }}
        >
          {BENEFITS.map((b, i) => (
            <Rise
              key={b}
              delay={96 + i * 16}
              style={{ display: "flex", alignItems: "center", gap: 18 }}
            >
              <div
                style={{
                  minWidth: 48,
                  height: 48,
                  borderRadius: "50%",
                  background: C.leaf,
                  color: C.deep,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 28,
                  fontWeight: 700,
                  fontFamily: BODY,
                }}
              >
                ✓
              </div>
              <div
                style={{
                  fontFamily: BODY,
                  fontSize: 34,
                  color: "rgba(255,255,255,.95)",
                }}
              >
                {b}
              </div>
            </Rise>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ————— Scène 3 — Duo (fond clair) ————— */
const Scene3V = () => {
  const dur = D.s3 + FADE;
  const opacity = useFade(dur);
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, dur], [1.06, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity,
        background: `linear-gradient(160deg, ${C.cream} 0%, #eef4e6 100%)`,
      }}
    >
      <BrandBar dark={false} />
      <AbsoluteFill
        style={{ alignItems: "center", justifyContent: "center", padding: "0 70px", textAlign: "center" }}
      >
        <Rise delay={24}>
          <ProductShot
            src="pub-duo.png"
            w={820}
            h={820}
            zoom={zoom}
            border={C.green}
          />
        </Rise>
        <Rise delay={54} style={{ marginTop: 46 }}>
          <div
            style={{
              fontFamily: BODY,
              fontSize: 24,
              letterSpacing: 6,
              fontWeight: 700,
              color: C.green,
              textTransform: "uppercase",
            }}
          >
            Le duo complet
          </div>
        </Rise>
        <Rise delay={70} style={{ marginTop: 20 }}>
          <div
            style={{
              fontFamily: HEAD,
              fontSize: 62,
              fontWeight: 700,
              color: C.ink,
              lineHeight: 1.1,
            }}
          >
            Duo de soins{" "}
            <span style={{ color: C.green }}>éclaircissants</span>
          </div>
        </Rise>
        <Rise delay={94} style={{ marginTop: 30 }}>
          <div
            style={{
              fontFamily: BODY,
              fontSize: 34,
              color: "#3c5a44",
              lineHeight: 1.5,
            }}
          >
            Lait 250 ml + Crème 50 g
            <br />
            Unifie, corrige et hydrate en un seul rituel.
          </div>
        </Rise>
        <Rise delay={118} style={{ marginTop: 32 }}>
          <div
            style={{
              display: "inline-block",
              background: C.green,
              color: C.white,
              fontFamily: BODY,
              fontWeight: 700,
              fontSize: 26,
              letterSpacing: 2,
              padding: "16px 40px",
              borderRadius: 999,
            }}
          >
            Soin unifiant &amp; hydratant
          </div>
        </Rise>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ————— Scène 4 — Pommade Zira ————— */
const Scene4V = () => {
  const dur = D.s4 + FADE;
  const opacity = useFade(dur);
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, dur], [1, 1.07], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity,
        background: `linear-gradient(160deg, #0f3d1e 0%, ${C.deep} 100%)`,
      }}
    >
      <Particles count={18} />
      <BrandBar />
      <AbsoluteFill
        style={{ alignItems: "center", justifyContent: "center", padding: "0 70px", textAlign: "center" }}
      >
        <Rise delay={24}>
          <ProductShot
            src="pub-aubaine-zira.png"
            w={560}
            h={840}
            zoom={zoom}
            border={C.gold}
          />
        </Rise>
        <Rise delay={52} style={{ marginTop: 36 }}>
          <div
            style={{
              fontFamily: BODY,
              fontSize: 24,
              letterSpacing: 6,
              fontWeight: 700,
              color: C.gold,
              textTransform: "uppercase",
            }}
          >
            Pommade naturelle
          </div>
        </Rise>
        <Rise delay={66} style={{ marginTop: 12 }}>
          <div
            style={{
              fontFamily: HEAD,
              fontSize: 112,
              fontWeight: 700,
              color: C.white,
              letterSpacing: 6,
            }}
          >
            ZIRA
          </div>
        </Rise>
        <Rise delay={82} style={{ marginTop: 2 }}>
          <div
            style={{
              fontFamily: HEAD,
              fontStyle: "italic",
              fontSize: 44,
              color: C.leaf,
            }}
          >
            Force &amp; Nature
          </div>
        </Rise>
        <Rise delay={102} style={{ marginTop: 24 }}>
          <div
            style={{
              fontFamily: BODY,
              fontSize: 32,
              color: "rgba(255,255,255,.92)",
              lineHeight: 1.5,
            }}
          >
            Soulage les douleurs et renforce toute la famille, au quotidien.
          </div>
        </Rise>
        <Rise delay={124} style={{ marginTop: 28 }}>
          <div
            style={{
              display: "inline-block",
              border: `2px solid ${C.gold}`,
              color: C.gold,
              fontFamily: BODY,
              fontWeight: 700,
              fontSize: 24,
              letterSpacing: 3,
              padding: "12px 32px",
              borderRadius: 999,
              textTransform: "uppercase",
            }}
          >
            Fabriquée au Kivu • RDC
          </div>
        </Rise>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ————— Scène 5 — Appel à l'action ————— */
const Scene5V = () => {
  const opacity = useFade(D.s5);
  const frame = useCurrentFrame();
  const pulse = 1 + Math.sin(frame / 9) * 0.014;

  return (
    <AbsoluteFill
      style={{
        opacity,
        background: `radial-gradient(120% 120% at 50% 45%, #1f6b39 0%, ${C.deep} 75%)`,
      }}
    >
      <Particles count={34} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 70px",
        }}
      >
        <Rise delay={12}>
          <div
            style={{
              fontFamily: BODY,
              fontSize: 26,
              letterSpacing: 6,
              color: C.gold,
              textTransform: "uppercase",
              fontWeight: 700,
            }}
          >
            Aubaine du Kivu &amp; Zira
          </div>
        </Rise>
        <Rise delay={34} style={{ marginTop: 28 }}>
          <div
            style={{
              fontFamily: HEAD,
              fontSize: 88,
              fontWeight: 700,
              color: C.white,
              lineHeight: 1.08,
              textShadow: "0 8px 34px rgba(0,0,0,.4)",
            }}
          >
            Commandez
            <br />
            <span style={{ color: C.leaf }}>maintenant</span>
          </div>
        </Rise>
        <Rise delay={66} style={{ marginTop: 54 }}>
          <div style={{ transform: `scale(${pulse})` }}>
            <div
              style={{
                display: "inline-flex",
                flexDirection: "column",
                alignItems: "center",
                background: C.white,
                padding: "22px 54px",
                borderRadius: 999,
                boxShadow: "0 22px 55px rgba(0,0,0,.4)",
              }}
            >
              <div
                style={{
                  fontFamily: BODY,
                  fontSize: 23,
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
                  fontSize: 46,
                  fontWeight: 700,
                  color: C.deep,
                  marginTop: 4,
                }}
              >
                +243 851 306 600
              </div>
            </div>
          </div>
        </Rise>
        <Rise delay={96} style={{ marginTop: 44 }}>
          <div
            style={{
              fontFamily: BODY,
              fontSize: 30,
              color: "rgba(255,255,255,.85)",
            }}
          >
            Livraison partout au Kivu • Fabriqué en RDC
          </div>
        </Rise>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ————— Montage vertical 9:16 ————— */
export const PubliciteVertical = () => (
  <AbsoluteFill style={{ background: C.deep }}>
    <Audio src={staticFile("music-bed.mp3")} volume={1} />
    <Sequence from={0} durationInFrames={D.s1 + FADE}>
      <Scene1V />
    </Sequence>
    <Sequence from={D.s1} durationInFrames={D.s2 + FADE}>
      <Scene2V />
    </Sequence>
    <Sequence from={D.s1 + D.s2} durationInFrames={D.s3 + FADE}>
      <Scene3V />
    </Sequence>
    <Sequence from={D.s1 + D.s2 + D.s3} durationInFrames={D.s4 + FADE}>
      <Scene4V />
    </Sequence>
    <Sequence from={D.s1 + D.s2 + D.s3 + D.s4} durationInFrames={D.s5}>
      <Scene5V />
    </Sequence>
  </AbsoluteFill>
);
