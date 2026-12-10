import type { Clock, FileStore, Store, TagSource } from "./ports";
import type { SheetMusic, Tag } from "./tagXml";

/** A Tag cached on the device when it was opened. */
export interface CachedTag {
    /** The Tag as barbershoptags.com last gave it, with its sheet music's barbershoptags.com URL. */
    tag: Tag;
    /** When the Singer last opened the Tag, in milliseconds since the epoch. */
    lastOpenedAt: number;
}

/** A cached Tag as it is kept in the Store. */
interface StoredTag extends CachedTag {
    /** The file store key of its cached sheet music. Missing in Tags cached before sheet music was. */
    sheetMusicFile?: string | null;
}

const storeKey = (id: number) => `tag:${id}`;
/** The ids of every cached Tag, since the Store can't list its keys. */
const IDS_KEY = "tagCache:ids";

/** The Tags the Singer has opened, cached on the device with their sheet music. */
export class TagCache {
    /**
     * Changes wait for the one before, so that cleaning up when the app starts can't remove a
     * Tag the Singer is opening, or lose it from the list of cached Tags.
     */
    private changes: Promise<unknown> = Promise.resolve();

    constructor(
        private readonly store: Store,
        private readonly fileStore: FileStore,
        private readonly tagSource: TagSource,
        private readonly clock: Clock,
    ) {}

    async get(id: number): Promise<CachedTag | null> {
        const stored = await this.read(id);
        return stored && { tag: stored.tag, lastOpenedAt: stored.lastOpenedAt };
    }

    /**
     * Caches a Tag fresh from barbershoptags.com, downloading its sheet music again so that
     * changes reach the device. Returns the Tag with its sheet music shown from the device when it can be.
     */
    refresh(tag: Tag): Promise<Tag> {
        return this.change(() => this.applyRefresh(tag));
    }

    private async applyRefresh(tag: Tag): Promise<Tag> {
        const stored = await this.read(tag.id);
        const oldFile = stored?.sheetMusicFile ?? null;
        let file: string | null = null;

        if (tag.sheetMusic) {
            file = await this.download(tag.id, tag.sheetMusic);
            // Keep the old copy when the new one can't be had, unless it is in a different format.
            if (file === null && stored?.tag.sheetMusic?.format === tag.sheetMusic.format) {
                file = oldFile;
            }
        }
        if (oldFile !== null && oldFile !== file) {
            await this.removeFile(oldFile);
        }

        await this.write({ tag, lastOpenedAt: this.clock.now(), sheetMusicFile: file });
        return this.withCachedSheetMusic(tag, file);
    }

    /**
     * Opens a cached Tag without barbershoptags.com, or returns null when it was never cached.
     * Given `removed`, first marks it as no longer on barbershoptags.com.
     */
    reopen(id: number, { removed = false }: { removed?: boolean } = {}): Promise<Tag | null> {
        return this.change(async () => {
            const stored = await this.read(id);
            if (!stored) return null;
            const tag = removed ? { ...stored.tag, removed: true } : stored.tag;
            await this.write({ ...stored, tag, lastOpenedAt: this.clock.now() });
            return this.withCachedSheetMusic(tag, stored.sheetMusicFile ?? null);
        });
    }

    /**
     * Removes cached Tags, with their sheet music, that were last opened before the cutoff,
     * except those `keep` says to keep.
     */
    evict(openedBefore: number, keep: (id: number) => boolean): Promise<void> {
        return this.change(async () => {
            const kept: number[] = [];
            for (const id of await this.ids()) {
                const stored = await this.read(id);
                if (!stored) continue;
                if (keep(id) || stored.lastOpenedAt >= openedBefore) {
                    kept.push(id);
                    continue;
                }
                if (stored.sheetMusicFile) await this.removeFile(stored.sheetMusicFile);
                await this.store.remove(storeKey(id));
            }
            await this.store.set(IDS_KEY, JSON.stringify(kept));
        });
    }

    private change<T>(apply: () => Promise<T>): Promise<T> {
        const change = this.changes.then(apply);
        this.changes = change.catch(() => undefined);
        return change;
    }

    private async ids(): Promise<number[]> {
        const json = await this.store.get(IDS_KEY);
        return json === null ? [] : (JSON.parse(json) as number[]);
    }

    private async read(id: number): Promise<StoredTag | null> {
        const json = await this.store.get(storeKey(id));
        if (json === null) return null;
        const stored = JSON.parse(json) as StoredTag;
        // Tags cached before removed Tags were noticed were all on barbershoptags.com.
        return { ...stored, tag: { ...stored.tag, removed: stored.tag.removed ?? false } };
    }

    private async write(stored: StoredTag): Promise<void> {
        const { id } = stored.tag;
        await this.store.set(storeKey(id), JSON.stringify(stored));
        const ids = await this.ids();
        if (!ids.includes(id)) await this.store.set(IDS_KEY, JSON.stringify([...ids, id]));
    }

    /** Caches the sheet music in a new file, and returns its key, or null if it couldn't be cached. */
    private async download(tagId: number, { url }: SheetMusic): Promise<string | null> {
        // A new name for every download, so that screens never show an older copy they cached.
        const file = `sheet-music-${tagId}-${this.clock.now()}`;
        try {
            await this.fileStore.write(file, await this.tagSource.download(url));
            return file;
        } catch {
            // Offline, or the device is full: the Tag still opens, with sheet music from barbershoptags.com.
            return null;
        }
    }

    private async removeFile(file: string): Promise<void> {
        try {
            await this.fileStore.remove(file);
        } catch {
            // A leftover file costs only space; the Tag still opens.
        }
    }

    private async withCachedSheetMusic(tag: Tag, file: string | null): Promise<Tag> {
        const { sheetMusic } = tag;
        if (!sheetMusic || file === null) return tag;
        const location = await this.fileStore.location(file);
        return location ? { ...tag, sheetMusic: { ...sheetMusic, url: location } } : tag;
    }
}
