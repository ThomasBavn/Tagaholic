import { Zoomable } from "@likashefqet/react-native-image-zoom";
import { useCallback, useEffect, useState } from "react";
import { Image, StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { fitWithin, type Size } from "@/components/fitWithin";
import { PdfViewer } from "@/components/PdfViewer";
import { ThemedText } from "@/components/ThemedText";
import type { SheetMusic } from "@/core";
import { usePalette } from "@/hooks/usePalette";

/**
 * Sheet music is printed black on white, and many scans are transparent where the paper was,
 * so the page itself stays white in dark mode too. It is the one fixed colour on the Tag page.
 */
const PAGE = "#ffffff";

/**
 * Shows a Tag's sheet music, image or PDF, with pinch-zoom and pan. The page is white in both
 * modes, framed by the themed background.
 */
export function SheetMusicViewer({ sheetMusic }: { sheetMusic: SheetMusic | null }) {
    const [failed, setFailed] = useState(false);
    const fail = useCallback(() => setFailed(true), []);
    const palette = usePalette();

    if (!sheetMusic) {
        return (
            <Message>barbershoptags.com has no sheet music for this Tag.</Message>
        );
    }
    if (failed) {
        return <Message>{"The sheet music couldn't be loaded. Please try again."}</Message>;
    }

    return (
        <View style={[styles.viewer, { backgroundColor: palette.background }]}>
            {sheetMusic.format === "pdf" ? (
                <PdfViewer url={sheetMusic.url} onError={fail} />
            ) : (
                <ImageSheetMusic url={sheetMusic.url} onError={fail} />
            )}
        </View>
    );
}

/**
 * An image of sheet music on a white page just the size of the image, so the themed
 * background shows around it rather than a white block. The whole viewer takes the pinch and
 * pan, and the page zooms with the music.
 */
function ImageSheetMusic({ url, onError }: { url: string; onError: () => void }) {
    const [frame, setFrame] = useState<Size>({ width: 0, height: 0 });
    // Remembers which url it belongs to, so a new url doesn't take the old image's shape.
    const [image, setImage] = useState<{ url: string; size: Size } | null>(null);
    const page = fitWithin(frame, image?.url === url ? image.size : { width: 0, height: 0 });

    useEffect(() => {
        let active = true;
        Image.getSize(
            url,
            (width, height) => {
                if (active) setImage({ url, size: { width, height } });
            },
            () => {
                if (active) onError();
            },
        );
        return () => {
            active = false;
        };
    }, [url, onError]);

    return (
        <Zoomable
            minScale={1}
            maxScale={5}
            doubleTapScale={2.5}
            isDoubleTapEnabled
            style={styles.zoomable}
            onLayout={(event: LayoutChangeEvent) => {
                const { width, height } = event.nativeEvent.layout;
                setFrame({ width, height });
            }}
        >
            <Image
                source={{ uri: url }}
                resizeMode="contain"
                style={[styles.page, page]}
                onError={onError}
                accessibilityLabel="Sheet music"
            />
        </Zoomable>
    );
}

function Message({ children }: { children: string }) {
    const palette = usePalette();

    return (
        <View style={styles.message}>
            <ThemedText style={[styles.messageText, { color: palette.mutedText }]}>
                {children}
            </ThemedText>
        </View>
    );
}

const styles = StyleSheet.create({
    viewer: {
        flex: 1,
        overflow: "hidden",
    },
    zoomable: {
        alignItems: "center",
        justifyContent: "center",
    },
    page: {
        backgroundColor: PAGE,
    },
    message: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
    },
    messageText: {
        textAlign: "center",
    },
});
