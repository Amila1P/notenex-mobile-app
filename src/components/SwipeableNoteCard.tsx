import { Note } from "@/api/noteApi";
import { Feather } from "@expo/vector-icons";
import { useRef } from "react";
import {
    Animated,
    PanResponder,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

interface Props {
  note: Note;
  onPress: () => void;
  onMorePress: () => void;
  onArchive: (note: Note) => void;
  formattedDate?: string | null;
}

export default function SwipeableNoteCard({
  note,
  onPress,
  onMorePress,
  onArchive,
  formattedDate,
}: Props) {
  const translateX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 15 &&
        Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
      onPanResponderMove: (_, gestureState) => {
        translateX.setValue(gestureState.dx);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (Math.abs(gestureState.dx) > 80) {
          const direction = gestureState.dx > 0 ? 300 : -300;
          Animated.timing(translateX, {
            toValue: direction,
            duration: 200,
            useNativeDriver: true,
          }).start(() => {
            onArchive(note);
          });
        } else {
          // If the swipe is not far enough, reset the position
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  const hasContent = Boolean(note.content && note.content.trim().length > 0);

  return (
    <View
      style={{
        width: "100%",
        backgroundColor: "#ffffff",
        borderRadius: 16,
        shadowColor: "#0f172a",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 1,
      }}
    >
      <View
        style={{
          width: "100%",
          borderRadius: 16,
          borderWidth: 1,
          borderColor: "#e2e8f0",
          backgroundColor: "#f5f3ff",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* Subtle swipe-to-archive reveal layer */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 20,
          }}
        >
          <View className="flex-row items-center gap-1.5">
            <Feather name="archive" size={16} color="#7c3aed" />
            <Text className="text-xs font-semibold text-violet-700">
              Archive
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Text className="text-xs font-semibold text-violet-700">
              Archive
            </Text>
            <Feather name="archive" size={16} color="#7c3aed" />
          </View>
        </View>

        <Animated.View
          {...panResponder.panHandlers}
          style={{
            backgroundColor: "#ffffff",
            transform: [{ translateX }],
          }}
        >
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={onPress}
            className="px-4 py-3.5"
          >
            <View className="flex-row justify-between items-center">
              <Text
                className="text-[15px] font-semibold text-slate-900 flex-1 mr-2"
                numberOfLines={1}
              >
                {note.title}
              </Text>
              <TouchableOpacity
                onPress={onMorePress}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={`More options for ${note.title}`}
              >
                <Feather name="more-horizontal" size={18} color="#64748b" />
              </TouchableOpacity>
            </View>

            {hasContent && (
              <Text
                className="text-[13px] text-slate-500 leading-[19px] mt-1"
                numberOfLines={2}
              >
                {note.content}
              </Text>
            )}

            {formattedDate ? (
              <View className="flex-row items-center gap-1 mt-1.5">
                <Feather name="calendar" size={11} color="#94a3b8" />
                <Text
                  className="text-[11px] font-medium text-slate-400"
                  numberOfLines={1}
                >
                  {formattedDate}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}
