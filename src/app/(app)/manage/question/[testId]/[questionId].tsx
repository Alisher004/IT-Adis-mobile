import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCurrentUser } from '@/auth/AuthContext';
import { getQuestionForEditing, saveQuestion } from '@/db/repository';
import { t } from '@/i18n/ky';
import type { Option, Question, QuestionType } from '@/types';
import { newId } from '@/utils/id';
import { Button, Card, Field, Message } from '@/ui/components';
import { describeError, showError } from '@/ui/alerts';
import { colors, spacing } from '@/ui/theme';

export default function QuestionEditorScreen() {
  const { testId, questionId } = useLocalSearchParams<{ testId: string; questionId: string }>();
  const user = useCurrentUser();
  const router = useRouter();
  const isNew = questionId === 'new';

  // Существующий вопрос загружается один раз при открытии; для нового форма пустая.
  const [initial] = useState<{ question: Question | null; error: string | null }>(() => {
    if (isNew || user.role !== 'teacher') return { question: null, error: null };
    try {
      const question = getQuestionForEditing(user, testId, questionId);
      return question
        ? { question, error: null }
        : { question: null, error: t.common.notFound };
    } catch (e) {
      return { question: null, error: describeError(e) };
    }
  });

  const [text, setText] = useState(initial.question?.text ?? '');
  const [type, setType] = useState<QuestionType>(initial.question?.type ?? 'single');
  const [points, setPoints] = useState(String(initial.question?.points ?? 1));
  const [options, setOptions] = useState<Option[]>(
    () => initial.question?.options ?? [newOption(), newOption()],
  );
  const error = initial.error;

  if (user.role !== 'teacher') return <Message text={t.manage.teacherOnly} />;
  if (error) return <Message text={error} />;

  function setOptionText(id: string, value: string) {
    setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, text: value } : o)));
  }

  function toggleCorrect(id: string) {
    setOptions((prev) =>
      prev.map((o) => {
        if (o.id !== id) return type === 'single' ? { ...o, isCorrect: false } : o;
        return { ...o, isCorrect: !o.isCorrect };
      }),
    );
  }

  function removeOption(id: string) {
    setOptions((prev) => prev.filter((o) => o.id !== id));
  }

  function onSave() {
    try {
      saveQuestion(user, testId, {
        id: isNew ? newId() : questionId,
        text,
        type,
        points: Number(points),
        options,
      });
      router.back();
    } catch (e) {
      showError(e);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: isNew ? t.manage.newQuestion : t.manage.editQuestion }} />
      <ScrollView contentContainerStyle={styles.container}>
        <Card>
          <Field label={t.manage.questionText} value={text} onChangeText={setText} multiline />

          <Text style={styles.label}>{t.manage.type}</Text>
          <View style={styles.row}>
            {(['single', 'multiple'] as const).map((value) => (
              <Pressable
                key={value}
                onPress={() => setType(value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: type === value }}
                style={[styles.chip, type === value && styles.chipActive]}
              >
                <Text style={[styles.chipText, type === value && styles.chipTextActive]}>
                  {value === 'single' ? t.quiz.single : t.quiz.multiple}
                </Text>
              </Pressable>
            ))}
          </View>

          <Field
            label={t.manage.points}
            value={points}
            onChangeText={setPoints}
            keyboardType="number-pad"
          />
        </Card>

        <Text style={styles.sectionTitle}>{t.manage.options}</Text>
        {options.map((option, index) => (
          <Card key={option.id}>
            <Field
              label={`${t.manage.optionPlaceholder} ${index + 1}`}
              value={option.text}
              onChangeText={(value) => setOptionText(option.id, value)}
            />
            <View style={styles.row}>
              <Pressable
                onPress={() => toggleCorrect(option.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: option.isCorrect }}
                style={[styles.chip, option.isCorrect && styles.correctChip]}
              >
                <Text style={[styles.chipText, option.isCorrect && styles.correctChipText]}>
                  {option.isCorrect ? `✓ ${t.manage.correct}` : t.manage.correct}
                </Text>
              </Pressable>
              <Pressable onPress={() => removeOption(option.id)} accessibilityRole="button" style={styles.chip}>
                <Text style={[styles.chipText, { color: colors.red }]}>{t.manage.removeOption}</Text>
              </Pressable>
            </View>
          </Card>
        ))}

        <Button
          title={t.manage.addOption}
          variant="secondary"
          onPress={() => setOptions((prev) => [...prev, newOption()])}
        />
        <Button title={t.common.save} onPress={onSave} />
      </ScrollView>
    </>
  );
}

function newOption(): Option {
  return { id: newId(), text: '', isCorrect: false };
}

const styles = StyleSheet.create({
  container: { padding: spacing, gap: 12 },
  label: { color: colors.muted, fontSize: 14, fontWeight: '500' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 8 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { borderColor: colors.blue, backgroundColor: colors.blueBg },
  chipText: { color: colors.text, fontWeight: '600' },
  chipTextActive: { color: colors.blue },
  correctChip: { borderColor: colors.success, backgroundColor: colors.successBg },
  correctChipText: { color: colors.success },
});
