import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./types/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#714B67",
          primaryHover: "#5C3D55",
          accent: "#017E84",
          background: "#F3F3F3",
          surface: "#FFFFFF",
          text: "#1C1C1C",
          muted: "#6B7280",
          success: "#16A34A",
          error: "#DC2626",
          warning: "#D97706",
          line: "#D1D5DB",
          rowAlt: "#F9FAFB",
          rowHover: "#F3E8F0"
        }
      },
      boxShadow: {
        card: "0 18px 40px rgba(28, 28, 28, 0.08)",
        glass: "0 12px 30px rgba(113, 75, 103, 0.12)",
        floating: "0 24px 60px rgba(28, 28, 28, 0.14)"
      },
      fontSize: {
        "heading-xl": ["24px", { lineHeight: "32px", fontWeight: "700" }],
        "heading-lg": ["20px", { lineHeight: "28px", fontWeight: "600" }],
        "heading-md": ["16px", { lineHeight: "24px", fontWeight: "600" }],
        body: ["14px", { lineHeight: "22px", fontWeight: "400" }],
        caption: ["12px", { lineHeight: "18px", fontWeight: "400" }]
      },
      borderRadius: {
        card: "8px",
        control: "6px",
        modal: "12px"
      },
      animation: {
        shimmer: "shimmer 1.8s linear infinite",
        pulseSoft: "pulseSoft 1.4s ease-in-out 2",
        slideUpFade: "slideUpFade 0.28s ease-out",
        toastIn: "toastIn 0.2s ease-out",
        floatSoft: "floatSoft 8s ease-in-out infinite",
        fadeInScale: "fadeInScale 0.22s ease-out"
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" }
        },
        pulseSoft: {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(217, 119, 6, 0)" },
          "50%": { boxShadow: "0 0 0 6px rgba(217, 119, 6, 0.18)" }
        },
        slideUpFade: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        toastIn: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        floatSoft: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" }
        },
        fadeInScale: {
          "0%": { opacity: "0", transform: "translateY(8px) scale(0.98)" },
          "100%": { opacity: "1", transform: "translateY(0px) scale(1)" }
        }
      }
    }
  },
  plugins: []
};

export default config;
