import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};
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
          backgroundColor: "#F8FAFC",
          color: "#0F172A",
          padding: "64px 72px",
          borderBottom: "12px solid #1E56A0",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "26px",
            fontWeight: 600,
            color: "#1E56A0",
          }}
        >
          <span>Margam • AP &amp; TG EAPCET</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "68px",
              fontWeight: 700,
              lineHeight: 1.1,
              color: "#0F172A",
            }}
          >
            Start with one question.
          </div>
          <div
            style={{
              width: "140px",
              height: "8px",
              borderRadius: "4px",
              backgroundColor: "#F4B740",
            }}
          />
          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.45,
              color: "#3F574F",
              maxWidth: "860px",
            }}
          >
            Practise Maths, Physics and Chemistry, take timed tests and come back to the topics you find tricky. In English and Telugu.
          </div>
        </div>

        <div
          style={{
            fontSize: "22px",
            color: "#556B63",
          }}
        >
          Independent bilingual study companion
        </div>
      </div>
    ),
    size
  );
}
