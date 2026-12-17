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

const initialStudents = [
  {
    id: 1,
    name: "Айбек Токтосунов",
    phone: "+996 700 123 456",
    course: "Python негиздери",
    progress: 85,
    status: "Активдүү",
  },
  {
    id: 2,
    name: "Алина Садыкова",
    phone: "+996 555 234 567",
    course: "Backend иштеп чыгуу",
    progress: 65,
    status: "Активдүү",
  },
  {
    id: 3,
    name: "Нурбек Осмонов",
    phone: "+996 777 345 678",
    course: "Python негиздери",
    progress: 45,
    status: "Активдүү",
  },
  {
    id: 4,
    name: "Айдана Бекова",
    phone: "+996 502 456 789",
    course: "Frontend иштеп чыгуу",
    progress: 90,
    status: "Активдүү",
  },
  {
    id: 5,
    name: "Эрмек Жумабеков",
    phone: "+996 707 567 890",
    course: "Backend иштеп чыгуу",
    progress: 30,
    status: "Активдүү",
  },
];

export default function Students() {
  const router = useRouter();

  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("all");

  const averageProgress = students.length
    ? Math.round(
        students.reduce((sum, item) => sum + item.progress, 0) /
          students.length,
      )
    : 0;

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      student.course.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "high" && student.progress >= 70) ||
      (filter === "low" && student.progress < 70);

    return matchesSearch && matchesFilter;
  });

  const deleteStudent = (id) => {
    Alert.alert(
      "Студентти өчүрүү",
      "Бул студентти тизмеден өчүрүүнү каалайсызбы?",
      [
        {
          text: "Жок",
          style: "cancel",
        },
        {
          text: "Ооба",
          style: "destructive",
          onPress: () => {
            setStudents((prev) => prev.filter((item) => item.id !== id));
            setSelected(null);
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      {/* MAIN SCROLLVIEW */}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Артка</Text>
          </TouchableOpacity>

          <Text style={styles.logo}>IT ADIS ACADEMY</Text>

          <Text style={styles.title}>Студенттер</Text>

          <Text style={styles.subtitle}>Студенттерди башкаруу бөлүмү</Text>
        </View>

        {/* STATISTICS */}

        <View style={styles.stats}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{students.length}</Text>
            <Text style={styles.statText}>Бардык студенттер</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#20A36B" }]}>
              {students.filter((s) => s.status === "Активдүү").length}
            </Text>
            <Text style={styles.statText}>Активдүү</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#E99B28" }]}>
              {averageProgress}%
            </Text>
            <Text style={styles.statText}>Орточо прогресс</Text>
          </View>
        </View>

        {/* SEARCH */}

        <Text style={styles.sectionTitle}>Студенттердин тизмеси</Text>

        <TextInput
          style={styles.search}
          placeholder="Студентти издөө..."
          value={search}
          onChangeText={setSearch}
        />

        {/* FILTERS */}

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
              Баары
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterButton,
              filter === "high" && styles.activeFilter,
            ]}
            onPress={() => setFilter("high")}
          >
            <Text
              style={[
                styles.filterText,
                filter === "high" && styles.activeFilterText,
              ]}
            >
              70%+
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterButton,
              filter === "low" && styles.activeFilter,
            ]}
            onPress={() => setFilter("low")}
          >
            <Text
              style={[
                styles.filterText,
                filter === "low" && styles.activeFilterText,
              ]}
            >
              70% төмөн
            </Text>
          </TouchableOpacity>
        </View>

        {/* STUDENTS LIST */}

        {filteredStudents.length === 0 ? (
          <Text style={styles.empty}>Студент табылган жок.</Text>
        ) : (
          filteredStudents.map((student) => (
            <TouchableOpacity
              key={student.id}
              style={styles.studentCard}
              onPress={() => setSelected(student)}
            >
              <View style={styles.cardHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {student.name.charAt(0)}
                  </Text>
                </View>

                <View style={styles.studentInfo}>
                  <Text style={styles.studentName}>{student.name}</Text>

                  <Text style={styles.phone}>{student.phone}</Text>
                </View>

                <Text style={styles.arrow}>›</Text>
              </View>

              <View style={styles.line} />

              <Text style={styles.course}>{student.course}</Text>

              <View style={styles.progressHeader}>
                <Text style={styles.progressText}>Окуу прогресси</Text>

                <Text style={styles.progressNumber}>{student.progress}%</Text>
              </View>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${student.progress}%` },
                  ]}
                />
              </View>

              <Text style={styles.status}>● {student.status}</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* STUDENT PROFILE MODAL */}

      <Modal
        visible={selected !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modal}>
            {selected && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Студенттин профили</Text>

                  <TouchableOpacity onPress={() => setSelected(null)}>
                    <Text style={styles.close}>✕</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.bigAvatar}>
                  <Text style={styles.bigAvatarText}>
                    {selected.name.charAt(0)}
                  </Text>
                </View>

                <Text style={styles.modalName}>{selected.name}</Text>

                <Text style={styles.modalInfo}>{selected.phone}</Text>

                <View style={styles.detailBox}>
                  <Text style={styles.detailLabel}>Курс</Text>

                  <Text style={styles.detailValue}>{selected.course}</Text>

                  <Text style={styles.detailLabel}>Прогресс</Text>

                  <Text style={styles.detailValue}>{selected.progress}%</Text>

                  <Text style={styles.detailLabel}>Статус</Text>

                  <Text style={styles.detailValue}>{selected.status}</Text>
                </View>

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setSelected(null)}
                >
                  <Text style={styles.closeButtonText}>Жабуу</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteStudent(selected.id)}
                >
                  <Text style={styles.deleteText}>Студентти өчүрүү</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* BOTTOM NAVIGATION */}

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
          <Text style={styles.activeBottom}>Студенттер</Text>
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

  title: {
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
    width: "31%",
    backgroundColor: "white",
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: "center",
  },

  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2463A6",
  },

  statText: {
    color: "#777",
    fontSize: 11,
    marginTop: 5,
    textAlign: "center",
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    margin: 20,
    color: "#172B4D",
  },

  search: {
    backgroundColor: "white",
    marginHorizontal: 15,
    padding: 15,
    borderRadius: 12,
    fontSize: 14,
  },

  filters: {
    flexDirection: "row",
    gap: 8,
    margin: 15,
  },

  filterButton: {
    flex: 1,
    padding: 11,
    backgroundColor: "white",
    borderRadius: 10,
    alignItems: "center",
  },

  activeFilter: {
    backgroundColor: "#2463A6",
  },

  filterText: {
    fontSize: 12,
    color: "#555",
  },

  activeFilterText: {
    color: "white",
    fontWeight: "bold",
  },

  studentCard: {
    backgroundColor: "white",
    marginHorizontal: 15,
    marginBottom: 13,
    padding: 17,
    borderRadius: 15,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 45,
    height: 45,
    borderRadius: 25,
    backgroundColor: "#E8F1FF",
    justifyContent: "center",
    alignItems: "center",
  },

  avatarText: {
    fontSize: 20,
    color: "#2463A6",
    fontWeight: "bold",
  },

  studentInfo: {
    flex: 1,
    marginLeft: 12,
  },

  studentName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#172B4D",
  },

  phone: {
    fontSize: 12,
    color: "#888",
    marginTop: 5,
  },

  arrow: {
    fontSize: 25,
    color: "#999",
  },

  line: {
    height: 1,
    backgroundColor: "#EEF0F4",
    marginVertical: 15,
  },

  course: {
    color: "#2463A6",
    fontSize: 13,
    fontWeight: "600",
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 15,
    marginBottom: 8,
  },

  progressText: {
    color: "#777",
    fontSize: 12,
  },

  progressNumber: {
    color: "#20A36B",
    fontWeight: "bold",
    fontSize: 12,
  },

  progressBackground: {
    height: 7,
    backgroundColor: "#E9EDF3",
    borderRadius: 10,
    overflow: "hidden",
  },

  progressFill: {
    height: 7,
    backgroundColor: "#2463A6",
    borderRadius: 10,
  },

  status: {
    color: "#20A36B",
    fontSize: 12,
    marginTop: 13,
  },

  empty: {
    textAlign: "center",
    marginTop: 30,
    color: "#888",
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
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#172B4D",
  },

  close: {
    fontSize: 22,
    color: "#777",
  },

  bigAvatar: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: "#E8F1FF",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 20,
  },

  bigAvatarText: {
    fontSize: 32,
    color: "#2463A6",
    fontWeight: "bold",
  },

  modalName: {
    textAlign: "center",
    fontSize: 19,
    fontWeight: "bold",
    marginTop: 12,
    color: "#172B4D",
  },

  modalInfo: {
    textAlign: "center",
    color: "#888",
    marginTop: 5,
  },

  detailBox: {
    backgroundColor: "#F5F7FB",
    padding: 15,
    borderRadius: 12,
    marginTop: 20,
  },

  detailLabel: {
    fontSize: 12,
    color: "#888",
    marginTop: 8,
  },

  detailValue: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#172B4D",
    marginTop: 4,
  },

  closeButton: {
    backgroundColor: "#2463A6",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 20,
  },

  closeButtonText: {
    color: "white",
    fontWeight: "bold",
  },

  deleteButton: {
    padding: 13,
    alignItems: "center",
  },

  deleteText: {
    color: "#D94848",
    fontWeight: "bold",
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

  activeBottom: {
    color: "#2463A6",
    fontWeight: "bold",
    fontSize: 11,
  },
});
