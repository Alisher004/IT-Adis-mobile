import { createElement } from "react";
import { StyleSheet, View } from "react-native";

type YouTubePlayerProps = {
  embedUrl: string;
  title: string;
};

export default function YouTubePlayer({ embedUrl, title }: YouTubePlayerProps) {
  return (
    <View style={styles.frame}>
      {createElement("iframe", {
        src: embedUrl,
        title,
        allow:
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
        allowFullScreen: true,
        referrerPolicy: "strict-origin-when-cross-origin",
        loading: "lazy",
        style: {
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          border: 0,
        },
      })}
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
    position: "relative",
  },
});
