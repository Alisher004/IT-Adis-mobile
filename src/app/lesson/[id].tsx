import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import YouTubePlayer from "@/features/courses/components/YouTubePlayer";
import {
  getCourseLessons,
  getLessonById,
} from "@/features/courses/services/course.service";
import type { Lesson } from "@/features/courses/types/course.types";
import {
  getYouTubeEmbedUrl,
  getYouTubeWatchUrl,
} from "@/features/courses/utils/youtube";

export default function LessonDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lessonId = Array.isArray(id) ? id[0] : id;
  const dark = useColorScheme() === "dark";
  const textColor = dark ? "#F8FAFC" : "#0F172A";
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [courseLessons, setCourseLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!lessonId) {
      setError("Сабактын ID көрсөтүлгөн эмес.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const currentLesson = await getLessonById(lessonId);
      if (!currentLesson) {
        setLesson(null);
        setCourseLessons([]);
        setError("Сабак табылган жок же бул курска кирүүгө укугуңуз жок.");
        return;
      }

      const rows = await getCourseLessons(currentLesson.course_id);
      setLesson(currentLesson);
      setCourseLessons(rows);
    } catch (loadError) {
      setLesson(null);
      setCourseLessons([]);
      setError(loadError instanceof Error ? loadError.message : "Сабак жүктөлгөн жок.");
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  const lessonIndex = lesson
    ? courseLessons.findIndex((row) => row.id === lesson.id)
    : -1;
  const previousLesson = lessonIndex > 0 ? courseLessons[lessonIndex - 1] : null;
  const nextLesson =
    lessonIndex >= 0 && lessonIndex < courseLessons.length - 1
      ? courseLessons[lessonIndex + 1]
      : null;
  const youtubeUrl = lesson?.youtube_url ?? lesson?.video_url ?? "";
  const embedUrl = youtubeUrl ? getYouTubeEmbedUrl(youtubeUrl) : null;
  const watchUrl = youtubeUrl ? getYouTubeWatchUrl(youtubeUrl) : null;

  async function openVideo() {
    if (!watchUrl) return;
    try {
      await Linking.openURL(watchUrl);
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "Видеону ачуу мүмкүн болгон жок.");
    }
  }

  function navigateTo(target: Lesson) {
    router.replace({ pathname: "/lesson/[id]", params: { id: target.id } } as never);
  }

  return (
    <AppScreen>
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : error && !lesson ? (
        <AppCard>
          <Text style={styles.error}>{error}</Text>
          <Pressable style={styles.button} onPress={() => router.back()}>
            <Text style={styles.buttonText}>Артка</Text>
          </Pressable>
        </AppCard>
      ) : lesson ? (
        <>
          <Text style={styles.kicker}>САБАК</Text>
          <Text style={[styles.title, { color: textColor }]}>{lesson.title}</Text>
          {lesson.description ? (
            <Text style={styles.description}>{lesson.description}</Text>
          ) : null}
          <View style={styles.video}>
            {embedUrl ? (
              <YouTubePlayer embedUrl={embedUrl} title={lesson.title} />
            ) : (
              <AppCard>
                <Text style={styles.detail}>Бул сабакка жарактуу YouTube видео шилтемеси кошулган эмес.</Text>
              </AppCard>
            )}
          </View>
          {lesson.content ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: textColor }]}>Сабактын материалы</Text>
              <Text style={styles.detail}>{lesson.content}</Text>
            </AppCard>
          ) : null}
          {watchUrl ? (
            <Pressable accessibilityRole="link" style={styles.openVideo} onPress={() => void openVideo()}>
              <Text style={styles.openVideoText}>Видеону YouTube кызматынан ачуу</Text>
            </Pressable>
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.navigation}>
            <Pressable
              accessibilityRole="button"
              disabled={!previousLesson}
              style={[styles.navigationButton, !previousLesson && styles.disabled]}
              onPress={() => previousLesson && navigateTo(previousLesson)}
            >
              <Text style={styles.buttonText}>← Мурунку сабак</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!nextLesson}
              style={[styles.navigationButton, !nextLesson && styles.disabled]}
              onPress={() => nextLesson && navigateTo(nextLesson)}
            >
              <Text style={styles.buttonText}>Кийинки сабак →</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, minHeight: 220, alignItems: "center", justifyContent: "center" },
  kicker: { marginTop: 16, color: "#2563EB", fontSize: 12, fontWeight: "900", letterSpacing: 1 },
  title: { marginTop: 8, fontSize: 25, fontWeight: "900" },
  description: { marginTop: 10, color: "#64748B", lineHeight: 22 },
  video: { marginTop: 18 },
  sectionTitle: { fontSize: 17, fontWeight: "900" },
  detail: { marginTop: 8, color: "#64748B", lineHeight: 21 },
  openVideo: { alignSelf: "flex-start", marginTop: 12, paddingVertical: 8 },
  openVideoText: { color: "#2563EB", fontWeight: "800" },
  navigation: { flexDirection: "row", gap: 10, marginTop: 18, marginBottom: 24 },
  navigationButton: { flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: "#2563EB", paddingHorizontal: 8 },
  button: { minHeight: 44, marginTop: 14, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: "#2563EB" },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  disabled: { opacity: 0.45 },
  error: { marginTop: 10, color: "#DC2626", lineHeight: 20 },
});
