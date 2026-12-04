import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#f7f4ee",
        paper: "#fffdf9",
        ink: "#1e2d3d",
        sage: "#5c7462",
        "sage-deep": "#394b3e",
        wood: "#8e6547",
        line: "#e2dacb",
      },
      borderRadius: {
        card: "1.25rem",
      },
      fontFamily: {
        sans: ["var(--font-heebo)", "Arial Hebrew", "sans-serif"],
        display: ["var(--font-display)", "Times New Roman", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(30, 45, 61, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
