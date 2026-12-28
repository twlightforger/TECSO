/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#0B3D2E", dark: "#072A20", soft: "#E4EEE9" },
        ink: { DEFAULT: "#14201B", soft: "#4A5851", faint: "#7B8882" },
        chalk: "#F2F5F3",
        line: "#DDE4E0",
        marigold: "#E7A400",
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Public Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: { card: "10px" },
    },
  },
  plugins: [],
};
