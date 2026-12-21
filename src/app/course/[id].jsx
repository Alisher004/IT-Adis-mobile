import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

const lessons = ["Киришүү", "Негизги түшүнүктөр", "Практикалык иш"];

export default function CourseDetails() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>← Артка</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Курс жөнүндө</Text>
      <Text style={styles.info}>Курстун ID: {id}</Text>

      <View style={styles.card}>
        <Text style={styles.heading}>Сабактар</Text>

        {lessons.map((lesson, index) => (
          <TouchableOpacity
            key={index}
            style={styles.lesson}
            activeOpacity={0.7}
            onPress={() =>
              router.push({
                pathname: "/lesson/[id]",
                params: {
                  id: String(index + 1),
                },
              })
            }
          >
            <View style={styles.lessonNumber}>
              <Text style={styles.numberText}>{index + 1}</Text>
            </View>

            <Text style={styles.lessonText}>{lesson}</Text>

            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    padding: 20,
  },
  back: {
    color: "#3157D5",
    fontSize: 17,
    marginTop: 25,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    marginTop: 25,
    color: "#172033",
  },
  info: {
    color: "#777",
    marginTop: 10,
  },
  card: {
    backgroundColor: "white",
    padding: 18,
    borderRadius: 16,
    marginTop: 25,
  },
  heading: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
  },
  lesson: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  lessonNumber: {
    backgroundColor: "#E8F1FF",
    width: 35,
    height: 35,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  numberText: {
    color: "#2463A6",
    fontWeight: "bold",
  },
  lessonText: {
    flex: 1,
    fontSize: 16,
  },
  arrow: {
    fontSize: 25,
    color: "#3157D5",
  },
});
