import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./features/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        charcoal: {
          50: '#F9FAFB',
          100: '#EDEDED',
          200: '#A3A3A3',
          300: '#737373',
          400: '#525252',
          500: '#404040',
          600: '#262626',
          700: '#181818',
          800: '#121212',
          900: '#0A0A0A',
          950: '#000000',
        }
      },
      fontFamily: {
        sans: ["var(--font-urbanist)", "Urbanist", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["var(--font-mono)", "IBM Plex Mono", "JetBrains Mono", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
