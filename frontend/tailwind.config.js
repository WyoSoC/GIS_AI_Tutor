/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      keyframes: {
        "fade-in": { from: { opacity: "0", transform: "translateY(-4px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
      animation: {
        "fade-in": "fade-in 0.15s ease-out",
      },
      colors: {
        gis: {
          50: "#f0f7ff",
          100: "#e0eefe",
          200: "#bae0fd",
          300: "#7dc9fb",
          400: "#38adf6",
          500: "#0e92e6",
          600: "#0273c4",
          700: "#035b9f",
          800: "#074e84",
          900: "#0b426d",
        },
      },
    },
  },
  plugins: [],
}

