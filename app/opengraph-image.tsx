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
          background: "#0E1110",
          color: "#F2F4F0",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 64, fontWeight: 800 }}>
          <div style={{ width: 80, height: 80, borderRadius: 40, background: "#2B7A55" }} />
          langbuddy
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 72 }}>Moin! Gut geschlafen?</div>
          <div style={{ fontSize: 36, color: "#A9AFA8" }}>Learn German from A1, one calm lesson at a time.</div>
        </div>
      </div>
    ),
    size,
  );
}
