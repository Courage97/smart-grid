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
        grid: {
          mint:       "#37F4B5",   // primary accent, normal status
          teal:       "#014751",   // cards, panels
          dark:       "#021F21",   // page background
          ice:        "#E6FEFF",   // text, labels
          warning:    "#F4C137",   // warning yellow
          critical:   "#F44137",   // critical red
          emergency:  "#FF0000",   // emergency
          muted:      "#0A3B40",   // subtle borders, dividers
        }
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'blink': 'blink 1s step-end infinite',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        }
      }
    },
  },
  plugins: [],
};

export default config;