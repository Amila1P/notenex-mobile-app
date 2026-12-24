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
}

export default function SwipeableNoteCard({
  note,
  onPress,
  onMorePress,
  onArchive,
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

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={{
        width: "48%",
        minHeight: 138,
        backgroundColor: "#ffffff",
        borderRadius: 18,
        borderWidth: 1,
        borderColor: "#e2e8f0",
        transform: [{ translateX }],
        shadowColor: "#0f172a",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 3,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        style={{ flex: 1, padding: 16 }}
      >
        <View className="flex-row justify-between items-center mb-2.5">
          <Text
            className="text-base font-bold text-slate-800 flex-1 mr-2"
            numberOfLines={1}
          >
            {note.title}
          </Text>
          <TouchableOpacity
            onPress={onMorePress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather name="more-horizontal" size={18} color="#475569" />
          </TouchableOpacity>
        </View>
        <Text className="text-sm text-slate-600 leading-5" numberOfLines={4}>
          {note.content}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}
