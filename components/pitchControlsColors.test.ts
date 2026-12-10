import { pitchControlsColors } from "@/components/pitchControlsColors";
import { Colors, type ColorScheme } from "@/constants/Colors";
import { contrastRatio } from "@/constants/contrast";

const schemes: ColorScheme[] = ["light", "dark"];

// WCAG AA for the tonic and chevrons, which are small text and icons.
const TEXT = 4.5;
// A held button must look different from the rest of the group at a glance.
const PRESSED_VS_RESTING = 1.3;
// Hairline dividers only need to be visible, not readable.
const DIVIDER = 1.3;

describe.each(schemes)("The Pitch controls in %s mode", (scheme) => {
    const palette = Colors[scheme];
    const colors = pitchControlsColors(palette);

    it("sit on the palette's accent, with the text-on-accent colour on top", () => {
        expect(colors.background).toBe(palette.accent);
        expect(colors.content).toBe(palette.onAccent);
    });

    it("keep the tonic and chevrons readable while a button is held", () => {
        expect(contrastRatio(colors.content, colors.pressed)).toBeGreaterThanOrEqual(TEXT);
    });

    it("show clearly which button is held", () => {
        expect(contrastRatio(colors.pressed, colors.background)).toBeGreaterThanOrEqual(
            PRESSED_VS_RESTING,
        );
    });

    it("separate the three buttons with visible dividers", () => {
        expect(contrastRatio(colors.divider, colors.background)).toBeGreaterThanOrEqual(DIVIDER);
    });
});
