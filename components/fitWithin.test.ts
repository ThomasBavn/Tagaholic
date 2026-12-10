import { fitWithin } from "@/components/fitWithin";

describe("Fitting the sheet music page within the screen", () => {
    it("fills the width when the page is wider than the screen's shape", () => {
        expect(fitWithin({ width: 800, height: 400 }, { width: 1000, height: 250 })).toEqual({
            width: 800,
            height: 200,
        });
    });

    it("fills the height when the page is taller than the screen's shape", () => {
        expect(fitWithin({ width: 800, height: 400 }, { width: 600, height: 1200 })).toEqual({
            width: 200,
            height: 400,
        });
    });

    it("enlarges a small page to fill the screen", () => {
        expect(fitWithin({ width: 800, height: 400 }, { width: 100, height: 50 })).toEqual({
            width: 800,
            height: 400,
        });
    });

    it("has no size until both the screen and the page have one", () => {
        expect(fitWithin({ width: 0, height: 0 }, { width: 100, height: 50 })).toEqual({
            width: 0,
            height: 0,
        });
        expect(fitWithin({ width: 800, height: 400 }, { width: 0, height: 0 })).toEqual({
            width: 0,
            height: 0,
        });
    });
});
