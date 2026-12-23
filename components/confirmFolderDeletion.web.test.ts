import { confirmFolderDeletion as confirmOnWeb } from "./confirmFolderDeletion.web";

const MESSAGE = "Its Tags stay in your other Folders and keep their Sung Parts.";

describe("confirming a Folder deletion on the web", () => {
    // The test environment has no browser dialogs, so window.confirm is stood in for.
    const confirm = jest.fn<boolean, [message?: string]>();

    beforeEach(() => {
        confirm.mockReset();
        window.confirm = confirm;
    });

    it("names the Folder and says its Tags keep their Sung Parts", async () => {
        confirm.mockReturnValue(false);

        await confirmOnWeb("Retreat");

        expect(confirm).toHaveBeenCalledWith(`Delete "Retreat"?\n\n${MESSAGE}`);
    });

    it("confirms when the Singer presses OK", async () => {
        confirm.mockReturnValue(true);

        await expect(confirmOnWeb("Retreat")).resolves.toBe(true);
    });

    it("declines when the Singer presses Cancel", async () => {
        confirm.mockReturnValue(false);

        await expect(confirmOnWeb("Retreat")).resolves.toBe(false);
    });
});
