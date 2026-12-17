import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

export default function Profile() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>IT ADIS ACADEMY</Text>

      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>A</Text>
        </View>

        <Text style={styles.name}>Асема Рахманжанова</Text>
        <Text style={styles.job}>Мугалим</Text>
        <Text style={styles.email}>asemarahmanjanova6.com</Text>
      </View>

      <Text style={styles.heading}>Жеке маалыматтар</Text>

      <View style={styles.infoCard}>
        <Text style={styles.info}>👤 Аты: Асема</Text>
        <Text style={styles.info}>💼 Кызматы: Мугалим</Text>
        <Text style={styles.info}>📧 Email: asema@example.com</Text>
        <Text style={styles.info}>🏫 Академия: IT ADIS ACADEMY</Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.replace("/")}
      >
        <Text style={styles.buttonText}>Башкы бетке кайтуу</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  logo: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#2463A6",
    marginBottom: 30,
  },
  card: {
    backgroundColor: "white",
    padding: 25,
    borderRadius: 20,
    alignItems: "center",
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#2463A6",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 40,
    color: "white",
    fontWeight: "bold",
  },
  name: {
    fontSize: 21,
    fontWeight: "bold",
    marginTop: 15,
  },
  job: {
    color: "#2463A6",
    marginTop: 5,
  },
  email: {
    color: "#777",
    marginTop: 8,
  },
  heading: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 25,
    marginBottom: 15,
  },
  infoCard: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 15,
    gap: 18,
  },
  info: {
    fontSize: 15,
    color: "#333",
  },
  button: {
    backgroundColor: "#2463A6",
    padding: 16,
    borderRadius: 12,
    marginTop: 25,
  },
  buttonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
});
