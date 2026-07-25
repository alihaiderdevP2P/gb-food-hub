import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: "#ff7900",
          burnt: "#a94f00",
          ink: "#20242a",
          cocoa: "#60483d",
          sand: "#f8f6f4",
          line: "#efe4dd"
        }
      },
      boxShadow: {
        soft: "0 22px 55px rgba(73, 45, 26, .08)"
      },
      borderRadius: {
        card: "28px"
      }
    }
  },
  plugins: []
};

export default config;

