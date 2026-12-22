import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCurrentUser } from '@/auth/AuthContext';
import { deleteQuestion, deleteTest, getTestForEditing, saveTest } from '@/db/repository';
import { t } from '@/i18n/ky';
import type { Question } from '@/types';
import { Button, Card, Field, Message } from '@/ui/components';
import { showError } from '@/ui/alerts';
import { colors, spacing } from '@/ui/theme';

export default function TestEditorScreen() {
  const { testId } = useLocalSearchParams<{ testId: string }>();
  const user = useCurrentUser();
  const router = useRouter();
  const isNew = testId === 'new';

  // ID созданного теста; для нового теста появляется после первого сохранения.
  const [currentId, setCurrentId] = useState<string | null>(isNew ? null : testId);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [passing, setPassing] = useState('70');
  const [questions, setQuestions] = useState<Question[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (user.role !== 'teacher' || !currentId) return;
      try {
        const data = getTestForEditing(user, currentId);
        setTitle(data.test.title);
        setDescription(data.test.description);
        setPassing(String(data.test.passingScore));
        setQuestions(data.questions);
      } catch (e) {
        showError(e);
      }
    }, [user, currentId]),
  );

  if (user.role !== 'teacher') return <Message text={t.manage.teacherOnly} />;

  function onSave() {
    try {
      const id = saveTest(user, {
        id: currentId ?? undefined,
        title,
        description,
        passingScore: Number(passing),
      });
      if (!currentId) {
        setCurrentId(id);
        router.replace(`/manage/test/${id}`);
        return;
      }
      Alert.alert(t.manage.saved);
    } catch (e) {
      showError(e);
    }
  }

  function onDeleteTest() {
    if (!currentId) return;
    Alert.alert(t.manage.deleteTest, t.manage.deleteTestConfirm, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: () => {
          try {
            deleteTest(user, currentId);
            router.replace('/tests');
          } catch (e) {
            showError(e);
          }
        },
      },
    ]);
  }

  function onDeleteQuestion(questionId: string) {
    Alert.alert(t.common.delete, t.manage.deleteQuestionConfirm, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: () => {
          try {
            deleteQuestion(user, questionId);
            setQuestions((prev) => prev.filter((q) => q.id !== questionId));
          } catch (e) {
            showError(e);
          }
        },
      },
    ]);
  }

  return (
    <>
      <Stack.Screen options={{ title: isNew ? t.manage.newTest : t.manage.editTest }} />
      <ScrollView contentContainerStyle={styles.container}>
        <Card>
          <Field label={t.manage.title} value={title} onChangeText={setTitle} />
          <Field label={t.manage.description} value={description} onChangeText={setDescription} multiline />
          <Field
            label={t.manage.passingScore}
            value={passing}
            onChangeText={setPassing}
            keyboardType="number-pad"
          />
          <Button title={t.common.save} onPress={onSave} />
        </Card>

        <Text style={styles.sectionTitle}>{t.manage.questions}</Text>

        {!currentId && <Message text={t.manage.saveFirst} />}

        {currentId && questions.length === 0 && <Message text={t.manage.noQuestions} />}

        {questions.map((question, index) => (
          <Card key={question.id}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/manage/question/${currentId}/${question.id}`)}
            >
              <Text style={styles.questionMeta}>
                {index + 1}. {question.type === 'single' ? t.quiz.single : t.quiz.multiple} · {question.points}{' '}
                {t.common.points}
              </Text>
              <Text style={styles.questionText}>{question.text}</Text>
            </Pressable>
            <Pressable onPress={() => onDeleteQuestion(question.id)} accessibilityRole="button">
              <Text style={styles.deleteLink}>{t.common.delete}</Text>
            </Pressable>
          </Card>
        ))}

        {currentId && (
          <Button
            title={t.manage.addQuestion}
            variant="secondary"
            onPress={() => router.push(`/manage/question/${currentId}/new`)}
          />
        )}

        {currentId && (
          <Button title={t.manage.deleteTest} variant="danger" onPress={onDeleteTest} />
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing, gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 8 },
  questionMeta: { fontSize: 13, color: colors.blue, fontWeight: '600' },
  questionText: { fontSize: 15, color: colors.text, marginTop: 4 },
  deleteLink: { color: colors.red, fontWeight: '600', alignSelf: 'flex-end' },
});
