import { type Colors } from "@/constants/Colors";
import { hexToRgb } from "@/constants/contrast";

type Palette = (typeof Colors)["light"] | (typeof Colors)["dark"];

/** `from` moved `amount` (0–1) of the way towards `to`, as a `#rrggbb` colour. */
function mix(from: string, to: string, amount: number): string {
    const a = hexToRgb(from);
    const b = hexToRgb(to);
    return `#${a
        .map((channel, i) => Math.round(channel + (b[i] - channel) * amount))
        .map((channel) => channel.toString(16).padStart(2, "0"))
        .join("")}`;
}

/**
 * The colours of the Pitch controls (▼ / Pitch / ▲), from the palette: the group sits on the
 * accent with the text-on-accent colour on top. A held button moves towards the text colour,
 * which darkens the accent in light mode and lightens it in dark mode, so the text-on-accent
 * colour stays readable on it. The button colours are opaque, so the sheet music never shows through.
 */
export function pitchControlsColors(palette: Palette) {
    return {
        background: palette.accent,
        content: palette.onAccent,
        pressed: mix(palette.accent, palette.text, 0.5),
        divider: mix(palette.accent, palette.onAccent, 0.4),
        /** Lifts the group off the sheet music it floats over. */
        shadow: palette.scrim,
    };
}
