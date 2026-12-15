import { Note } from "@/api/noteApi";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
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
        transform: [{ translateX }],
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 15,
        elevation: 5,
      }}
      className="w-[47%] aspect-[0.85] rounded-2xl overflow-hidden"
    >
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        className="flex-1"
      >
        <LinearGradient
          colors={["rgba(255,255,255,0.85)", "rgba(255,255,255,0.45)"]}
          className="flex-1 p-4 border border-white/60 rounded-2xl"
        >
          <View className="flex-row justify-between items-start mb-3">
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
              <Feather name="more-horizontal" size={20} color="#475569" />
            </TouchableOpacity>
          </View>
          <Text className="text-sm text-slate-600 leading-5" numberOfLines={4}>
            {note.content}
          </Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}
