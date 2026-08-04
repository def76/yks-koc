/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--color-bg)",
        card: "var(--color-card)",
        cardRaised: "var(--color-card-raised)",
        border: "var(--color-border)",
        borderStrong: "var(--color-border-strong)",
        textPrimary: "var(--color-text-primary)",
        textSecondary: "var(--color-text-secondary)",
        textMuted: "var(--color-text-muted)",
        accent: "var(--color-accent)",
        accentText: "var(--color-accent-text)",
        positive: "var(--color-positive)",
        negative: "var(--color-negative)",
        glass: "var(--color-glass)",
        glassBorder: "var(--color-glass-border)",
      },
      boxShadow: {
        glass: "var(--shadow-glass)",
        "input-hover": "0 0 0 3px var(--color-accent-glow-soft)",
        "input-focus": "0 0 0 3px var(--color-accent-glow), 0 0 14px var(--color-accent-glow)",
      },
      keyframes: {
        blob1: {
          "0%, 100%": { transform: "translate(0, 0)" },
          "50%": { transform: "translate(40px, 28px)" },
        },
        blob2: {
          "0%, 100%": { transform: "translate(0, 0)" },
          "50%": { transform: "translate(-38px, 32px)" },
        },
        blob3: {
          "0%, 100%": { transform: "translate(0, 0)" },
          "50%": { transform: "translate(30px, -38px)" },
        },
        blob4: {
          "0%, 100%": { transform: "translate(0, 0)" },
          "50%": { transform: "translate(-22px, -26px)" },
        },
      },
      animation: {
        blob1: "blob1 20s ease-in-out infinite",
        blob2: "blob2 23s ease-in-out infinite",
        blob3: "blob3 19s ease-in-out infinite",
        blob4: "blob4 25s ease-in-out infinite",
      },
      fontFamily: {
        sora: ["Sora", "sans-serif"],
        sans: ["Inter", "sans-serif"],
        mono: ["\"IBM Plex Mono\"", "monospace"],
      },
      borderRadius: {
        card: "18px",
        input: "10px",
      },
      maxWidth: {
        shell: "1100px",
        content: "640px",
      },
    },
  },
  plugins: [],
};
