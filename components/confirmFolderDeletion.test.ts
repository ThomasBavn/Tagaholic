import { Alert, type AlertButton } from "react-native";

import { confirmFolderDeletion as confirmOnPhone } from "./confirmFolderDeletion";

const MESSAGE = "Its Tags stay in your other Folders and keep their Sung Parts.";

describe("confirming a Folder deletion on the phone", () => {
    let alert: jest.SpyInstance;

    beforeEach(() => {
        alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    });

    afterEach(() => alert.mockRestore());

    const shown = () => {
        const [title, message, buttons, options] = alert.mock.calls[0];
        return { title, message, buttons: buttons as AlertButton[], options };
    };
    const press = (label: string) => shown().buttons.find((b) => b.text === label)?.onPress?.();

    it("names the Folder and says its Tags keep their Sung Parts", () => {
        void confirmOnPhone("Retreat");

        expect(shown().title).toBe('Delete "Retreat"?');
        expect(shown().message).toBe(MESSAGE);
    });

    it("confirms when the Singer presses Delete", async () => {
        const answer = confirmOnPhone("Retreat");
        press("Delete");

        await expect(answer).resolves.toBe(true);
    });

    it("declines when the Singer presses Cancel", async () => {
        const answer = confirmOnPhone("Retreat");
        press("Cancel");

        await expect(answer).resolves.toBe(false);
    });

    it("declines when the Singer dismisses the alert", async () => {
        const answer = confirmOnPhone("Retreat");
        shown().options.onDismiss();

        await expect(answer).resolves.toBe(false);
    });
});
