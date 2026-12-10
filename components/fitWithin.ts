export type Size = { width: number; height: number };

/**
 * The largest size with `content`'s shape that fits inside `frame`, as `resizeMode="contain"`
 * would draw it. Zero until both sizes are known.
 */
export function fitWithin(frame: Size, content: Size): Size {
    if (!frame.width || !frame.height || !content.width || !content.height) {
        return { width: 0, height: 0 };
    }
    const scale = Math.min(frame.width / content.width, frame.height / content.height);
    return { width: content.width * scale, height: content.height * scale };
}
