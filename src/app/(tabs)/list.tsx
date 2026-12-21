import { useState } from 'react';

import { Button, EmptyState, Grid, Input, ListRow, Screen, Text } from '../../components';
import { AddItemModal } from '../../data/AddItemModal';
import { useItems, type Item } from '../../data/ItemsProvider';
import { useI18n } from '../../i18n/I18nProvider';

export default function ListScreen() {
  const { t, records } = useI18n();
  const { items, remove } = useItems();
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const titleOf = (item: Item) => ('titleKey' in item ? t(item.titleKey) : item.title);
  const visible = items.filter((item) => titleOf(item).toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Screen title={t('list.title')}>
      <Input label={t('list.search')} placeholder={t('list.searchPlaceholder')} value={query} onChangeText={setQuery} />
      <Button title={t('list.add')} icon="add" onPress={() => setFormOpen(true)} />

      {items.length === 0 ? (
        <EmptyState title={t('list.emptyTitle')} description={t('list.emptyText')} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="search"
          title={t('list.notFoundTitle')}
          description={t('list.notFoundText')}
          actionTitle={t('list.clearSearch')}
          onAction={() => setQuery('')}
        />
      ) : (
        <>
          <Text tone="muted">{records(visible.length)}</Text>
          <Grid>
            {visible.map((item) => (
              <ListRow key={item.id} title={titleOf(item)} deleteLabel={t('list.delete')} onDelete={() => remove(item.id)} />
            ))}
          </Grid>
        </>
      )}

      <AddItemModal visible={formOpen} onClose={() => setFormOpen(false)} onSaved={() => setQuery('')} />
    </Screen>
  );
}
