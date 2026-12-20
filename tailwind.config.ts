import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "rgb(var(--c-bg) / <alpha-value>)",
          soft: "rgb(var(--c-bg-soft) / <alpha-value>)",
          card: "rgb(var(--c-bg-card) / <alpha-value>)",
          hover: "rgb(var(--c-bg-hover) / <alpha-value>)",
        },
        surface: {
          DEFAULT: "rgb(var(--c-bg-soft) / <alpha-value>)",
          1: "rgb(var(--c-surface-1) / <alpha-value>)",
          2: "rgb(var(--c-surface-2) / <alpha-value>)",
          3: "rgb(var(--c-surface-3) / <alpha-value>)",
        },
        brand: {
          DEFAULT: "rgb(var(--c-brand) / <alpha-value>)",
          light: "rgb(var(--c-brand-light) / <alpha-value>)",
          muted: "rgb(var(--c-brand-muted) / <alpha-value>)",
          hover: "rgb(var(--c-brand-hover) / <alpha-value>)",
          contrast: "rgb(var(--c-brand-contrast) / <alpha-value>)",
        },
        text: {
          DEFAULT: "rgb(var(--c-text) / <alpha-value>)",
          muted: "rgb(var(--c-text-muted) / <alpha-value>)",
          dim: "rgb(var(--c-text-dim) / <alpha-value>)",
        },
        line: "var(--line)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(255,255,255,0.03) inset, 0 10px 24px -20px rgba(0,0,0,0.7)",
        glow: "0 8px 20px -14px rgba(0,0,0,0.8)",
        lift: "0 14px 30px -22px rgba(0,0,0,0.8)",
        ring: "0 10px 22px -16px rgba(0,0,0,0.8)",
        edge: "0 0 0 1px rgba(255,255,255,0.06), 0 20px 44px -32px rgba(0,0,0,0.9)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(6px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        pageIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        popIn: { "0%": { opacity: "0", transform: "scale(.98)" }, "100%": { opacity: "1", transform: "scale(1)" } },
        slideDown: { "0%": { opacity: "0", transform: "translateY(-6px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
      },
      animation: {
        fadeUp: "fadeUp .3s ease both",
        shimmer: "shimmer 1.4s infinite",
        pageIn: "pageIn .25s ease both",
        popIn: "popIn .2s ease both",
        slideDown: "slideDown .2s ease both",
      },
      transitionTimingFunction: { smooth: "cubic-bezier(.22,1,.36,1)" },
    },
  },
  plugins: [],
};
export default config;
