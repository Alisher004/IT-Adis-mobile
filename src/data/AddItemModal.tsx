import { useState } from 'react';

import { Button, Input, Modal } from '../components';
import { useI18n } from '../i18n/I18nProvider';
import { useItems } from './ItemsProvider';

type Props = { visible: boolean; onClose: () => void; onSaved?: () => void };

export function AddItemModal({ visible, onClose, onSaved }: Props) {
  const { t } = useI18n();
  const { add } = useItems();
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const close = () => {
    setName('');
    setSubmitted(false);
    onClose();
  };

  const save = () => {
    setSubmitted(true);
    if (!name.trim()) return;
    add(name.trim());
    onSaved?.();
    close();
  };

  return (
    <Modal visible={visible} title={t('form.title')} onClose={close}>
      <Input
        label={t('form.name')}
        placeholder={t('form.namePlaceholder')}
        value={name}
        onChangeText={setName}
        onSubmitEditing={save}
        error={submitted && !name.trim() ? t('form.required') : undefined}
        autoFocus
      />
      <Button title={t('common.save')} onPress={save} />
      <Button title={t('common.cancel')} variant="secondary" onPress={close} />
    </Modal>
  );
}
