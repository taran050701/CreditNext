import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "media",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f1f7ff",
          100: "#dbe9ff",
          200: "#bcd5ff",
          300: "#90bbff",
          400: "#5f9df6",
          500: "#3b7fe8",
          600: "#2962c8",
          700: "#1c4ea3"
        }
      },
      backgroundImage: {
        "daybreak-gradient":
          "radial-gradient(circle at 20% 20%, rgba(95,157,246,0.35), transparent 60%), radial-gradient(circle at 80% 10%, rgba(129,212,250,0.32), transparent 55%), radial-gradient(circle at 50% 90%, rgba(255,220,150,0.35), transparent 55%)"
      },
      boxShadow: {
        panel: "0 18px 36px -18px rgba(15, 23, 42, 0.18)"
      }
    }
  },
  plugins: []
};

export default config;
