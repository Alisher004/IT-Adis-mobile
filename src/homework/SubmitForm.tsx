import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button, Card, Icon, Input, Text, UploadTile } from '../components';
import { useI18n } from '../i18n/I18nProvider';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, touchTarget } from '../theme/tokens';
import { submitHomework, SubmissionError } from './api';
import { pickFile, pickImage } from './pickers';
import type { Assignment, PickedFile, Submission } from './types';
import { checkFile, checkSubmission } from './validation';

type Props = { assignment: Assignment; studentId: string; previous?: Submission; onDone: () => void };

const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });

export function SubmitForm({ assignment, studentId, previous, onDone }: Props) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [file, setFile] = useState<PickedFile | null>(null);
  const [kind, setKind] = useState<'file' | 'image' | null>(null);
  const [code, setCode] = useState(previous?.code_text ?? '');
  const [comment, setComment] = useState(previous?.comment ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const choose = async (which: 'file' | 'image') => {
    setError(null);
    const picked = await (which === 'file' ? pickFile() : pickImage());
    if (!picked) return;
    const check = checkFile(picked.name, picked.size);
    if (!check.ok) return setError(t(check.reason === 'format' ? 'hw.errFormat' : 'hw.errSize'));
    setFile(picked);
    setKind(which);
  };

  const send = async () => {
    const issue = checkSubmission({ hasFile: Boolean(file || previous?.file_path), code });
    if (issue) return setError(t(issue === 'empty' ? 'hw.errEmpty' : 'hw.errCodeLong'));
    setBusy(true);
    setError(null);
    try {
      await submitHomework({ assignment, studentId, file, code, comment });
      onDone();
    } catch (e) {
      setError(e instanceof SubmissionError ? t(e.reason === 'format' ? 'hw.errFormat' : 'hw.errSize') : t('hw.errSend'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <Text variant="heading" accessibilityRole="header">{`${assignment.title} ${t('hw.submitTitle')}`}</Text>
      <View style={styles.tiles}>
        <UploadTile icon="uploadFile" label={t('hw.uploadFile')} active={kind === 'file'} disabled={busy} onPress={() => choose('file')} />
        <UploadTile icon="image" label={t('hw.uploadImage')} active={kind === 'image'} disabled={busy} onPress={() => choose('image')} />
      </View>
      {file ? (
        <View style={[styles.picked, { backgroundColor: colors.surfaceAlt }]}>
          <Text variant="label" numberOfLines={1} style={styles.pickedName}>
            {file.name}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('hw.removeFile')}
            onPress={() => {
              setFile(null);
              setKind(null);
            }}
            style={styles.remove}
          >
            <Icon name="close" size={20} />
          </Pressable>
        </View>
      ) : null}
      <Input label={t('hw.code')} value={code} onChangeText={setCode} multiline autoCapitalize="none" autoCorrect={false} style={{ minHeight: 140, fontFamily: mono }} />
      <Input label={t('hw.comment')} placeholder={t('hw.commentPlaceholder')} value={comment} onChangeText={setComment} multiline style={{ minHeight: 80 }} />
      {error ? (
        <Text tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <Button title={busy ? t('hw.sending') : t('hw.send')} icon="send" onPress={send} loading={busy} />
    </Card>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: spacing.md },
  picked: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingLeft: spacing.md },
  pickedName: { flex: 1 },
  remove: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' },
});
