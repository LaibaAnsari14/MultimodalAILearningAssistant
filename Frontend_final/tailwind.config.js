/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./app/**/*.{js,jsx}",
    // Class names also live in shared style maps (e.g. lib/tones.js) and config.
    "./lib/**/*.{js,jsx}",
    "./config/**/*.{js,jsx}",
    "./hooks/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        curio: {
          navy: "#1E2265",
          navyDark: "#171A52",
          navyDeep: "#141747",
          lavender: "#CAD0EE",
          subtext: "#8F99CF",
          badgeBg: "#D7F8F5",
          badgeText: "#0B8C83",
          // Light (onboarding / app) surface tokens
          canvas: "#EEF0F8",
          ink: "#1B1D4A",
          primary: "#2F3192",
          accent: "#3A3DAE",
          muted: "#8A8FA6",
          dot: "#C8CBD8",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
      animation: {
        pulseSlow: "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        shimmer: "shimmer 2s linear infinite",
        fadeUp: "fadeUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
        fadeIn: "fadeIn 0.5s ease-out both",
        scaleIn: "scaleIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.94)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "0%": { opacity: "0.6" },
          "50%": { opacity: "1" },
          "100%": { opacity: "0.6" },
        },
      },
    },
  },
  plugins: [],
};
