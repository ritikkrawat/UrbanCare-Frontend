import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/*
 * tailwind-merge has to know the theme's own names, or it mistakes them for something else and
 * drops a class: `text-chip` (a font size) would be read as a text colour and removed by a later
 * `text-ink-muted`. (Colour names must never repeat a size name: see `circle` in tailwind.config.js.)
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["label", "chip", "body"] }],
      rounded: [{ rounded: ["glass"] }],
    },
  },
});

/** Merge class names, letting later Tailwind classes override earlier ones (shadcn/ui). */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
