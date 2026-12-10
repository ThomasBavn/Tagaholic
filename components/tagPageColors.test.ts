import { readFileSync } from "fs";
import { join } from "path";

// The Tag page and the components it draws its Pitch controls and sheet music with.
const FILES = [
    "app/tag/[id].tsx",
    "components/PitchControls.tsx",
    "components/PitchButton.tsx",
    "components/pitchControlsColors.ts",
    "components/SheetMusicViewer.tsx",
    "components/PdfViewer.tsx",
    "components/PdfViewer.web.tsx",
];

// Hex, rgb()/rgba() and named colours, and reaching past the palette for one mode's colours.
const FIXED_COLOUR =
    /#[0-9a-f]{3,8}\b|\brgba?\(|["'](?:white|black)["']|Colors\.(?:light|dark)\b/gi;

// The sheet music page stays white in both modes, for legibility.
const ALLOWED = ['const PAGE = "#ffffff";'];

describe("The Tag page", () => {
    it.each(FILES)("takes every colour in %s from the palette", (file) => {
        const source = readFileSync(join(__dirname, "..", file), "utf8");
        const fixed = source
            .split("\n")
            .filter((line) => !ALLOWED.includes(line.trim()))
            .flatMap((line) => line.match(FIXED_COLOUR) ?? []);
        expect(fixed).toEqual([]);
    });
});
