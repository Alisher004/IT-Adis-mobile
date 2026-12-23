import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { newId } from '../domain/ids';
import { validateQuestion } from '../domain/validation';
import { codeFont, colors, radius, spacing, typeLabels } from '../theme';
import type { Option, Question, QuestionType } from '../types';

interface Props {
  visible: boolean;
  /** null = жаңы суроо */
  initial: Question | null;
  onSave: (question: Question) => void;
  onClose: () => void;
}

const MAX_OPTIONS = 8;
const TYPES: QuestionType[] = ['single', 'multiple', 'text'];

/** Суроону түзөтүү/кошуу терезеси. Туура жоопту ушул жерде белгилейсиз. */
export function QuestionEditorModal({ visible, initial, onSave, onClose }: Props) {
  const [type, setType] = useState<QuestionType>('single');
  const [prompt, setPrompt] = useState('');
  const [points, setPoints] = useState('1');
  const [options, setOptions] = useState<Option[]>([]);
  const [correct, setCorrect] = useState<string[]>([]);
  const [accepted, setAccepted] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!visible) return;
    if (initial) {
      setType(initial.type);
      setPrompt(initial.prompt);
      setPoints(String(initial.points));
      setOptions(initial.options.map((o) => ({ ...o })));
      setCorrect(initial.correctOptionIds);
      setAccepted(initial.acceptedAnswers.join(', '));
    } else {
      setType('single');
      setPrompt('');
      setPoints('1');
      setOptions([
        { id: newId(), label: '' },
        { id: newId(), label: '' },
      ]);
      setCorrect([]);
      setAccepted('');
    }
    setErrors([]);
  }, [visible, initial]);

  const changeType = (next: QuestionType) => {
    setType(next);
    if (next !== 'text') {
      setOptions((o) => {
        const padded = [...o];
        while (padded.length < 2) padded.push({ id: newId(), label: '' });
        return padded;
      });
    }
    if (next === 'single') setCorrect((c) => c.slice(0, 1));
  };

  const toggleCorrect = (id: string) => {
    if (type === 'single') {
      setCorrect([id]);
      return;
    }
    setCorrect((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  };

  const updateLabel = (id: string, label: string) => {
    setOptions((o) => o.map((x) => (x.id === id ? { ...x, label } : x)));
  };

  const removeOption = (id: string) => {
    if (options.length <= 2) {
      Alert.alert('Катаа', 'Кеминде 2 вариант керек');
      return;
    }
    setOptions((o) => o.filter((x) => x.id !== id));
    setCorrect((c) => c.filter((x) => x !== id));
  };

  const addOption = () => {
    if (options.length >= MAX_OPTIONS) return;
    setOptions((o) => [...o, { id: newId(), label: '' }]);
  };

  const save = () => {
    const question: Question = {
      id: initial?.id ?? newId(),
      type,
      prompt: prompt.trim(),
      points: Number(points),
      options: type === 'text' ? [] : options.map((o) => ({ id: o.id, label: o.label.trim() })),
      correctOptionIds: type === 'text' ? [] : correct.filter((id) => options.some((o) => o.id === id)),
      acceptedAnswers:
        type === 'text'
          ? accepted
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
    };
    const found = validateQuestion(question);
    if (found.length > 0) {
      setErrors(found);
      return;
    }
    onSave(question);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.title}>{initial ? 'Суроону түзөтүү' : 'Жаңы суроо'}</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.link}>Жабуу</Text>
          </Pressable>
        </View>

        <Text style={styles.label}>Суроо түрү</Text>
        <View style={styles.chips}>
          {TYPES.map((t) => (
            <Pressable
              key={t}
              onPress={() => changeType(t)}
              style={[styles.chip, type === t && styles.chipActive]}
            >
              <Text style={[styles.chipText, type === t && styles.chipTextActive]}>{typeLabels[t]}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Суроонун тексти</Text>
        <TextInput style={[styles.input, styles.multiline]} value={prompt} onChangeText={setPrompt} multiline />

        <Text style={styles.label}>Упай</Text>
        <TextInput
          style={styles.input}
          value={points}
          onChangeText={setPoints}
          keyboardType="number-pad"
        />

        {type === 'text' ? (
          <>
            <Text style={styles.label}>Кабыл алынуучу жооптор</Text>
            <Text style={styles.hint}>Үтүр менен бөлүңүз, мисалы: len, len()</Text>
            <TextInput
              style={styles.input}
              value={accepted}
              onChangeText={setAccepted}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="len, len()"
              placeholderTextColor={colors.muted}
            />
          </>
        ) : (
          <>
            <Text style={styles.label}>
              Варианттар (туура жоопту ✓ менен белгилеңиз)
            </Text>
            {options.map((option, idx) => {
              const isCorrect = correct.includes(option.id);
              return (
                <View key={option.id} style={styles.optionRow}>
                  <Pressable
                    onPress={() => toggleCorrect(option.id)}
                    style={[styles.mark, isCorrect && styles.markActive]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isCorrect }}
                  >
                    <Text style={[styles.markText, isCorrect && styles.markTextActive]}>✓</Text>
                  </Pressable>
                  <TextInput
                    style={[styles.input, styles.optionInput]}
                    value={option.label}
                    onChangeText={(v) => updateLabel(option.id, v)}
                    placeholder={`Вариант ${idx + 1}`}
                    placeholderTextColor={colors.muted}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Pressable onPress={() => removeOption(option.id)} hitSlop={8}>
                    <Text style={styles.remove}>✕</Text>
                  </Pressable>
                </View>
              );
            })}
            <Pressable onPress={addOption} style={styles.addOption}>
              <Text style={styles.link}>+ Вариант кошуу</Text>
            </Pressable>
          </>
        )}

        {errors.length > 0 && (
          <View style={styles.errorBox}>
            {errors.map((e) => (
              <Text key={e} style={styles.errorText}>
                • {e}
              </Text>
            ))}
          </View>
        )}

        <Pressable style={styles.saveBtn} onPress={save}>
          <Text style={styles.saveText}>Суроону сактоо</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.sm, backgroundColor: colors.bg },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  label: { marginTop: spacing.md, fontWeight: '600', color: colors.text },
  hint: { color: colors.muted, fontSize: 12 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.card,
    color: colors.text,
    fontSize: 16,
    fontFamily: codeFont,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.card,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  chipText: { color: colors.muted, fontWeight: '600' },
  chipTextActive: { color: colors.primary },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  optionInput: { flex: 1 },
  mark: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  markActive: { backgroundColor: colors.success, borderColor: colors.success },
  markText: { color: colors.muted, fontWeight: '700' },
  markTextActive: { color: '#FFFFFF' },
  remove: { color: colors.danger, fontSize: 18, paddingHorizontal: 4 },
  addOption: { paddingVertical: spacing.sm },
  link: { color: colors.primary, fontWeight: '600' },
  errorBox: { backgroundColor: colors.dangerSoft, borderRadius: radius, padding: spacing.md, gap: 4, marginTop: spacing.md },
  errorText: { color: colors.danger },
  saveBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
