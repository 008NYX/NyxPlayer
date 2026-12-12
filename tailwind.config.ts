import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#0b0d12", soft: "#12151c", card: "#181c26", hover: "#1f2532" },
        surface: { DEFAULT: "#12151c", 1: "#141821", 2: "#1a1f2a", 3: "#232a37" },
        brand: { DEFAULT: "#e50945", light: "#ff2d62", muted: "#a80a34" },
        text: { DEFAULT: "#f5f6f8", muted: "#9aa3b2", dim: "#6b7280" },
        line: "rgba(255,255,255,0.08)",
      },
      fontFamily: { sans: ["var(--font-inter)", "system-ui", "sans-serif"] },
      boxShadow: {
        card: "0 8px 30px rgba(0,0,0,0.35)",
        glow: "0 0 0 1px rgba(229,9,69,0.35), 0 8px 30px rgba(229,9,69,0.15)",
        lift: "0 18px 45px -12px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.06)",
        ring: "0 0 0 1px rgba(255,45,98,0.45), 0 18px 40px -10px rgba(229,9,69,0.35)",
      },
      backgroundImage: {
        "hero-vignette": "radial-gradient(120% 80% at 50% 0%, transparent 40%, rgba(6,7,10,0.85) 100%)",
        "brand-gradient": "linear-gradient(135deg, #ff2d62 0%, #e50945 45%, #8b1bd6 100%)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(10px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        pageIn: { "0%": { opacity: "0", transform: "translateY(14px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        rise: { "0%": { opacity: "0", transform: "translateY(22px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        popIn: { "0%": { opacity: "0", transform: "scale(.94)" }, "100%": { opacity: "1", transform: "scale(1)" } },
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        pulseGlow: {
          "0%,100%": { boxShadow: "0 0 0 0 rgba(229,9,69,0.35)" },
          "50%": { boxShadow: "0 0 0 12px rgba(229,9,69,0)" },
        },
        kenburns: { "0%": { transform: "scale(1) translate3d(0,0,0)" }, "100%": { transform: "scale(1.12) translate3d(-1%, -1%, 0)" } },
        slideDown: { "0%": { opacity: "0", transform: "translateY(-8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
      },
      animation: {
        fadeUp: "fadeUp .45s ease both",
        shimmer: "shimmer 1.4s infinite",
        pageIn: "pageIn .5s cubic-bezier(.22,1,.36,1) both",
        rise: "rise .65s cubic-bezier(.22,1,.36,1) both",
        popIn: "popIn .4s cubic-bezier(.22,1,.36,1) both",
        floaty: "floaty 6s ease-in-out infinite",
        pulseGlow: "pulseGlow 2.6s ease-out infinite",
        kenburns: "kenburns 24s ease-out both",
        slideDown: "slideDown .25s ease both",
      },
      transitionTimingFunction: { smooth: "cubic-bezier(.22,1,.36,1)" },
    },
  },
  plugins: [],
};
export default config;
