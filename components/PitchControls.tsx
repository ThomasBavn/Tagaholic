import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { PitchButton } from "@/components/PitchButton";
import { IconSymbol } from "@/components/ui/IconSymbol";
import { pitchControlsColors } from "@/components/pitchControlsColors";
import { stepTransposition, type Pitch } from "@/core";
import { usePalette } from "@/hooks/usePalette";

/** The group's height, and the width of each square transpose button. */
const HEIGHT = 36;

/**
 * The Pitch button between buttons that transpose it down and up a semitone. Stepping past
 * ±11 rolls the Transposition over to 0. It starts at 0 each time the Tag page opens: it
 * isn't remembered.
 */
export function PitchControls({ pitch }: { pitch: Pitch }) {
    const [transposition, setTransposition] = useState(0);
    const colors = pitchControlsColors(usePalette());
    const divider = [styles.divider, { backgroundColor: colors.divider }];

    return (
        <View
            style={[
                styles.group,
                {
                    backgroundColor: colors.background,
                    boxShadow: `0 2px 6px ${colors.shadow}`,
                },
            ]}
        >
            <TransposeButton
                icon="chevron.down"
                label="Lower Pitch a semitone"
                onPress={() => setTransposition((current) => stepTransposition(current, -1))}
            />
            <View style={divider} />
            <PitchButton pitch={pitch} transposition={transposition} />
            <View style={divider} />
            <TransposeButton
                icon="chevron.up"
                label="Raise Pitch a semitone"
                onPress={() => setTransposition((current) => stepTransposition(current, 1))}
            />
        </View>
    );
}

function TransposeButton({
    icon,
    label,
    onPress,
}: {
    icon: "chevron.down" | "chevron.up";
    label: string;
    onPress: () => void;
}) {
    const colors = pitchControlsColors(usePalette());

    return (
        <Pressable
            style={({ pressed }) => [
                styles.transpose,
                pressed && { backgroundColor: colors.pressed },
            ]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
        >
            <IconSymbol name={icon} size={22} color={colors.content} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    group: {
        flexDirection: "row",
        height: HEIGHT,
        borderRadius: 8,
        overflow: "hidden",
        // Lifts the group off the sheet music it floats over.
        elevation: 4,
    },
    divider: {
        width: 1,
    },
    transpose: {
        width: HEIGHT,
        alignItems: "center",
        justifyContent: "center",
    },
});
