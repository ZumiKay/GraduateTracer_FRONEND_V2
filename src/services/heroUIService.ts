import { heroui } from "@heroui/react";

/**
 * Dark theme for HeroUI components (cards, modals, inputs, tabs, tables).
 *
 * HeroUI's default dark theme uses pure black and neutral zinc, while the
 * app's own pages use Tailwind's blue-gray `gray` scale (page gray-900,
 * cards gray-800). Without this, HeroUI parts showed up as black strips and
 * near-black cards next to blue-gray ones. These values are Tailwind v4's
 * gray scale, so both match.
 */
const gray = {
  50: "#f9fafb",
  100: "#f3f4f6",
  200: "#e5e7eb",
  300: "#d1d5dc",
  400: "#99a1af",
  500: "#6a7282",
  600: "#4a5565",
  700: "#364153",
  800: "#1e2939",
  900: "#101828",
};

export default heroui({
  themes: {
    dark: {
      colors: {
        background: gray[900],
        foreground: gray[100],
        content1: { DEFAULT: gray[800], foreground: gray[100] },
        content2: { DEFAULT: gray[700], foreground: gray[100] },
        content3: { DEFAULT: gray[600], foreground: gray[100] },
        content4: { DEFAULT: gray[500], foreground: gray[50] },
        // Inputs, chips and neutral buttons. default-100 (input fill) sits a
        // step above the gray-800 cards so fields stay visible on them.
        default: {
          50: "#18212f",
          100: "#283447",
          200: gray[700],
          300: gray[600],
          400: gray[500],
          500: gray[400],
          600: gray[300],
          700: gray[200],
          800: gray[100],
          900: gray[50],
          DEFAULT: gray[700],
          foreground: gray[50],
        },
      },
    },
  },
}) as never;
