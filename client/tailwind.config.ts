import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        surface: {
          50: "#18181b",
          100: "#27272a",
          200: "#3f3f46",
          800: "#121214",
          900: "#09090b",
        },
        brand: {
          cyan: "#00f0ff",
          indigo: "#6366f1",
          emerald: "#10b981",
        },
      },
    },
  },
  plugins: [],
};
export default config;
