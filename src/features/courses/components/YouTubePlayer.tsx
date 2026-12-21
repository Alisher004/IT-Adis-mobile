import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

type YouTubePlayerProps = {
  embedUrl: string;
  title: string;
};

export default function YouTubePlayer({ embedUrl, title }: YouTubePlayerProps) {
  return (
    <View style={styles.frame}>
      <WebView
        allowsFullscreenVideo
        allowsInlineMediaPlayback
        javaScriptEnabled
        mediaPlaybackRequiresUserAction
        source={{ uri: embedUrl }}
        style={styles.player}
        title={title}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    aspectRatio: 16 / 9,
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#000000",
  },
  player: { flex: 1, backgroundColor: "#000000" },
});
