import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";

const courses = [
  {
    id: 1,
    title: "Python негиздери",
    students: 24,
    lessons: 12,
    progress: "8/12 сабак",
    color: "#E8F1FF",
  },
  {
    id: 2,
    title: "Backend иштеп чыгуу",
    students: 22,
    lessons: 10,
    progress: "5/10 сабак",
    color: "#E8F8EF",
  },
  {
    id: 3,
    title: "JavaScript",
    students: 18,
    lessons: 15,
    progress: "10/15 сабак",
    color: "#FFF3DF",
  },
];

export default function Courses() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Менин курстарым</Text>
      <Text style={styles.subtitle}>Сизге бекитилген курстар</Text>

      {courses.map((course) => (
        <TouchableOpacity
          key={course.id}
          style={styles.card}
          activeOpacity={0.7}
          onPress={() =>
            router.push({
              pathname: "/course/[id]",
              params: { id: String(course.id) },
            })
          }
        >
          <View style={[styles.icon, { backgroundColor: course.color }]}>
            <Text style={styles.iconText}>📚</Text>
          </View>

          <Text style={styles.title}>{course.title}</Text>

          <Text style={styles.info}>Студенттер: {course.students}</Text>

          <Text style={styles.info}>Сабактар: {course.lessons}</Text>

          <Text style={styles.progress}>{course.progress}</Text>

          <Text style={styles.open}>Сабактарды көрүү →</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    padding: 20,
    paddingTop: 55,
  },
  header: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#172033",
  },
  subtitle: {
    color: "#777",
    marginTop: 8,
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 16,
    marginBottom: 15,
    elevation: 3,
  },
  icon: {
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: {
    fontSize: 25,
  },
  title: {
    fontSize: 19,
    fontWeight: "bold",
    marginTop: 15,
    color: "#172033",
  },
  info: {
    color: "#777",
    marginTop: 7,
  },
  progress: {
    color: "#2463A6",
    marginTop: 12,
    fontWeight: "bold",
  },
  open: {
    color: "#2463A6",
    marginTop: 15,
    fontWeight: "bold",
  },
});
