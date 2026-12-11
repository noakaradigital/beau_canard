import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.25rem",
      screens: { "2xl": "1200px" },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        brand: {
          navy: "hsl(var(--bc-navy))",
          slate: "hsl(var(--bc-slate))",
          plum: "hsl(var(--bc-plum))",
          gold: "hsl(var(--bc-gold))",
          "cornflower-blue": "hsl(var(--bc-cornflower))",
          "soft-blue": "hsl(var(--bc-soft-blue))",
          "cloud-blue": "hsl(var(--bc-cloud-blue))",
          "soft-plum": "hsl(var(--bc-soft-plum))",
          mint: "hsl(var(--bc-mint))",
          lavender: "hsl(var(--bc-lavender))",
          apricot: "hsl(var(--bc-apricot))",
          "pastel-gold": "hsl(var(--bc-pastel-gold))",
          sage: "hsl(var(--bc-sage))",
          cream: "hsl(var(--bc-cream))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 4px)",
        sm: "calc(var(--radius) - 8px)",
      },
      fontFamily: {
        heading: ["var(--font-archivo-narrow)", "sans-serif"],
        slogan: ["var(--font-fraunces)", "serif"],
        body: ["var(--font-nunito-sans)", "sans-serif"],
      },
      boxShadow: {
        soft: "0 8px 24px -8px hsl(var(--bc-navy) / 0.18)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;