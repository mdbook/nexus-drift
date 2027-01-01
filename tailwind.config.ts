import type { Config } from "tailwindcss";
import { LANDSCAPE_PHONE_QUERY, PHONE_QUERY, SHORT_PHONE_QUERY } from "./src/lib/landscapeQuery";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // `phone:` styles the tabbed phone layout, `land:` a phone held sideways. As screens they sort after
      // `sm:` to `2xl:`, so they win at the same width, and `land:` and `short:` win over `phone:`.
      // Trade-off: with raw screens Tailwind does not generate `max-*:` / `min-[...]:` variants.
      screens: {
        phone: { raw: PHONE_QUERY },
        land: { raw: LANDSCAPE_PHONE_QUERY },
        short: { raw: SHORT_PHONE_QUERY },
        // A touch screen: every pressable thing grows to the 44 px minimum. Listed last so it wins at any width.
        coarse: { raw: "(pointer: coarse)" },
      },
      boxShadow: {
        hud: "0 24px 80px rgba(0, 0, 0, 0.38)",
      },
    },
  },
  plugins: [],
} satisfies Config;
