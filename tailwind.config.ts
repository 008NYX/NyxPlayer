import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#08090e", soft: "#0d0f16", card: "#14171f", hover: "#1b1f29" },
        surface: { DEFAULT: "#0d0f16", 1: "#10131a", 2: "#161a22", 3: "#1f242f" },
        brand: { DEFAULT: "#e50945", light: "#ff3d6e", muted: "#a80a34" },
        text: { DEFAULT: "#f6f7f9", muted: "#98a1b2", dim: "#667085" },
        line: "rgba(255,255,255,0.07)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(255,255,255,0.03) inset, 0 14px 30px -24px rgba(0,0,0,0.8)",
        glow: "0 10px 24px -16px rgba(0,0,0,0.85)",
        lift: "0 18px 34px -24px rgba(0,0,0,0.9)",
        ring: "0 12px 26px -16px rgba(0,0,0,0.9)",
        edge: "0 0 0 1px rgba(255,255,255,0.06), 0 24px 50px -34px rgba(0,0,0,1)",
      },
      backgroundImage: {
        "hero-vignette": "linear-gradient(180deg, transparent 35%, rgba(6,7,10,0.9) 100%)",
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
