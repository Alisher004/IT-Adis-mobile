import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { codeFont, colors, radius, spacing, typeLabels } from '../theme';
import type { AnswerValue, Question } from '../types';

interface Props {
  index: number;
  total: number;
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
}

/** Бир суроо: single (радио), multiple (чекбокс) же text (талаа). */
export function QuestionView({ index, total, question, value, onChange }: Props) {
  const selected = value && 'optionIds' in value ? value.optionIds : [];
  const text = value && 'text' in value ? value.text : '';
  const isMultiple = question.type === 'multiple';

  const toggleOption = (optionId: string) => {
    if (question.type === 'single') {
      onChange({ optionIds: [optionId] });
      return;
    }
    const next = selected.includes(optionId)
      ? selected.filter((id) => id !== optionId)
      : [...selected, optionId];
    onChange({ optionIds: next });
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.kind}>
          {index + 1}-суроо • {typeLabels[question.type]}
        </Text>
        <Text style={styles.counter}>
          {index + 1} / {total}
        </Text>
      </View>

      <Text style={styles.prompt}>{question.prompt}</Text>

      {question.type === 'text' ? (
        <TextInput
          style={styles.textInput}
          value={text}
          onChangeText={(t) => onChange({ text: t })}
          placeholder="Жообуңузду жазыңыз"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
        />
      ) : (
        question.options.map((option) => {
          const checked = selected.includes(option.id);
          return (
            <Pressable
              key={option.id}
              onPress={() => toggleOption(option.id)}
              accessibilityRole={isMultiple ? 'checkbox' : 'radio'}
              accessibilityState={{ checked }}
              style={[styles.option, checked && styles.optionChecked]}
            >
              <View style={[isMultiple ? styles.checkbox : styles.radio, checked && styles.marked]}>
                {checked && (isMultiple ? <Text style={styles.check}>✓</Text> : <View style={styles.dot} />)}
              </View>
              <Text style={styles.optionText}>{option.label}</Text>
            </Pressable>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kind: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  counter: { color: colors.muted, fontSize: 13 },
  prompt: { color: colors.text, fontSize: 18, lineHeight: 26, fontWeight: '500' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  optionChecked: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionText: { flex: 1, fontFamily: codeFont, fontSize: 16, color: colors.text },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marked: { borderColor: colors.primary, backgroundColor: colors.primary },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFFFFF' },
  check: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  textInput: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontFamily: codeFont,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.bg,
  },
});
