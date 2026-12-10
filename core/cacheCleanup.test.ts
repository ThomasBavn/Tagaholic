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

describe("Cleaning up the cache when the app starts", () => {
    it("removes a Tag in no Folder and with no Sung Parts opened just over 30 days ago, with its sheet music", async () => {
        const { ports, sheetMusicLocation } = await portsWithOpenedTag();
        ports.clock.set(OPENED_AT + 30 * DAY + 1);

        const core = createCore(ports);
        await core.cleanUpCache();

        expect(await core.cachedTag(2462)).toBeNull();
        expect(ports.fileStore.fileAt(sheetMusicLocation)).toBeNull();
    });

    it("keeps a Tag opened exactly 30 days ago", async () => {
        const { ports, sheetMusicLocation } = await portsWithOpenedTag();
        ports.clock.set(OPENED_AT + 30 * DAY);

        const core = createCore(ports);
        await core.cleanUpCache();

        expect(await core.cachedTag(2462)).not.toBeNull();
        expect(ports.fileStore.fileAt(sheetMusicLocation)).toEqual(new Uint8Array([1, 2, 3]));
    });

    it("keeps a Tag opened again since, counting 30 days from the last opening", async () => {
        const { ports } = await portsWithOpenedTag();
        ports.clock.set(OPENED_AT + 20 * DAY);
        await createCore(ports).openTag(2462);
        ports.clock.set(OPENED_AT + 40 * DAY);

        const core = createCore(ports);
        await core.cleanUpCache();

        expect(await core.cachedTag(2462)).not.toBeNull();
    });

    it("keeps a Bookmarked Tag however old it is", async () => {
        const { ports, sheetMusicLocation } = await portsWithOpenedTag();
        await createCore(ports).toggleBookmark(2462);
        ports.clock.set(OPENED_AT + 3650 * DAY);

        const core = createCore(ports);
        await core.cleanUpCache();

        expect(await core.cachedTag(2462)).not.toBeNull();
        expect(ports.fileStore.fileAt(sheetMusicLocation)).toEqual(new Uint8Array([1, 2, 3]));
        expect((await core.folderTags("bookmarks")).map((tag) => tag.id)).toEqual([2462]);
    });

    it("keeps a Tag in one of the Singer's own Folders however old it is", async () => {
        const { ports } = await portsWithOpenedTag();
        const setup = createCore(ports);
        const folderId = await setup.createFolder("Afterglows");
        await setup.addToFolder(folderId, 2462);
        ports.clock.set(OPENED_AT + 3650 * DAY);

        const core = createCore(ports);
        await core.cleanUpCache();

        expect((await core.folderTags(folderId)).map((tag) => tag.id)).toEqual([2462]);
    });

    it("keeps a Tag in the Repertoire however old it is", async () => {
        const { ports } = await portsWithOpenedTag();
        await createCore(ports).toggleSungPart(2462, "Lead");
        ports.clock.set(OPENED_AT + 3650 * DAY);

        const core = createCore(ports);
        await core.cleanUpCache();

        expect((await core.repertoire()).map((entry) => entry.tag.id)).toEqual([2462]);
    });

    it("removes a Tag once it has left every Folder and the Repertoire", async () => {
        const { ports } = await portsWithOpenedTag();
        const setup = createCore(ports);
        await setup.toggleBookmark(2462);
        await setup.toggleSungPart(2462, "Lead");
        await setup.toggleBookmark(2462);
        await setup.toggleSungPart(2462, "Lead");
        ports.clock.set(OPENED_AT + 31 * DAY);

        const core = createCore(ports);
        await core.cleanUpCache();

        expect(await core.cachedTag(2462)).toBeNull();
    });

    it("removes only the Tags due for removal", async () => {
        const { ports } = await portsWithOpenedTag();
        ports.clock.set(OPENED_AT + 10 * DAY);
        ports.tagSource.respondWith(fixture("tag-1786.xml"));
        await createCore(ports).openTag(1786);
        ports.clock.set(OPENED_AT + 35 * DAY);

        const core = createCore(ports);
        await core.cleanUpCache();

        expect(await core.cachedTag(2462)).toBeNull();
        expect(await core.cachedTag(1786)).not.toBeNull();
    });

    it("can open a removed Tag again from barbershoptags.com", async () => {
        const { ports } = await portsWithOpenedTag();
        ports.clock.set(OPENED_AT + 31 * DAY);
        await createCore(ports).cleanUpCache();

        const core = createCore(ports);
        const tag = await core.openTag(2462);
        await core.cleanUpCache();

        expect(tag.title).toBe("A Million Stars");
        expect(await core.cachedTag(2462)).not.toBeNull();
    });
});
