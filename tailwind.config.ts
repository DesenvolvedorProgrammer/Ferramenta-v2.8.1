import type { Config } from "tailwindcss";

const grayscaleAccent = {
  50: "#fafafa",
  100: "#f4f4f5",
  200: "#e4e4e7",
  300: "#d4d4d8",
  400: "#a1a1aa",
  500: "#71717a",
  600: "#52525b",
  700: "#3f3f46",
  800: "#27272a",
  900: "#18181b",
  950: "#09090b",
};

const mutedAccent = {
  50: "#fafafa",
  100: "#f5f5f5",
  200: "#e5e5e5",
  300: "#d4d4d4",
  400: "#a3a3a3",
  500: "#737373",
  600: "#525252",
  700: "#404040",
  800: "#262626",
  900: "#171717",
  950: "#0a0a0a",
};

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#050505",
        graphite: "#0a0a0a",
        graphite2: "#141414",
        indigo: grayscaleAccent,
        violet: mutedAccent,
        purple: mutedAccent,
        blue: grayscaleAccent,
        sky: grayscaleAccent,
        cyan: grayscaleAccent,
        emerald: grayscaleAccent,
        green: grayscaleAccent,
        amber: mutedAccent,
        yellow: mutedAccent,
        rose: grayscaleAccent,
        red: grayscaleAccent,
        pink: mutedAccent,
        slate: {
          50: "#fafafa",
          100: "#f4f4f5",
          200: "#e4e4e7",
          300: "#d4d4d8",
          400: "#a1a1aa",
          500: "#71717a",
          600: "#52525b",
          700: "#3f3f46",
          800: "#27272a",
          900: "#18181b",
          950: "#09090b",
        },
        techGreen: "#f5f5f5",
        purpleTech: "#737373",
        mutedText: "#a1a1aa",
      },
      boxShadow: {
        glow: "0 0 32px rgba(255, 255, 255, 0.12)",
        "glow-sm": "0 0 16px rgba(255, 255, 255, 0.1)",
        "glow-lg": "0 0 60px rgba(255, 255, 255, 0.16)",
        violet: "0 0 40px rgba(255, 255, 255, 0.1)",
        card: "0 4px 24px rgba(0,0,0,0.45), 0 1px 0 rgba(255, 255, 255, 0.08) inset",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "gradient-indigo": "linear-gradient(135deg, #ffffff, #737373)",
        "gradient-indigo-subtle": "linear-gradient(135deg, rgba(255,255,255,0.18), rgba(115,115,115,0.08))",
      },
      animation: {
        "status-pulse": "statusPulse 2s ease-in-out infinite",
        shimmer: "shimmer 2s infinite",
        "fade-up": "fadeSlideUp 0.4s ease-out",
      },
      borderRadius: {
        "4xl": "2rem",
        "3xl": "1.5rem",
        "2xl": "1rem",
      },
    },
  },
  plugins: [],
};

export default config;
