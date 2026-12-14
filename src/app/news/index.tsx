import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { supabase } from "@/lib/supabase";

interface NewsItem {
  id: string;
  title: string;
  content: string;
  published_at: string | null;
}

export default function PublicNewsScreen() {
  const isDark = useColorScheme() === "dark";
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadNews() {
      const { data } = await supabase
        .from("news")
        .select("id,title,content,published_at")
        .eq("is_published", true)
        .order("published_at", { ascending: false });
      setItems((data ?? []) as NewsItem[]);
      setLoading(false);
    }

    void loadNews();
  }, []);

  return (
    <AppScreen>
      <DashboardHeader
        title="Жаңылыктар"
        subtitle="IT-Adis окуу борборунун акыркы жаңылыктары"
      />
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : items.length === 0 ? (
        <AppCard>
          <Text
            style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
          >
            Жарыяланган жаңылык жок.
          </Text>
        </AppCard>
      ) : (
        items.map((item) => (
          <AppCard key={item.id}>
            <Text
              style={[styles.title, { color: isDark ? "#F8FAFC" : "#0F172A" }]}
            >
              {item.title}
            </Text>
            <Text
              style={[
                styles.content,
                { color: isDark ? "#94A3B8" : "#64748B" },
              ]}
            >
              {item.content}
            </Text>
          </AppCard>
        ))
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  empty: { textAlign: "center", paddingVertical: 24 },
  title: { fontSize: 18, fontWeight: "900" },
  content: { marginTop: 8, lineHeight: 22 },
});
