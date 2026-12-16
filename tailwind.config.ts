import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        round: ["var(--font-round)", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#0e0e0e",
        cream: "#f5faff",
        // student (gamified) palette
        k: {
          blue: "#b5cae9",
          sky: "#deeeff",
          yellow: "#fde68a",
          lemon: "#fff3a3",
          purple: "#c9b8f5",
          lilac: "#efeaff",
          pink: "#f9a8d4",
          hot: "#ff08a7",
          mint: "#b8f0d8",
          peach: "#ffd2b3",
          cta: "#2555fb",
          orange: "#ff8503",
        },
        // professional (admin / company) palette
        sb: {
          bg: "#f5f5f5",
          panel: "#ffffff",
          hover: "#ededed",
          line: "#e5e5e5",
          text: "#525252",
          ink: "#0a0a0a",
          heading: "#045ac3",
          blue: "#1d5ed8",
        },
      },
      boxShadow: {
        neo: "4px 4px 0px #0e0e0e",
        "neo-sm": "3px 3px 0px #0e0e0e",
        "neo-lg": "6px 6px 0px #0e0e0e",
        soft: "0 1px 2px rgba(0,0,0,.04), 0 4px 16px rgba(0,0,0,.05)",
      },
      keyframes: {
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        pop: { "0%": { transform: "scale(.9)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: {
        floaty: "floaty 4s ease-in-out infinite",
        pop: "pop .25s ease-out",
        shimmer: "shimmer 2.5s linear infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
