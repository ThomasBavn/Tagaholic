import { Alert } from "react-native";

export const DELETE_FOLDER_MESSAGE = "Its Tags stay in your other Folders and keep their Sung Parts.";

/**
 * Asks the Singer to confirm deleting a Folder, with the phone's own alert.
 * Resolves true only when they press Delete. The web build uses confirmFolderDeletion.web.ts,
 * because React Native Web's Alert ignores buttons and shows nothing.
 */
export function confirmFolderDeletion(folderName: string): Promise<boolean> {
    return new Promise((resolve) => {
        Alert.alert(
            `Delete "${folderName}"?`,
            DELETE_FOLDER_MESSAGE,
            [
                { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
                { text: "Delete", style: "destructive", onPress: () => resolve(true) },
            ],
            { onDismiss: () => resolve(false) },
        );
    });
}
