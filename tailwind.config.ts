import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pitch: {
          900: "#0b1f14",
          800: "#123123",
          700: "#1a4632",
          500: "#2e7d54",
          400: "#3fa06c",
        },
        maverick: {
          gold: "#e0b24b",
          dark: "#101418",
          card: "#1a2027",
          line: "#2a323c",
        },
      },
    },
  },
  plugins: [],
};

export default config;
