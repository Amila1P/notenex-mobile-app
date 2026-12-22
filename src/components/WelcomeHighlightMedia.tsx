import { useVideoPlayer, VideoView } from "expo-video";

export default function WelcomeHighlightMedia() {
  const player = useVideoPlayer(
    require("../../assets/highlights/WelcomeScreenVideo.mp4"),
    (videoPlayer) => {
      videoPlayer.loop = true;
      videoPlayer.muted = true;
      videoPlayer.play();
    },
  );

  return (
    <VideoView
      player={player}
      style={{ width: "100%", height: "100%" }}
      contentFit="cover"
      nativeControls={false}
    />
  );
}
