import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#E9B633", alignItems: "center", justifyContent: "center" }}>
        <svg width="110" height="110" viewBox="0 0 64 64">
          <path d="M22 10v34c0 3 2 5 5 5h20" fill="none" stroke="#1B1B19" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size,
  );
}
