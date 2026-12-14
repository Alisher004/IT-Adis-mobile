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

interface AdminCourse {
  id: string;
  title: string;
  slug: string;
  price: number;
  status: string;
  duration_months: number;
}

export default function AdminCoursesScreen() {
  const isDark = useColorScheme() === "dark";
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from("courses")
      .select("id,title,slug,price,status,duration_months")
      .order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    else setCourses((data ?? []) as AdminCourse[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  async function createCourse() {
    setError(null);
    if (!title.trim() || !slug.trim()) {
      setError("Аталышы жана slug толтурулушу керек.");
      return;
    }

    const { error: insertError } = await supabase.from("courses").insert({
      title: title.trim(),
      slug: slug.trim().toLowerCase(),
      price: Number(price || 0),
      duration_months: 1,
      status: "draft",
    });

    if (insertError) setError(insertError.message);
    else {
      setTitle("");
      setSlug("");
      setPrice("");
      await load();
    }
  }

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AppScreen>
        <DashboardHeader title="Курстар" subtitle="Курс кошуу жана башкаруу" />
        <AppCard>
          <Text
            style={[
              styles.formTitle,
              { color: isDark ? "#F8FAFC" : "#0F172A" },
            ]}
          >
            Жаңы курс
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Курстун аталышы"
            style={[
              styles.input,
              {
                color: isDark ? "#F8FAFC" : "#0F172A",
                borderColor: isDark ? "#334155" : "#CBD5E1",
              },
            ]}
          />
          <TextInput
            value={slug}
            onChangeText={setSlug}
            placeholder="course-slug"
            autoCapitalize="none"
            style={[
              styles.input,
              {
                color: isDark ? "#F8FAFC" : "#0F172A",
                borderColor: isDark ? "#334155" : "#CBD5E1",
              },
            ]}
          />
          <TextInput
            value={price}
            onChangeText={setPrice}
            placeholder="Баасы"
            keyboardType="numeric"
            style={[
              styles.input,
              {
                color: isDark ? "#F8FAFC" : "#0F172A",
                borderColor: isDark ? "#334155" : "#CBD5E1",
              },
            ]}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable style={styles.button} onPress={() => void createCourse()}>
            <Text style={styles.buttonText}>Курс кошуу</Text>
          </Pressable>
        </AppCard>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : (
          courses.map((course) => (
            <AppCard key={course.id}>
              <Text
                style={[
                  styles.courseTitle,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {course.title}
              </Text>
              <Text
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                {course.slug} • {course.status} •{" "}
                {Number(course.price).toLocaleString()} сом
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
  formTitle: { fontSize: 17, fontWeight: "900", marginBottom: 8 },
  input: {
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  button: {
    height: 46,
    marginTop: 12,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  courseTitle: { fontSize: 17, fontWeight: "900" },
  detail: { marginTop: 6 },
  error: { color: "#DC2626", marginTop: 8 },
});
