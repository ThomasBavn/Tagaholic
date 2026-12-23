import { StyleSheet } from "react-native";
import Pdf from "react-native-pdf";

/** react-native-pdf's `fitPolicy` for fitting each page to the view's width (1 = height, 2 = both). */
const FIT_WIDTH = 0;

/**
 * Shows a PDF with pinch-zoom and pan, using the phone's native PDF renderer.
 *
 * Pages are fitted to the viewer's width and stacked vertically, because the Tag page is
 * landscape and sheet music is usually portrait: fitting the whole page would make it tiny.
 * Zoom is relative to that fitted width, so 1x is "as wide as the viewer".
 */
export function PdfViewer({ url, onError }: { url: string; onError: () => void }) {
    return (
        <Pdf
            source={{ uri: url, cache: true }}
            style={styles.pdf}
            fitPolicy={FIT_WIDTH}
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
        backgroundColor: "#fff",
    },
});
