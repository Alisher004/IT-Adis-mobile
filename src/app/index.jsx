
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";

export default function TeacherHome() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.logo}>IT ADIS ACADEMY</Text>

        <Text style={styles.greeting}>
          Кош келиңиз, Асема!
        </Text>

        <Text style={styles.subtitle}>
          Бүгүнкү окуу көрсөткүчтөрүңүз
        </Text>

        {/* STATISTICS */}

        <View style={styles.stats}>
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/courses")}
          >
            <Text style={styles.number}>3</Text>
            <Text style={styles.cardText}>Менин курстарым</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/students")}
          >
            <Text style={styles.number}>46</Text>
            <Text style={styles.cardText}>Студенттер</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/homework")}
          >
            <Text style={styles.number}>8</Text>
            <Text style={styles.cardText}>Тапшырмалар</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/tests")}
          >
            <Text style={styles.number}>12</Text>
            <Text style={styles.cardText}>Тесттер</Text>
          </TouchableOpacity>
        </View>

        {/* COURSES */}

        <Text style={styles.heading}>
          Бекитилген курстар
        </Text>

        <TouchableOpacity
          style={styles.course}
          onPress={() => router.push("/course/1")}
        >
          <Text style={styles.courseTitle}>
            Python негиздери
          </Text>

          <Text style={styles.info}>
            24 студент · 12 сабак
          </Text>

          <Text style={styles.link}>
            Сабактарды көрүү →
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.course}
          onPress={() => router.push("/course/2")}
        >
          <Text style={styles.courseTitle}>
            Backend иштеп чыгуу
          </Text>

          <Text style={styles.info}>
            22 студент · 10 сабак
          </Text>

          <Text style={styles.link}>
            Сабактарды көрүү →
          </Text>
        </TouchableOpacity>

        {/* HOMEWORK */}

        <Text style={styles.heading}>
          Акыркы тапшырмалар
        </Text>

        <TouchableOpacity
          style={styles.course}
          onPress={() => router.push("/homework")}
        >
          <Text style={styles.courseTitle}>
            Python боюнча үй тапшырмасы
          </Text>

          <Text style={styles.info}>
            Текшерүүнү күтүп жатат: 8
          </Text>

          <Text style={styles.link}>
            Тапшырмаларды көрүү →
          </Text>
        </TouchableOpacity>

        {/* STUDENTS */}

        <Text style={styles.heading}>
          Студенттер
        </Text>

        <TouchableOpacity
          style={styles.course}
          onPress={() => router.push("/students")}
        >
          <Text style={styles.courseTitle}>
            Студенттердин тизмеси
          </Text>

          <Text style={styles.info}>
            Бардыгы: 46 студент
          </Text>

          <Text style={styles.link}>
            Студенттерди көрүү →
          </Text>
        </TouchableOpacity>

        {/* TESTS */}

        <Text style={styles.heading}>
          Тесттер
        </Text>

        <TouchableOpacity
          style={styles.course}
          onPress={() => router.push("/tests")}
        >
          <Text style={styles.courseTitle}>
            Менин тесттерим
          </Text>

          <Text style={styles.info}>
            Бардыгы: 12 тест
          </Text>

          <Text style={styles.link}>
            Тесттерди көрүү →
          </Text>
        </TouchableOpacity>

      </ScrollView>

      {/* BOTTOM NAVIGATION */}

      <View style={styles.bottom}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.replace("/")}
        >
          <Text style={styles.active}>🏠{"\n"}Башкы бет</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push("/courses")}
        >
          <Text style={styles.navText}>📚{"\n"}Курстар</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push("/homework")}
        >
          <Text style={styles.navText}>📝{"\n"}Тапшырма</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push("/students")}
        >
          <Text style={styles.navText}>👥{"\n"}Студенттер</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push("/profile")}
        >
          <Text style={styles.navText}>👤{"\n"}Профиль</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    paddingTop: 55,
  },

  scrollContent: {
    paddingBottom: 25,
  },

  logo: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2463A6",
    marginHorizontal: 20,
  },

  greeting: {
    fontSize: 24,
    fontWeight: "bold",
    margin: 20,
    marginBottom: 5,
    color: "#17213A",
  },

  subtitle: {
    color: "#777",
    marginHorizontal: 20,
    marginBottom: 20,
  },

  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 15,
  },

  card: {
    width: "48%",
    backgroundColor: "white",
    padding: 20,
    borderRadius: 15,
    marginBottom: 12,
    gap: 8,
    elevation: 2,
  },

  number: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#2463A6",
  },

  cardText: {
    fontSize: 14,
    color: "#333",
  },

  heading: {
    fontSize: 19,
    fontWeight: "bold",
    margin: 20,
    color: "#17213A",
  },

  course: {
    backgroundColor: "white",
    marginHorizontal: 15,
    marginBottom: 12,
    padding: 18,
    borderRadius: 15,
    elevation: 2,
  },

  courseTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#17213A",
  },

  info: {
    color: "#777",
    fontSize: 14,
  },

  link: {
    color: "#2463A6",
    marginTop: 10,
    fontWeight: "bold",
  },

  bottom: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    minHeight: 76,
    paddingVertical: 12,
    paddingHorizontal: 5,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },

  navItem: {
    flex: 1,
    minHeight: 52,
    justifyContent: "center",
    alignItems: "center",
  },

  navText: {
    textAlign: "center",
    fontSize: 13,
    lineHeight: 19,
    color: "#777",
  },

  active: {
    textAlign: "center",
    fontSize: 13,
    lineHeight: 19,
    color: "#2463A6",
    fontWeight: "bold",
  },
});
