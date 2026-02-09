import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      animation: {
        "text-gradient": "text-gradient 1.3s linear infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      keyframes: {
        "text-gradient": {
          to: {
            backgroundPosition: "200% center",
          },
        },
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
      },
      backgroundImage: {
        gradient: "linear-gradient(90deg, hsl(236 84% 57%), hsl(195 99% 55%))",
        "gradient-ocean": "var(--gradient-ocean)",
        "sidebar-gradient": "var(--sidebar-gradient)",
        "fade-gradient": "var(--fade-gradient)",
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        
        foreground: "hsl(var(--foreground))",
        gradientSurface: "hsl(var(--gradient-surface))",
        text: "hsl(var(--text))",
        warning: "hsl(var(--warning))",
        brandPurple: "hsl(var(--brand-purple))",
        brandBlue: "hsl(var(--brand-blue))",
        brandGreen: "hsl(var(--brand-green))",
        brandPink: "hsl(var(--brand-pink))",
        lightBrandPurple: "hsl(var(--light-brand-purple))",
        lightBrandBlue: "hsl(var(--light-brand-blue))",
        lightBrandGreen: "hsl(var(--light-brand-green))",
        lightBrandPink: "hsl(var(--light-brand-pink))",
        graySecondary: "hsl(var(--gray-secondary))",
        brand: {
          primary: "hsl(var(--brand-primary))",
          secondary: "hsl(var(--brand-secondary))",
          tertiary: "hsl(var(--brand-tertiary))",
        },
        background: {
          DEFAULT: "hsl(var(--background))",
          first: "hsl(var(--background-first))",
          second: "hsl(var(--background-second))",
          active: "hsla(var(--background-active))",
          hover: "hsla(var(--background-hover))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          lighter: "hsl(var(--primary-lighter))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        success: "hsl(var(--success))",
        error: "hsl(var(--error))",
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        gray: {
          "50": "hsl(var(--gray-50))",
          "100": "hsl(var(--gray-100))",
          "200": "hsl(var(--gray-200))",
          "300": "hsl(var(--gray-300))",
          "400": "hsl(var(--gray-400))",
          "500": "hsl(var(--gray-500))",
          "700": "hsl(var(--gray-700))",
          "900": "hsl(var(--gray-900))",
          secondary: "hsl(var(--gray-secondary))",
        },
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
        automation: {
          node: {
            border: {
              from: "hsl(var(--automation-node-border-from))",
              to: "hsl(var(--automation-node-border-to))",
            },
          },
          trigger: {
            bg: "hsl(var(--automation-trigger-bg))",
            border: "hsl(var(--automation-trigger-border))",
            text: "hsl(var(--automation-trigger-text))",
          },
          action: {
            bg: "hsl(var(--automation-action-bg))",
            border: "hsl(var(--automation-action-border))",
            text: "hsl(var(--automation-action-text))",
          },
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        logsBackground: "hsl(var(--logs-background))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        "soft-1": "0px 1px 3px 0px #1018281A",
        "soft-2": "0px 1px 2px -1px #0000001A",
        custom: "0 4px 20px #3541ED1B",
      },
      container: {
        center: true,
        padding: "2rem",
        screens: {
          sm: "100%",
          md: "100%",
          lg: "100%",
          xl: "1400px",
          "2xl": "1400px",
        },
      },
    },
  },
  plugins: [
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("tailwindcss-animate"),
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("tailwind-scrollbar"),
  ],
} satisfies Config;

