import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AnswerValue, Question, QuestionType } from '../lib/api';
import { Palette, useTheme } from '../theme/theme';
import { Card } from './ui';

const TYPE_LABEL: Record<QuestionType, string> = {
  single: 'Бир жооптуу',
  multiple: 'Бир нече жооптуу',
  text: 'Тексттик жооп',
};

interface Props {
  question: Question;
  index: number;
  total: number;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
}

export default function QuestionCard({ question, index, total, value, onChange }: Props) {
  const { c, common } = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const selected = Array.isArray(value) ? value : [];
  const isRadio = question.type === 'single';

  const toggle = (optionId: string) => {
    if (isRadio) {
      onChange([optionId]);
      return;
    }
    onChange(selected.includes(optionId) ? selected.filter(id => id !== optionId) : [...selected, optionId]);
  };

  return (
    <Card>
      <View style={styles.header}>
        <Text style={styles.meta}>
          {index}-суроо • {TYPE_LABEL[question.type]}
        </Text>
        <Text style={styles.meta}>
          {index} / {total}
        </Text>
      </View>
      <Text style={styles.body}>{question.body}</Text>

      {question.type === 'text' ? (
        <TextInput
          style={[common.input, styles.textArea]}
          value={typeof value === 'string' ? value : ''}
          onChangeText={onChange}
          placeholder="Жообуңузду жазыңыз"
          placeholderTextColor={c.muted}
          multiline
        />
      ) : (
        question.options.map(opt => {
          const on = selected.includes(opt.id);
          return (
            <Pressable
              key={opt.id}
              onPress={() => toggle(opt.id)}
              accessibilityRole={isRadio ? 'radio' : 'checkbox'}
              accessibilityState={{ checked: on }}
              style={[styles.option, on && styles.optionOn]}>
              <View style={[styles.mark, isRadio ? styles.radio : styles.checkbox, on && styles.markOn]}>
                {on && <Text style={styles.tick}>✓</Text>}
              </View>
              <Text style={styles.optionText}>{opt.text}</Text>
            </Pressable>
          );
        })
      )}
    </Card>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    meta: { fontSize: 13, color: c.accent, fontWeight: '600' },
    body: { fontSize: 18, color: c.text, fontWeight: '600', lineHeight: 26, marginBottom: 14 },
    textArea: { minHeight: 100, textAlignVertical: 'top' },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: 14,
      padding: 14,
      marginBottom: 8,
    },
    optionOn: { borderColor: c.accent, backgroundColor: c.selected },
    mark: {
      width: 22,
      height: 22,
      borderWidth: 2,
      borderColor: c.muted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radio: { borderRadius: 11 },
    checkbox: { borderRadius: 6 },
    markOn: { backgroundColor: c.accent, borderColor: c.accent },
    tick: { color: c.onAccent, fontSize: 13, fontWeight: '800' },
    optionText: { flex: 1, marginLeft: 12, fontSize: 16, color: c.text },
  });
