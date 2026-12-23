import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { TouchableOpacity } from "react-native";

interface BackButtonProps {
  onPress?: () => void;
}

export default function BackButton({ onPress }: BackButtonProps) {
  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.7}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      className="w-11 h-11 rounded-full bg-white/80 border border-white justify-center items-center"
    >
      <Feather name="arrow-left" size={21} color="#334155" />
    </TouchableOpacity>
  );
}
