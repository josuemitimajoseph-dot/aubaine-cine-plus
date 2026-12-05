import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export const Intro = () => {
  const frame = useCurrentFrame();
  // La vidéo dure 3 secondes à 30 fps = 90 frames
  const progress = interpolate(frame, [0, 90], [0, 1]);

  return (
    <AbsoluteFill
      style={{
        background: `rgb(${255 * (1 - progress)}, ${200 * progress}, 100)`,
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "sans-serif",
        fontSize: 64,
        color: "white",
        fontWeight: "bold",
      }}
    >
      Montage vidéo • {Math.round(progress * 100)}%
    </AbsoluteFill>
  );
};
