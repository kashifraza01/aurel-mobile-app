/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      // Values are provided by AurelTheme in src/design-system.tsx.
      colors: Object.fromEntries(
        [
          "olive",
          "cream",
          "ink",
          "taupe",
          "line",
          "white",
          "surface",
          "muted",
          "danger",
        ].map((name) => [name, `var(--${name})`]),
      ),
      fontFamily: {
        display: ["AurelSerif"],
        body: ["AurelSans"],
        strong: ["AurelBold"],
      },
    },
  },
  plugins: [],
};
