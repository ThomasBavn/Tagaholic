import { readFileSync } from "fs";
import { join } from "path";

// The Search tab must take every colour from the app palette, so it follows light and dark mode.
const SEARCH_TAB_FILES = ["app/(tabs)/index.tsx", "components/SearchOptions.tsx"];

// Hex colours, rgb()/hsl() colours, the light palette used directly, and named colours in styles.
const FIXED_COLOUR =
    /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(|Colors\.(?:light|dark)\b|(?:color|Color)\s*[:=]\s*["'](?:white|black|gr[ae]y)["']/i;

describe.each(SEARCH_TAB_FILES)("%s", (file) => {
    it("uses no fixed colour values", () => {
        const source = readFileSync(join(__dirname, "..", file), "utf8");
        const fixed = source.split("\n").filter((line) => FIXED_COLOUR.test(line));
        expect(fixed).toEqual([]);
    });
});
