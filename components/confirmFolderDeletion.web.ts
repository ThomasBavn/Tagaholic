import { DELETE_FOLDER_MESSAGE } from "./confirmFolderDeletion";

/** Asks the Singer to confirm deleting a Folder, with the browser's own confirm dialog. */
export function confirmFolderDeletion(folderName: string): Promise<boolean> {
    return Promise.resolve(window.confirm(`Delete "${folderName}"?\n\n${DELETE_FOLDER_MESSAGE}`));
}
