import { ImageResponse } from "next/og";

export const alt = "Lang Buddy: learn German from A1";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#1B1B19",
          color: "#F3F3EF",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 64, fontWeight: 600 }}>
          <div style={{ width: 80, height: 80, borderRadius: 18, background: "#E9B633" }} />
          Lang Buddy
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 72 }}>Moin! Gut geschlafen?</div>
          <div style={{ fontSize: 36, color: "#A3A09A" }}>Learn German from A1, one calm lesson at a time.</div>
        </div>
      </div>
    ),
    size,
  );
}
