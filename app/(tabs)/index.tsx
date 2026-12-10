import { Link, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    StyleSheet,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { formatKey } from "@/components/formatKey";
import { SearchOptions } from "@/components/SearchOptions";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { IconSymbol } from "@/components/ui/IconSymbol";
import {
    hasNextPage,
    type PartCount,
    type SearchHit,
    type SearchOrder,
    type SearchRequest,
} from "@/core";
import { core } from "@/core/app";
import { usePalette } from "@/hooks/usePalette";

function TagRow({ tag }: { tag: SearchHit }) {
    const palette = usePalette();
    return (
        <Link href={{ pathname: "/tag/[id]", params: { id: tag.id } }} asChild>
            <Pressable
                style={[styles.row, { borderBottomColor: palette.border }]}
                accessibilityRole="link"
            >
                <View style={styles.rowText}>
                    <ThemedText type="defaultSemiBold">{tag.title}</ThemedText>
                    <ThemedText style={{ color: palette.mutedText }}>
                        {formatKey(tag.key)} · {tag.parts} parts · ★ {tag.rating.toFixed(1)}
                    </ThemedText>
                </View>
                {tag.inRepertoire && (
                    <View accessible accessibilityLabel="In Repertoire">
                        <IconSymbol name="music.note.list" size={22} color={palette.accent} />
                    </View>
                )}
                {tag.bookmarked && (
                    <View accessible accessibilityLabel="Bookmarked">
                        <IconSymbol name="bookmark.fill" size={22} color={palette.accent} />
                    </View>
                )}
            </Pressable>
        </Link>
    );
}

type Status = "idle" | "searching" | "failed" | "loadingMore" | "moreFailed" | "done";

export default function SearchScreen() {
    const palette = usePalette();
    const [text, setText] = useState("");
    const [parts, setParts] = useState<PartCount>(4);
    const [sortBy, setSortBy] = useState<SearchOrder>("rating");
    /** The text of the search whose results are shown. */
    const [query, setQuery] = useState<string | null>(null);
    const [tags, setTags] = useState<SearchHit[]>([]);
    const [available, setAvailable] = useState(0);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [status, setStatus] = useState<Status>("idle");
    /** Identifies the latest search, so that answers to older ones are ignored. */
    const latest = useRef(0);

    // The Singer may change Bookmarks and Sung Parts on a Tag page, so refresh the marks on coming back.
    const shown = useRef(tags);
    useEffect(() => {
        shown.current = tags;
    }, [tags]);
    useFocusEffect(
        useCallback(() => {
            let active = true;
            const before = shown.current;
            if (before.length === 0) return;
            core.markStatus(before).then(
                (marked) => {
                    // Skip if a search replaced the results meanwhile.
                    if (active && shown.current === before) setTags(marked);
                },
                (error) => console.error(error),
            );
            return () => {
                active = false;
            };
        }, []),
    );

    const runSearch = async (request: SearchRequest & { page: number }) => {
        const id = ++latest.current;
        const first = request.page === 1;
        setStatus(first ? "searching" : "loadingMore");
        try {
            const result = await core.search(request);
            if (id !== latest.current) return;
            setTags((shown) => {
                if (first) return result.tags;
                const seen = new Set(shown.map((tag) => tag.id));
                return [...shown, ...result.tags.filter((tag) => !seen.has(tag.id))];
            });
            setAvailable(result.available);
            setPage(request.page);
            setHasMore(hasNextPage(request.page, result));
            setStatus("done");
        } catch (error) {
            if (id !== latest.current) return;
            console.error(error);
            setStatus(first ? "failed" : "moreFailed");
        }
    };

    /**
     * Starts a new search from page 1 with the typed text. When an option changes and the
     * box has been cleared, it searches the shown query again.
     */
    const search = (options: { parts?: PartCount; sortBy?: SearchOrder } = {}) => {
        const optionChanged = options.parts !== undefined || options.sortBy !== undefined;
        const searchText = text.trim() || (optionChanged ? query : null);
        if (!searchText) return;
        setText(searchText);
        setQuery(searchText);
        setTags([]);
        void runSearch({
            text: searchText,
            parts: options.parts ?? parts,
            sortBy: options.sortBy ?? sortBy,
            page: 1,
        });
    };

    const changeParts = (value: PartCount) => {
        setParts(value);
        search({ parts: value });
    };

    const changeSortBy = (value: SearchOrder) => {
        setSortBy(value);
        search({ sortBy: value });
    };

    const loadNextPage = () => {
        if (query === null) return;
        void runSearch({ text: query, parts, sortBy, page: page + 1 });
    };

    const onEndReached = () => {
        if (hasMore && status === "done") loadNextPage();
    };

    const showList = status === "done" || status === "loadingMore" || status === "moreFailed";

    return (
        <ThemedView style={styles.container}>
            <SafeAreaView style={styles.container}>
                <View style={styles.searchBar}>
                    <TextInput
                        style={[
                            styles.input,
                            {
                                color: palette.text,
                                backgroundColor: palette.surface,
                                borderColor: palette.border,
                            },
                        ]}
                        placeholder="Title or lyrics"
                        placeholderTextColor={palette.mutedText}
                        selectionColor={palette.accent}
                        cursorColor={palette.accent}
                        value={text}
                        onChangeText={setText}
                        onSubmitEditing={() => search()}
                        returnKeyType="search"
                        autoCorrect={false}
                    />
                    <Pressable
                        style={[styles.button, { backgroundColor: palette.accent }]}
                        onPress={() => search()}
                        accessibilityRole="button"
                    >
                        <ThemedText style={{ color: palette.onAccent }}>Search</ThemedText>
                    </Pressable>
                </View>
                <SearchOptions
                    parts={parts}
                    sortBy={sortBy}
                    onChangeParts={changeParts}
                    onChangeSortBy={changeSortBy}
                />

                {status === "searching" && <ActivityIndicator style={styles.status} color={palette.accent} />}
                {status === "failed" && (
                    <View style={styles.status}>
                        <ThemedText type="defaultSemiBold">
                            Can&apos;t reach barbershoptags.com
                        </ThemedText>
                        <ThemedText style={{ color: palette.mutedText }}>
                            You may be offline, or the site may be down. Check your connection
                            and try again.
                        </ThemedText>
                    </View>
                )}
                {showList && (
                    <FlatList
                        data={tags}
                        keyExtractor={(tag) => String(tag.id)}
                        renderItem={({ item }) => <TagRow tag={item} />}
                        onEndReached={onEndReached}
                        onEndReachedThreshold={0.5}
                        ListHeaderComponent={
                            available > 0 ? (
                                <ThemedText style={[styles.count, { color: palette.mutedText }]}>
                                    {available === 1 ? "1 Tag found" : `${available} Tags found`}
                                </ThemedText>
                            ) : undefined
                        }
                        ListEmptyComponent={
                            <View style={styles.status}>
                                <ThemedText type="defaultSemiBold">No Tags found</ThemedText>
                                <ThemedText style={{ color: palette.mutedText }}>
                                    {parts === "any"
                                        ? `Nothing matches “${query}”. Try other words.`
                                        : `No ${parts}-part Tags match “${query}”. Try other words or another number of parts.`}
                                </ThemedText>
                            </View>
                        }
                        ListFooterComponent={
                            status === "loadingMore" ? (
                                <ActivityIndicator style={styles.status} color={palette.accent} />
                            ) : status === "moreFailed" ? (
                                <Pressable
                                    style={styles.status}
                                    onPress={loadNextPage}
                                    accessibilityRole="button"
                                >
                                    <ThemedText style={{ color: palette.accent }}>
                                        Couldn&apos;t load more Tags. Tap to try again.
                                    </ThemedText>
                                </Pressable>
                            ) : undefined
                        }
                    />
                )}
            </SafeAreaView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    searchBar: {
        flexDirection: "row",
        gap: 8,
        padding: 16,
    },
    input: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        fontSize: 16,
    },
    button: {
        borderRadius: 8,
        paddingHorizontal: 16,
        justifyContent: "center",
    },
    status: {
        gap: 4,
        padding: 16,
    },
    count: {
        paddingHorizontal: 16,
        paddingBottom: 8,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    rowText: {
        flex: 1,
    },
});
