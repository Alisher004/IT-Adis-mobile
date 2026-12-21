import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

export default function LessonDetails() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>← Артка</Text>
      </TouchableOpacity>

      <Text style={styles.label}>САБАК</Text>
      <Text style={styles.title}>Сабактын материалы</Text>
      <Text style={styles.subtitle}>Сабактын ID: {id}</Text>

      <View style={styles.card}>
        <Text style={styles.heading}>Сабак жөнүндө</Text>
        <Text style={styles.description}>
          Бул бөлүмдө мугалим сабактын темасын, түшүндүрмөсүн жана окуу
          материалдарын көрөт.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Окуу материалы</Text>
        <Text style={styles.description}>
          1. Теманы окуп чыгуу{"\n\n"}
          2. Негизги түшүнүктөрдү үйрөнүү{"\n\n"}
          3. Практикалык тапшырманы аткаруу
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Сабактын статусу</Text>
        <Text style={styles.status}>● Активдүү</Text>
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
    color: "#2463A6",
    fontSize: 17,
    marginTop: 25,
  },
  label: {
    color: "#2463A6",
    fontWeight: "bold",
    marginTop: 30,
  },
  title: {
    fontSize: 25,
    fontWeight: "bold",
    marginTop: 10,
    color: "#172033",
  },
  subtitle: {
    color: "#777",
    marginTop: 10,
  },
  card: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 16,
    marginTop: 20,
  },
  heading: {
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 12,
  },
  description: {
    color: "#666",
    fontSize: 15,
    lineHeight: 24,
  },
  status: {
    color: "#15945A",
    fontWeight: "bold",
  },
});
