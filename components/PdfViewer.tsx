import { StyleSheet } from "react-native";
import Pdf from "react-native-pdf";

import { usePalette } from "@/hooks/usePalette";

/**
 * Shows a PDF with pinch-zoom and pan, using the phone's native PDF renderer. The renderer
 * draws each page white, so the area around the pages takes the themed background.
 */
export function PdfViewer({ url, onError }: { url: string; onError: () => void }) {
    const palette = usePalette();

    return (
        <Pdf
            source={{ uri: url, cache: true }}
            style={[styles.pdf, { backgroundColor: palette.background }]}
            minScale={1}
            maxScale={5}
            trustAllCerts={false}
            onError={(error) => {
                console.error(error);
                onError();
            }}
        />
    );
}

const styles = StyleSheet.create({
    pdf: {
        flex: 1,
    },
});
