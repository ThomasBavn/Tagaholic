import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddToFolderSheet } from "@/components/AddToFolderSheet";
import { PartChips } from "@/components/PartChips";
import { PitchControls } from "@/components/PitchControls";
import { SheetMusicViewer } from "@/components/SheetMusicViewer";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { IconSymbol } from "@/components/ui/IconSymbol";
import { Colors } from "@/constants/Colors";
import { partsOf, type Part, type Tag } from "@/core";
import { core } from "@/core/app";

/** The Tag page: a stack screen any tab can open with `/tag/<id>`. */
export default function TagScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    // The outcome remembers which id it belongs to, so a new id shows the
    // spinner again without resetting state inside the effect.
    const [outcome, setOutcome] = useState<
        { id: string; tag: Tag } | { id: string; failed: true } | null
    >(null);
    const current = outcome?.id === id ? outcome : null;
    const tag = current && "tag" in current ? current.tag : null;
    const failed = current !== null && "failed" in current;
    const insets = useSafeAreaInsets();
    // Like the outcome, remembers which id it belongs to.
    const [bookmark, setBookmark] = useState<{ id: string; bookmarked: boolean } | null>(null);
    const bookmarked = bookmark?.id === id ? bookmark.bookmarked : null;
    const [filing, setFiling] = useState(false);

    useEffect(() => {
        let active = true;
        core.isBookmarked(Number(id)).then(
            (value) => active && setBookmark({ id, bookmarked: value }),
            (error) => console.error(error),
        );
        return () => {
            active = false;
        };
    }, [id]);

    const toggleBookmark = () => {
        core.toggleBookmark(Number(id)).then(
            (value) => setBookmark({ id, bookmarked: value }),
            (error) => console.error(error),
        );
    };

    // Like the outcome, remembers which id it belongs to.
    const [sung, setSung] = useState<{ id: string; parts: Part[] } | null>(null);
    const sungParts = sung?.id === id ? sung.parts : null;

    useEffect(() => {
        let active = true;
        core.sungParts(Number(id)).then(
            (parts) => active && setSung({ id, parts }),
            (error) => console.error(error),
        );
        return () => {
            active = false;
        };
    }, [id]);

    const toggleSungPart = (part: Part) => {
        core.toggleSungPart(Number(id), part).then(
            (parts) => setSung({ id, parts }),
            (error) => console.error(error),
        );
    };

    useEffect(() => {
        let active = true;
        core.openTag(Number(id)).then(
            (opened) => active && setOutcome({ id, tag: opened }),
            (error) => {
                console.error(error);
                if (active) setOutcome({ id, failed: true });
            },
        );
        return () => {
            active = false;
        };
    }, [id]);

    return (
        <ThemedView style={styles.container}>
            <Stack.Screen
                options={{
                    title: `#${id}`,
                    // Shown once the Tag has opened, so that it is saved on the device first.
                    headerRight: () =>
                        tag && bookmarked !== null ? (
                            <View style={styles.headerButtons}>
                                <AddToFolderButton onPress={() => setFiling(true)} />
                                <BookmarkButton bookmarked={bookmarked} onPress={toggleBookmark} />
                            </View>
                        ) : null,
                }}
            />
            {filing && tag && (
                <AddToFolderSheet tagId={tag.id} onClose={() => setFiling(false)} />
            )}
            {/* The page is landscape, so its content keeps clear of a notch or navigation bar on either side. */}
            <View
                style={[
                    styles.content,
                    { paddingLeft: insets.left, paddingRight: insets.right },
                ]}
            >
                {!tag && !failed && <ActivityIndicator style={styles.status} />}
                {failed && (
                    <ThemedText style={styles.status}>
                        This Tag couldn&apos;t be opened. Please try again.
                    </ThemedText>
                )}
                {tag?.removed && (
                    <ThemedText style={styles.removed}>
                        This Tag is no longer on barbershoptags.com. You&apos;re seeing the copy
                        saved on this device.
                    </ThemedText>
                )}
                {tag && sungParts && (
                    // Shown once the Tag has opened, since Sung Parts are marked on the saved copy.
                    <PartChips
                        label="Sung Parts"
                        role="switch"
                        options={partsOf(tag.parts)}
                        isSelected={(part) => sungParts.includes(part)}
                        onPress={toggleSungPart}
                    />
                )}
                {tag && <SheetMusicViewer sheetMusic={tag.sheetMusic} />}
            </View>
            {tag?.pitch && (
                // Floats in the lower-left corner, over the sheet music, clear of notches,
                // rounded corners and home bars whichever way the phone is turned.
                <View
                    style={[
                        styles.pitch,
                        { bottom: insets.bottom + 16, left: insets.left + 16 },
                    ]}
                >
                    <PitchControls key={id} pitch={tag.pitch} />
                </View>
            )}
        </ThemedView>
    );
}

function AddToFolderButton({ onPress }: { onPress: () => void }) {
    return (
        <Pressable
            onPress={onPress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Add to folder…"
        >
            <IconSymbol name="folder.badge.plus" size={26} color={Colors.light.tint} />
        </Pressable>
    );
}

function BookmarkButton({
    bookmarked,
    onPress,
}: {
    bookmarked: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            hitSlop={8}
            accessibilityRole="switch"
            accessibilityLabel="Bookmark"
            accessibilityState={{ checked: bookmarked }}
        >
            <IconSymbol
                name={bookmarked ? "bookmark.fill" : "bookmark"}
                size={26}
                color={Colors.light.tint}
            />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
    },
    status: {
        padding: 16,
    },
    removed: {
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    pitch: {
        position: "absolute",
    },
    headerButtons: {
        flexDirection: "row",
        alignItems: "center",
        gap: 20,
        paddingRight: 16,
    },
});
