import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";

const initialHomework = [
  {
    id: 1,
    name: "Айбек Токтосунов",
    course: "Python негиздери",
    task: "Python'до калькулятор түзүү",
    date: "16.12.2026",
    status: "pending",
    grade: "",
    comment: "",
  },
  {
    id: 2,
    name: "Алина Садыкова",
    course: "Backend иштеп чыгуу",
    task: "REST API түзүү",
    date: "15.12.2026",
    status: "pending",
    grade: "",
    comment: "",
  },
  {
    id: 3,
    name: "Нурбек Осмонов",
    course: "Python негиздери",
    task: "List жана Dictionary менен иштөө",
    date: "14.12.2026",
    status: "checked",
    grade: "95",
    comment: "Абдан жакшы аткарылган!",
  },
  {
    id: 4,
    name: "Айдана Бекова",
    course: "Backend иштеп чыгуу",
    task: "Node.js боюнча практика",
    date: "13.12.2026",
    status: "pending",
    grade: "",
    comment: "",
  },
];

export default function Homework() {
  const router = useRouter();

  const [homeworks, setHomeworks] = useState(initialHomework);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [grade, setGrade] = useState("");
  const [comment, setComment] = useState("");

  const pendingCount = homeworks.filter(
    (item) => item.status === "pending",
  ).length;

  const checkedCount = homeworks.filter(
    (item) => item.status === "checked",
  ).length;

  const filteredHomework = homeworks.filter((item) => {
    if (filter === "pending") return item.status === "pending";
    if (filter === "checked") return item.status === "checked";
    return true;
  });

  const openHomework = (item) => {
    setSelected(item);
    setGrade(item.grade);
    setComment(item.comment);
  };

  const saveReview = () => {
    if (!grade.trim()) {
      Alert.alert("Ката", "Студентке баа коюңуз!");
      return;
    }

    const numericGrade = Number(grade);

    if (
      !Number.isInteger(numericGrade) ||
      numericGrade < 0 ||
      numericGrade > 100
    ) {
      Alert.alert("Ката", "Баа 0дөн 100гө чейин болушу керек.");
      return;
    }

    setHomeworks((previous) =>
      previous.map((item) =>
        item.id === selected.id
          ? {
              ...item,
              status: "checked",
              grade: grade,
              comment: comment,
            }
          : item,
      ),
    );

    setSelected(null);

    Alert.alert("Ийгиликтүү!", "Тапшырма текшерилди.");
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Артка</Text>
          </TouchableOpacity>

          <Text style={styles.logo}>IT ADIS ACADEMY</Text>
          <Text style={styles.title}>Тапшырмаларды текшерүү</Text>
          <Text style={styles.subtitle}>
            Студенттердин тапшырмаларын башкаруу
          </Text>
        </View>

        {/* Статистика */}

        <View style={styles.stats}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{homeworks.length}</Text>
            <Text style={styles.statText}>Бардыгы</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#E99B28" }]}>
              {pendingCount}
            </Text>
            <Text style={styles.statText}>Күтүүдө</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#20A36B" }]}>
              {checkedCount}
            </Text>
            <Text style={styles.statText}>Текшерилди</Text>
          </View>
        </View>

        {/* Фильтр */}

        <Text style={styles.sectionTitle}>Бардык тапшырмалар</Text>

        <View style={styles.filters}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              filter === "all" && styles.activeFilter,
            ]}
            onPress={() => setFilter("all")}
          >
            <Text
              style={[
                styles.filterText,
                filter === "all" && styles.activeFilterText,
              ]}
            >
              Бардыгы
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterButton,
              filter === "pending" && styles.activeFilter,
            ]}
            onPress={() => setFilter("pending")}
          >
            <Text
              style={[
                styles.filterText,
                filter === "pending" && styles.activeFilterText,
              ]}
            >
              Күтүүдө
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterButton,
              filter === "checked" && styles.activeFilter,
            ]}
            onPress={() => setFilter("checked")}
          >
            <Text
              style={[
                styles.filterText,
                filter === "checked" && styles.activeFilterText,
              ]}
            >
              Текшерилди
            </Text>
          </TouchableOpacity>
        </View>

        {/* Тапшырмалар */}

        {filteredHomework.length === 0 ? (
          <Text style={styles.empty}>Азырынча тапшырмалар жок.</Text>
        ) : (
          filteredHomework.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.homeworkCard}
              onPress={() => openHomework(item)}
            >
              <View style={styles.cardTop}>
                <Text style={styles.studentName}>{item.name}</Text>

                <View
                  style={[
                    styles.badge,
                    item.status === "pending"
                      ? styles.pendingBadge
                      : styles.checkedBadge,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      {
                        color:
                          item.status === "pending" ? "#B87513" : "#168451",
                      },
                    ]}
                  >
                    {item.status === "pending" ? "Күтүүдө" : "Текшерилди"}
                  </Text>
                </View>
              </View>

              <Text style={styles.course}>{item.course}</Text>

              <Text style={styles.task}>{item.task}</Text>

              <View style={styles.cardBottom}>
                <Text style={styles.date}>📅 {item.date}</Text>

                {item.status === "checked" ? (
                  <Text style={styles.grade}>Баа: {item.grade}/100</Text>
                ) : (
                  <Text style={styles.reviewLink}>Текшерүү →</Text>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Тапшырманы текшерүү Modal */}

      <Modal
        visible={selected !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Тапшырманы текшерүү</Text>

              <TouchableOpacity onPress={() => setSelected(null)}>
                <Text style={styles.close}>✕</Text>
              </TouchableOpacity>
            </View>

            {selected && (
              <>
                <Text style={styles.label}>Студент</Text>
                <Text style={styles.value}>{selected.name}</Text>

                <Text style={styles.label}>Курс</Text>
                <Text style={styles.value}>{selected.course}</Text>

                <Text style={styles.label}>Тапшырма</Text>
                <Text style={styles.value}>{selected.task}</Text>

                <Text style={styles.label}>Баа (0–100)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Мисалы: 95"
                  keyboardType="numeric"
                  value={grade}
                  onChangeText={setGrade}
                  maxLength={3}
                />

                <Text style={styles.label}>Комментарий</Text>
                <TextInput
                  style={[styles.input, styles.commentInput]}
                  placeholder="Студентке комментарий жазыңыз..."
                  value={comment}
                  onChangeText={setComment}
                  multiline
                />

                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={saveReview}
                >
                  <Text style={styles.saveButtonText}>Текшерүүнү сактоо</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setSelected(null)}
                >
                  <Text style={styles.cancelText}>Жабуу</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Төмөнкү навигация */}

      <View style={styles.bottom}>
        <TouchableOpacity onPress={() => router.replace("/")}>
          <Text style={styles.bottomText}>Башкы бет</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/courses")}>
          <Text style={styles.bottomText}>Курстар</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/homework")}>
          <Text style={styles.activeBottom}>Тапшырмалар</Text>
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
  header: {
    paddingHorizontal: 20,
  },
  back: {
    color: "#2463A6",
    fontSize: 15,
    marginBottom: 20,
  },
  logo: {
    color: "#2463A6",
    fontSize: 17,
    fontWeight: "bold",
  },
  title: {
    fontSize: 23,
    fontWeight: "bold",
    marginTop: 20,
    color: "#172B4D",
  },
  subtitle: {
    color: "#778196",
    marginTop: 7,
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    marginTop: 25,
  },
  statCard: {
    width: "31%",
    backgroundColor: "white",
    paddingVertical: 18,
    alignItems: "center",
    borderRadius: 15,
  },
  statNumber: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#2463A6",
  },
  statText: {
    fontSize: 12,
    color: "#777",
    marginTop: 5,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    margin: 20,
    color: "#172B4D",
  },
  filters: {
    flexDirection: "row",
    paddingHorizontal: 15,
    gap: 7,
    marginBottom: 15,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: "white",
    alignItems: "center",
  },
  activeFilter: {
    backgroundColor: "#2463A6",
  },
  filterText: {
    fontSize: 12,
    color: "#555",
    fontWeight: "600",
  },
  activeFilterText: {
    color: "white",
  },
  homeworkCard: {
    backgroundColor: "white",
    marginHorizontal: 15,
    marginBottom: 13,
    padding: 17,
    borderRadius: 15,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  studentName: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#172B4D",
    flex: 1,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pendingBadge: {
    backgroundColor: "#FFF1D8",
  },
  checkedBadge: {
    backgroundColor: "#DDF7E9",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  course: {
    color: "#2463A6",
    marginTop: 12,
    fontSize: 13,
  },
  task: {
    color: "#444",
    marginTop: 8,
    fontSize: 14,
  },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 17,
  },
  date: {
    color: "#999",
    fontSize: 12,
  },
  grade: {
    color: "#168451",
    fontWeight: "bold",
    fontSize: 13,
  },
  reviewLink: {
    color: "#2463A6",
    fontWeight: "bold",
    fontSize: 13,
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
    padding: 20,
  },
  modal: {
    backgroundColor: "white",
    padding: 22,
    borderRadius: 20,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#172B4D",
  },
  close: {
    fontSize: 22,
    color: "#777",
  },
  label: {
    color: "#777",
    fontSize: 13,
    marginTop: 12,
  },
  value: {
    color: "#172B4D",
    fontSize: 15,
    fontWeight: "600",
    marginTop: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E0E5ED",
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
    fontSize: 15,
    color: "#172B4D",
  },
  commentInput: {
    height: 85,
    textAlignVertical: "top",
  },
  saveButton: {
    backgroundColor: "#2463A6",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 22,
  },
  saveButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 15,
  },
  cancelButton: {
    alignItems: "center",
    padding: 12,
    marginTop: 5,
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
    fontSize: 12,
  },
  activeBottom: {
    color: "#2463A6",
    fontWeight: "bold",
    fontSize: 12,
  },
});
