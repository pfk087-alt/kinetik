import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#070A0E",
          900: "#0B0F14",
          800: "#121820",
          700: "#1A222C",
          600: "#26313E",
        },
        volt: {
          DEFAULT: "#C8FF3D",
          400: "#D7FF6D",
          500: "#C8FF3D",
          600: "#A8E014",
        },
        flame: "#FF5A1F",
      },
      fontFamily: {
        sans: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
        display: ["Space Grotesk Variable", "Space Grotesk", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 60px -12px rgba(200,255,61,0.45)",
        panel: "0 24px 80px -32px rgba(0,0,0,0.65)",
      },
      animation: {
        "fade-up": "fadeUp .6s cubic-bezier(.22,1,.36,1) both",
        marquee: "marquee 28s linear infinite",
      },
      keyframes: {
        fadeUp: {
          from: { opacity: "0", transform: "translateY(18px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
