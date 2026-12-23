import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { canManageTests, useRequiredUser } from '../../auth/AuthContext';
import { QuestionEditorModal } from '../../components/QuestionEditorModal';
import { getTest, saveTest } from '../../data/testsRepo';
import { validateTest } from '../../domain/validation';
import { colors, radius, spacing, typeLabels } from '../../theme';
import type { Question, TestInput } from '../../types';

/** Тесттин метаси + суроолорунун тизмеси. Суроо түзөтүү модалда ачылат. */
export function TestEditorScreen() {
  const { testId } = useLocalSearchParams<{ testId?: string }>();
  const user = useRequiredUser();
  const allowed = canManageTests(user.role);

  const [loaded, setLoaded] = useState(!testId);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeLimitMin, setTimeLimitMin] = useState('');
  const [passScore, setPassScore] = useState('60');
  const [questions, setQuestions] = useState<Question[]>([]);
  /** null = модал жабык; index null = жаңы суроо */
  const [editing, setEditing] = useState<{ index: number | null } | null>(null);

  useEffect(() => {
    if (!testId || !allowed) return;
    getTest(testId).then((t) => {
      if (!t) {
        Alert.alert('Катаа', 'Тест табылган жок');
        router.back();
        return;
      }
      setTitle(t.title);
      setDescription(t.description);
      setTimeLimitMin(t.timeLimitSec ? String(t.timeLimitSec / 60) : '');
      setPassScore(String(t.passScore));
      setQuestions(t.questions);
      setLoaded(true);
    });
  }, [testId, allowed]);

  if (!allowed) return <Text style={styles.denied}>Бул бөлүмгө мугалим же админ гана кире алат.</Text>;
  if (!loaded) return <ActivityIndicator style={styles.loader} color={colors.primary} />;

  const editingQuestion = editing && editing.index !== null ? questions[editing.index] : null;

  const onSaveQuestion = (q: Question) => {
    setQuestions((list) => {
      if (editing && editing.index !== null) {
        return list.map((item, i) => (i === editing.index ? q : item));
      }
      return [...list, q];
    });
    setEditing(null);
  };

  const removeQuestion = (index: number) => {
    setQuestions((list) => list.filter((_, i) => i !== index));
  };

  const move = (index: number, dir: -1 | 1) => {
    setQuestions((list) => {
      const j = index + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  };

  const save = async () => {
    const minutes = timeLimitMin.trim();
    const input: TestInput = {
      title: title.trim(),
      description: description.trim(),
      timeLimitSec: minutes === '' || Number(minutes) === 0 ? null : Math.round(Number(minutes) * 60),
      passScore: Number(passScore),
      questions,
    };

    const errors = validateTest(input);
    if (errors.length > 0) {
      Alert.alert('Текшерүү', errors.join('\n'));
      return;
    }

    setSaving(true);
    try {
      await saveTest(testId ?? null, input);
      router.back();
    } catch (e) {
      Alert.alert('Катаа', String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Аталышы</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} />

        <Text style={styles.label}>Сүрөттөмө</Text>
        <TextInput style={[styles.input, styles.multiline]} value={description} onChangeText={setDescription} multiline />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Убакыт (мүн.)</Text>
            <TextInput
              style={styles.input}
              value={timeLimitMin}
              onChangeText={setTimeLimitMin}
              keyboardType="number-pad"
              placeholder="Чектөөсүз"
              placeholderTextColor={colors.muted}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Өтүү балл (%)</Text>
            <TextInput style={styles.input} value={passScore} onChangeText={setPassScore} keyboardType="number-pad" />
          </View>
        </View>

        <Text style={[styles.label, styles.section]}>Суроолор ({questions.length})</Text>
        {questions.map((q, i) => (
          <View key={q.id} style={styles.qCard}>
            <Text style={styles.qMeta}>
              {i + 1}-суроо • {typeLabels[q.type]} • {q.points} упай
            </Text>
            <Text style={styles.qPrompt}>{q.prompt || '(бош)'}</Text>
            <View style={styles.qActions}>
              <Pressable onPress={() => move(i, -1)} hitSlop={8}>
                <Text style={styles.action}>↑</Text>
              </Pressable>
              <Pressable onPress={() => move(i, 1)} hitSlop={8}>
                <Text style={styles.action}>↓</Text>
              </Pressable>
              <Pressable onPress={() => setEditing({ index: i })}>
                <Text style={styles.action}>Өзгөртүү</Text>
              </Pressable>
              <Pressable onPress={() => removeQuestion(i)}>
                <Text style={[styles.action, styles.danger]}>Өчүрүү</Text>
              </Pressable>
            </View>
          </View>
        ))}

        <Pressable style={styles.addBtn} onPress={() => setEditing({ index: null })}>
          <Text style={styles.addText}>+ Суроо кошуу</Text>
        </Pressable>

        <Pressable style={[styles.saveBtn, saving && styles.disabled]} disabled={saving} onPress={save}>
          <Text style={styles.saveText}>{saving ? 'Сакталууда…' : 'Тестти сактоо'}</Text>
        </Pressable>
      </ScrollView>

      <QuestionEditorModal
        visible={editing !== null}
        initial={editingQuestion}
        onSave={onSaveQuestion}
        onClose={() => setEditing(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  denied: { padding: spacing.xl, textAlign: 'center', color: colors.muted },
  content: { padding: spacing.lg, gap: spacing.sm, backgroundColor: colors.bg },
  label: { fontWeight: '600', color: colors.text, marginTop: spacing.sm },
  section: { marginTop: spacing.lg, fontSize: 16 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.card,
    color: colors.text,
    fontSize: 16,
  },
  multiline: { minHeight: 70, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: spacing.md },
  qCard: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  qMeta: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  qPrompt: { color: colors.text, fontSize: 15 },
  qActions: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm, alignItems: 'center' },
  action: { color: colors.primary, fontWeight: '600' },
  danger: { color: colors.danger },
  addBtn: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: radius,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  addText: { color: colors.primary, fontWeight: '700' },
  saveBtn: {
    marginTop: spacing.xl,
    backgroundColor: colors.success,
    borderRadius: radius,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.6 },
});
