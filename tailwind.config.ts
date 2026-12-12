import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#0b0d12", soft: "#12151c", card: "#181c26", hover: "#1f2532" },
        brand: { DEFAULT: "#e50945", light: "#ff2d62", muted: "#a80a34" },
        text: { DEFAULT: "#f5f6f8", muted: "#9aa3b2", dim: "#6b7280" },
        line: "rgba(255,255,255,0.08)",
      },
      fontFamily: { sans: ["var(--font-inter)", "system-ui", "sans-serif"] },
      boxShadow: {
        card: "0 8px 30px rgba(0,0,0,0.35)",
        glow: "0 0 0 1px rgba(229,9,69,0.35), 0 8px 30px rgba(229,9,69,0.15)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(10px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: {
        fadeUp: "fadeUp .45s ease both",
        shimmer: "shimmer 1.4s infinite",
      },
    },
  },
  plugins: [],
};
export default config;
