/**
 * Switches, radios and checkboxes must tell assistive technology on web whether they are on (#42).
 * These tests render the shared controls through React Native Web, as the web build does, and read
 * the HTML a screen reader would get.
 */
import type { ReactElement } from "react";

import { PartChips } from "@/components/PartChips";
import { SearchOptions } from "@/components/SearchOptions";

jest.mock("react-native", () => jest.requireActual("react-native-web"));
// The palette module reads React Navigation's themes, whose package loads native-only views.
jest.mock("expo-router/react-navigation", () => ({ DarkTheme: {}, DefaultTheme: {} }));

// react-dom ships no type declarations of its own, so say the one function used here.
const { renderToStaticMarkup } = jest.requireActual<{
    renderToStaticMarkup: (element: ReactElement) => string;
}>("react-dom/server");

/** The aria-checked value of the element labelled `label`, or null if it has none. */
function ariaCheckedOf(html: string, label: string): string | null {
    const element = html.match(new RegExp(`<[^>]*aria-label="${label}"[^>]*>`))?.[0];
    if (!element) throw new Error(`No element labelled ${label} in ${html}`);
    return element.match(/aria-checked="(\w+)"/)?.[1] ?? null;
}

describe("on web", () => {
    test("Sung Part toggles say which Parts are sung", () => {
        const html = renderToStaticMarkup(
            <PartChips
                label="Sung Parts"
                role="switch"
                options={["Tenor", "Lead", "Baritone", "Bass"]}
                isSelected={(part) => part === "Lead"}
                onPress={() => {}}
            />,
        );

        expect(ariaCheckedOf(html, "Tenor")).toBe("false");
        expect(ariaCheckedOf(html, "Lead")).toBe("true");
        expect(html).toContain('role="switch"');
    });

    test("search option radios say which option is chosen", () => {
        const html = renderToStaticMarkup(
            <SearchOptions
                parts={5}
                sortBy="downloads"
                onChangeParts={() => {}}
                onChangeSortBy={() => {}}
            />,
        );

        expect(ariaCheckedOf(html, "4")).toBe("false");
        expect(ariaCheckedOf(html, "5")).toBe("true");
        expect(ariaCheckedOf(html, "Rating")).toBe("false");
        expect(ariaCheckedOf(html, "Downloads")).toBe("true");
        expect(html).toContain('role="radio"');
    });
});
