import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        soft: "0 18px 50px rgba(15, 23, 42, 0.08)",
      },
      keyframes: {
        flashUp: {
          "0%": { backgroundColor: "rgba(239, 68, 68, 0.18)" },
          "100%": { backgroundColor: "transparent" },
        },
        flashDown: {
          "0%": { backgroundColor: "rgba(37, 99, 235, 0.16)" },
          "100%": { backgroundColor: "transparent" },
        },
      },
      animation: {
        flashUp: "flashUp 900ms ease-out",
        flashDown: "flashDown 900ms ease-out",
      },
    },
  },
  plugins: [],
} satisfies Config;
