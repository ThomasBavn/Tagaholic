import { readFileSync } from "fs";
import { join } from "path";

import { createCore } from "@/core";
import { createTestPorts } from "@/core/testing";

const fixture = (name: string) =>
    readFileSync(join(__dirname, "fixtures", name), "utf8");

const sheetMusicUrl = (id: number) =>
    `https://www.barbershoptags.com/dbaction.php?action=DownloadFile&dbase=tags&id=${id}&fldname=SheetMusic`;

const DAY = 24 * 60 * 60 * 1000;
const OPENED_AT = Date.UTC(2026, 0, 1);

/** Ports on which the Singer opened Tag 2462, with its sheet music, at OPENED_AT. */
async function portsWithOpenedTag() {
    const ports = createTestPorts();
    ports.clock.set(OPENED_AT);
    ports.tagSource.respondWith(fixture("tag-2462.xml"));
    ports.tagSource.serveFile(sheetMusicUrl(2462), new Uint8Array([1, 2, 3]));
    const tag = await createCore(ports).openTag(2462);
    return { ports, sheetMusicLocation: tag.sheetMusic!.url };
}

describe("A Tag removed from barbershoptags.com", () => {
    it("is not Removed while barbershoptags.com has it", async () => {
        const { ports } = await portsWithOpenedTag();

        const tag = await createCore(ports).openTag(2462);

        expect(tag.removed).toBe(false);
    });

    it("opens from the device, marked Removed, with its sheet music", async () => {
        const { ports } = await portsWithOpenedTag();
        ports.tagSource.respondWith(fixture("search-empty.xml"));

        const tag = await createCore(ports).openTag(2462);

        expect(tag).toMatchObject({ id: 2462, title: "A Million Stars", removed: true });
        expect(ports.fileStore.fileAt(tag.sheetMusic!.url)).toEqual(new Uint8Array([1, 2, 3]));
    });

    it("stays in its Folders and the Repertoire, marked Removed", async () => {
        const { ports } = await portsWithOpenedTag();
        const setup = createCore(ports);
        await setup.toggleBookmark(2462);
        await setup.toggleSungPart(2462, "Bass");
        ports.tagSource.respondWith(fixture("search-empty.xml"));
        await setup.openTag(2462);

        const core = createCore(ports);

        expect(await core.folderTags("bookmarks")).toEqual([
            expect.objectContaining({ id: 2462, removed: true }),
        ]);
        expect(await core.repertoire()).toEqual([
            { tag: expect.objectContaining({ id: 2462, removed: true }), sungParts: ["Bass"] },
        ]);
    });

    it("stays marked Removed when opened offline", async () => {
        const { ports } = await portsWithOpenedTag();
        ports.tagSource.respondWith(fixture("search-empty.xml"));
        await createCore(ports).openTag(2462);
        ports.tagSource.failWith(new TypeError("Network request failed"));

        const tag = await createCore(ports).openTag(2462);

        expect(tag.removed).toBe(true);
    });

    it("is no longer Removed once barbershoptags.com has it again", async () => {
        const { ports } = await portsWithOpenedTag();
        ports.tagSource.respondWith(fixture("search-empty.xml"));
        await createCore(ports).openTag(2462);
        ports.tagSource.respondWith(fixture("tag-2462.xml"));

        const core = createCore(ports);
        const tag = await core.openTag(2462);

        expect(tag.removed).toBe(false);
        expect((await core.folderTags("bookmarks")).length).toBe(0);
        expect((await core.cachedTag(2462))?.tag.removed).toBe(false);
    });

    it("is still cleaned up like any other Tag when in no Folder and with no Sung Parts", async () => {
        const { ports } = await portsWithOpenedTag();
        ports.tagSource.respondWith(fixture("search-empty.xml"));
        await createCore(ports).openTag(2462);
        ports.clock.set(OPENED_AT + 31 * DAY);

        const core = createCore(ports);
        await core.cleanUpCache();

        expect(await core.cachedTag(2462)).toBeNull();
    });
});
