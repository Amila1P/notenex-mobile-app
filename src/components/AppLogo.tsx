import { Image, View, type StyleProp, type ViewStyle } from "react-native";

const NOTE_NEX_LOGO = require("../../assets/icon.png");

type AppLogoProps = {
  size?: number;
  borderRadius?: number;
  showShadow?: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function AppLogo({
  size = 64,
  borderRadius,
  showShadow = false,
  style,
}: AppLogoProps) {
  const radius = borderRadius ?? Math.round(size * 0.3);

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: showShadow ? "#ffffff" : "transparent",
        },
        showShadow && {
          shadowColor: "#6366f1",
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.18,
          shadowRadius: 12,
          elevation: 5,
        },
        style,
      ]}
    >
      <View
        style={{
          width: "100%",
          height: "100%",
          borderRadius: radius,
          overflow: "hidden",
        }}
      >
        <Image
          source={NOTE_NEX_LOGO}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
      </View>
    </View>
  );
}
