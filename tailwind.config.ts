import type { Config } from "tailwindcss";

/** Jeton de couleur piloté par une variable CSS HSL (supporte l'opacité : bg-primary/10) */
const token = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1280px" },
    },
    extend: {
      fontFamily: {
        // Sans humaniste : interface, titres, textes longs
        // Noms entre guillemets : sans eux, « Sans 3 » rend la règle CSS invalide
        // et le navigateur retombe sur Times New Roman.
        sans: ['"Source Sans 3"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        // Les titres gardent la même famille, en gras
        display: ['"Source Sans 3"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        // Serif réservé aux vignettes : imite une page composée
        serif: ['"Source Serif 4"', "Georgia", '"Times New Roman"', "serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
        border: token("border"),
        input: token("input"),
        ring: token("ring"),
        background: token("background"),
        foreground: token("foreground"),
        primary: { DEFAULT: token("primary"), foreground: token("primary-foreground") },
        secondary: { DEFAULT: token("secondary"), foreground: token("secondary-foreground") },
        destructive: { DEFAULT: token("destructive"), foreground: token("destructive-foreground") },
        success: { DEFAULT: token("success"), foreground: token("success-foreground") },
        warning: { DEFAULT: token("warning"), foreground: token("warning-foreground") },
        muted: { DEFAULT: token("muted"), foreground: token("muted-foreground") },
        accent: { DEFAULT: token("accent"), foreground: token("accent-foreground") },
        popover: { DEFAULT: token("popover"), foreground: token("popover-foreground") },
        card: { DEFAULT: token("card"), foreground: token("card-foreground") },
        surface: { DEFAULT: token("surface"), foreground: token("surface-foreground") },
        ink: { DEFAULT: token("ink"), foreground: token("ink-foreground") },
        paper: { DEFAULT: token("paper"), foreground: token("paper-foreground"), line: token("paper-line") },
        discipline: {
          mathematique: token("d-mathematique"),
          physique: token("d-physique"),
          chimie: token("d-chimie"),
          biologie: token("d-biologie"),
          histoire: token("d-histoire"),
          geographie: token("d-geographie"),
          francais: token("d-francais"),
          anglais: token("d-anglais"),
          philosophie: token("d-philosophie"),
          informatique: token("d-informatique"),
          autre: token("d-autre"),
        },
        sidebar: {
          DEFAULT: token("sidebar-background"),
          foreground: token("sidebar-foreground"),
          primary: token("sidebar-primary"),
          "primary-foreground": token("sidebar-primary-foreground"),
          accent: token("sidebar-accent"),
          "accent-foreground": token("sidebar-accent-foreground"),
          border: token("sidebar-border"),
          ring: token("sidebar-ring"),
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        // Noms conservés pour ne pas toucher aux composants ; les valeurs
        // suivent désormais la palette froide.
        warm: "var(--shadow-sm)",
        "warm-md": "var(--shadow-md)",
        "warm-lg": "var(--shadow-lg)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        // Entrée de page : fondu seul. Un déplacement (transform) ferait de
        // <main> le repère des éléments en position fixe qu'il contient.
        "page-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        // La colonne est dupliquée : remonter de moitié la ramène à son point
        // de départ, sans à-coup.
        "marquee-up": {
          from: { transform: "translateY(0)" },
          to: { transform: "translateY(-50%)" },
        },
        // Pages du hero : elles montent et redescendent à peine, très lentement.
        "float-slow": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        // Soulignement tracé à la main : le trait se dessine une fois.
        "draw-line": {
          from: { strokeDasharray: "1", strokeDashoffset: "1" },
          to: { strokeDasharray: "1", strokeDashoffset: "0" },
        },
      },
      animation: {
        "page-in": "page-in 0.25s ease-out both",
        // Mur de documents des pages de connexion : défilement lent et continu
        "marquee-up": "marquee-up 50s linear infinite",
        "float-slow": "float-slow 9s ease-in-out infinite",
        "draw-line": "draw-line 0.9s 0.35s cubic-bezier(.65,0,.35,1) both",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.35s ease-out both",
        shimmer: "shimmer 1.6s infinite",
      },
      typography: () => ({
        DEFAULT: {
          css: {
            "--tw-prose-body": "hsl(var(--foreground))",
            "--tw-prose-headings": "hsl(var(--foreground))",
            "--tw-prose-links": "hsl(var(--primary))",
            "--tw-prose-bold": "hsl(var(--foreground))",
            "--tw-prose-bullets": "hsl(var(--border))",
            "--tw-prose-quotes": "hsl(var(--muted-foreground))",
            "--tw-prose-quote-borders": "hsl(var(--primary))",
            "--tw-prose-hr": "hsl(var(--border))",
            maxWidth: "68ch",
          },
        },
      }),
    },
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
} satisfies Config;
