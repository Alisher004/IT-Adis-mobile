import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { supabase } from "@/lib/supabase";

interface NewsItem {
  id: string;
  title: string;
  content: string;
  is_published: boolean;
}

export default function AdminNewsScreen() {
  const isDark = useColorScheme() === "dark";
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from("news")
      .select("id,title,content,is_published")
      .order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    else setItems((data ?? []) as NewsItem[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  async function createNews() {
    setError(null);
    if (!title.trim() || !content.trim()) {
      setError("Аталышы жана текст толтурулушу керек.");
      return;
    }
    const { error: insertError } = await supabase.from("news").insert({
      title: title.trim(),
      content: content.trim(),
      is_published: true,
    });
    if (insertError) setError(insertError.message);
    else {
      setTitle("");
      setContent("");
      await load();
    }
  }

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AppScreen>
        <DashboardHeader
          title="Жаңылыктар"
          subtitle="Жаңылык кошуу жана жарыялоо"
        />
        <AppCard>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Жаңылыктын аталышы"
            style={[
              styles.input,
              {
                color: isDark ? "#F8FAFC" : "#0F172A",
                borderColor: isDark ? "#334155" : "#CBD5E1",
              },
            ]}
          />
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="Жаңылыктын тексти"
            multiline
            style={[
              styles.input,
              styles.textarea,
              {
                color: isDark ? "#F8FAFC" : "#0F172A",
                borderColor: isDark ? "#334155" : "#CBD5E1",
              },
            ]}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable style={styles.button} onPress={() => void createNews()}>
            <Text style={styles.buttonText}>Жарыялоо</Text>
          </Pressable>
        </AppCard>
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : (
          items.map((item) => (
            <AppCard key={item.id}>
              <Text
                style={[
                  styles.title,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {item.title}
              </Text>
              <Text
                numberOfLines={3}
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                {item.content}
              </Text>
            </AppCard>
          ))
        )}
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  textarea: { height: 120, textAlignVertical: "top", paddingTop: 12 },
  button: {
    height: 46,
    marginTop: 12,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  title: { fontSize: 17, fontWeight: "900" },
  detail: { marginTop: 6, lineHeight: 20 },
  error: { color: "#DC2626", marginTop: 8 },
});
