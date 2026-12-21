import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";

const initialTests = [
  {
    id: 1,
    title: "Python негиздери",
    course: "Python негиздери",
    questions: 15,
    duration: 30,
  },
  {
    id: 2,
    title: "JavaScript боюнча тест",
    course: "Frontend иштеп чыгуу",
    questions: 20,
    duration: 40,
  },
  {
    id: 3,
    title: "Backend тест",
    course: "Backend иштеп чыгуу",
    questions: 10,
    duration: 25,
  },
];

export default function Tests() {
  const router = useRouter();

  const [tests, setTests] = useState(initialTests);
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [questions, setQuestions] = useState("");
  const [duration, setDuration] = useState("");

  const addTest = () => {
    if (
      !title.trim() ||
      !course.trim() ||
      !questions.trim() ||
      !duration.trim()
    ) {
      Alert.alert("Ката", "Бардык талааларды толтуруңуз!");
      return;
    }

    if (
      !Number.isInteger(Number(questions)) ||
      !Number.isInteger(Number(duration)) ||
      Number(questions) < 1 ||
      Number(duration) < 1
    ) {
      Alert.alert("Ката", "Суроолор жана убакыт туура болушу керек.");
      return;
    }

    const newTest = {
      id: Date.now(),
      title: title.trim(),
      course: course.trim(),
      questions: Number(questions),
      duration: Number(duration),
    };

    setTests((prev) => [...prev, newTest]);

    setTitle("");
    setCourse("");
    setQuestions("");
    setDuration("");
    setModalVisible(false);

    Alert.alert("Ийгиликтүү", "Жаңы тест кошулду!");
  };

  const deleteTest = (id) => {
    Alert.alert("Тестти өчүрүү", "Бул тестти өчүрөсүзбү?", [
      { text: "Жок", style: "cancel" },
      {
        text: "Ооба",
        style: "destructive",
        onPress: () => {
          setTests((prev) => prev.filter((item) => item.id !== id));
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Артка</Text>
          </TouchableOpacity>

          <Text style={styles.logo}>IT ADIS ACADEMY</Text>

          <Text style={styles.heading}>Тесттер</Text>

          <Text style={styles.subtitle}>Тесттерди башкаруу бөлүмү</Text>
        </View>

        {/* Statistics */}

        <View style={styles.stats}>
          <View style={styles.statCard}>
            <Text style={styles.number}>{tests.length}</Text>
            <Text style={styles.statText}>Бардык тесттер</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.number, { color: "#20A36B" }]}>
              {tests.reduce((sum, item) => sum + item.questions, 0)}
            </Text>
            <Text style={styles.statText}>Суроолор</Text>
          </View>
        </View>

        {/* Add Button */}

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.addButtonText}>+ Жаңы тест кошуу</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Менин тесттерим</Text>

        {/* Tests List */}

        {tests.length === 0 ? (
          <Text style={styles.empty}>Азырынча тесттер жок.</Text>
        ) : (
          tests.map((item) => (
            <View key={item.id} style={styles.testCard}>
              <View style={styles.testIcon}>
                <Text style={styles.iconText}>📝</Text>
              </View>

              <Text style={styles.testTitle}>{item.title}</Text>

              <Text style={styles.course}>{item.course}</Text>

              <View style={styles.infoRow}>
                <Text style={styles.info}>❓ {item.questions} суроо</Text>
                <Text style={styles.info}>⏱ {item.duration} мүнөт</Text>
              </View>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteTest(item.id)}
              >
                <Text style={styles.deleteText}>Тестти өчүрүү</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add Test Modal */}

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackground}>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modal}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Жаңы тест</Text>

                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Text style={styles.close}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>Тесттин аталышы</Text>
              <TextInput
                style={styles.input}
                placeholder="Мисалы: Python тест"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.label}>Курс</Text>
              <TextInput
                style={styles.input}
                placeholder="Мисалы: Python негиздери"
                value={course}
                onChangeText={setCourse}
              />

              <Text style={styles.label}>Суроолордун саны</Text>
              <TextInput
                style={styles.input}
                placeholder="Мисалы: 15"
                keyboardType="numeric"
                value={questions}
                onChangeText={setQuestions}
              />

              <Text style={styles.label}>Убакыт (мүнөт)</Text>
              <TextInput
                style={styles.input}
                placeholder="Мисалы: 30"
                keyboardType="numeric"
                value={duration}
                onChangeText={setDuration}
              />

              <TouchableOpacity style={styles.saveButton} onPress={addTest}>
                <Text style={styles.saveText}>Тестти сактоо</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelText}>Жабуу</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Bottom Navigation */}

      <View style={styles.bottom}>
        <TouchableOpacity onPress={() => router.replace("/")}>
          <Text style={styles.bottomText}>Башкы бет</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/courses")}>
          <Text style={styles.bottomText}>Курстар</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/homework")}>
          <Text style={styles.bottomText}>Тапшырмалар</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/students")}>
          <Text style={styles.bottomText}>Студенттер</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    paddingTop: 50,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  header: {
    paddingHorizontal: 20,
  },
  back: {
    color: "#2463A6",
    marginBottom: 20,
    fontSize: 15,
  },
  logo: {
    color: "#2463A6",
    fontSize: 17,
    fontWeight: "bold",
  },
  heading: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#172B4D",
    marginTop: 20,
  },
  subtitle: {
    color: "#777",
    marginTop: 7,
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    marginTop: 25,
  },
  statCard: {
    width: "48%",
    backgroundColor: "white",
    padding: 20,
    borderRadius: 15,
  },
  number: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#2463A6",
  },
  statText: {
    color: "#777",
    marginTop: 5,
    fontSize: 12,
  },
  addButton: {
    backgroundColor: "#2463A6",
    margin: 15,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  addButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 15,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    margin: 20,
    color: "#172B4D",
  },
  testCard: {
    backgroundColor: "white",
    marginHorizontal: 15,
    marginBottom: 15,
    padding: 18,
    borderRadius: 15,
  },
  testIcon: {
    width: 45,
    height: 45,
    backgroundColor: "#E8F1FF",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  iconText: {
    fontSize: 23,
  },
  testTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#172B4D",
    marginTop: 13,
  },
  course: {
    color: "#2463A6",
    marginTop: 6,
    fontSize: 13,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 17,
  },
  info: {
    fontSize: 12,
    color: "#777",
  },
  deleteButton: {
    borderTopWidth: 1,
    borderTopColor: "#EEF0F4",
    marginTop: 15,
    paddingTop: 13,
  },
  deleteText: {
    color: "#D94848",
    fontWeight: "bold",
    textAlign: "center",
  },
  empty: {
    textAlign: "center",
    color: "#888",
    marginTop: 30,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  modal: {
    backgroundColor: "white",
    padding: 22,
    borderRadius: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#172B4D",
  },
  close: {
    fontSize: 22,
    color: "#777",
  },
  label: {
    color: "#777",
    marginTop: 12,
    fontSize: 13,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E0E5ED",
    borderRadius: 10,
    padding: 13,
    marginTop: 7,
    fontSize: 14,
    color: "#172B4D",
  },
  saveButton: {
    backgroundColor: "#2463A6",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 22,
  },
  saveText: {
    color: "white",
    fontWeight: "bold",
  },
  cancelButton: {
    padding: 12,
    alignItems: "center",
  },
  cancelText: {
    color: "#777",
  },
  bottom: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "white",
    paddingVertical: 17,
  },
  bottomText: {
    color: "#777",
    fontSize: 11,
  },
});
