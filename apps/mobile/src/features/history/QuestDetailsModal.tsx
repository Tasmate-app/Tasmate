import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { Task } from '@tasmate/types';
import { useMobileAppStore } from '../../stores/appStore';
import { FormField, GameButton, GameTextInput, ModalSheet } from '../../ui';
import { CategoryPicker, type CategorySelection } from '../taxonomy/CategoryPicker';
import { colors, fontSize, spacing } from '../../theme/tokens';

interface QuestDetailsModalProps {
  open: boolean;
  task?: Task;
  onClose: () => void;
}

/** 完了クエストのタイトル・分類を修正するモーダル */
export function QuestDetailsModal({ open, task, onClose }: QuestDetailsModalProps) {
  const updateTask = useMobileAppStore((s) => s.updateTask);
  const categories = useMobileAppStore((s) => s.categories);
  const subCategories = useMobileAppStore((s) => s.subCategories);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selection, setSelection] = useState<CategorySelection>({
    categoryId: '',
    subCategoryId: '',
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || task === undefined) return;
    const categoryId =
      task.categoryId ??
      categories.find((category) => category.name === task.category)?.id ??
      '';
    const subCategoryName = task.subCategoryName ?? task.subject;
    const subCategoryId =
      task.subCategoryId ??
      subCategories.find(
        (sub) => sub.categoryId === categoryId && sub.name === subCategoryName,
      )?.id ??
      '';
    setTitle(task.title);
    setDescription(task.description);
    setSelection({ categoryId, subCategoryId });
    setError(null);
  }, [open, task, categories, subCategories]);

  const handleSave = () => {
    if (task === undefined) return;
    const trimmedTitle = title.trim();
    if (trimmedTitle === '') {
      setError('クエスト名を入力してください。');
      return;
    }
    const categoryId = selection.categoryId === '' ? undefined : selection.categoryId;
    updateTask(task.id, {
      title: trimmedTitle,
      description: description.trim(),
      category: categoryId === undefined ? task.category : '',
      categoryId,
      subCategoryId:
        selection.subCategoryId === '' ? undefined : selection.subCategoryId,
      subject: undefined,
      subCategoryName: undefined,
    });
    onClose();
  };

  return (
    <ModalSheet
      visible={open}
      title="クエスト情報を編集"
      subtitle="完了したクエストのタイトルと分類を修正できます。日付・時刻・計測方式は変更されません。"
      onClose={onClose}
    >
      <FormField label="クエスト名（必須）">
        <GameTextInput
          value={title}
          onChangeText={setTitle}
          maxLength={100}
          autoFocus
        />
      </FormField>

      <FormField label="内容・メモ">
        <GameTextInput
          value={description}
          onChangeText={setDescription}
          maxLength={500}
          multiline
        />
      </FormField>

      <CategoryPicker value={selection} onChange={setSelection} />

      {error !== null && <Text style={styles.error}>{error}</Text>}

      <GameButton label="保存" onPress={handleSave} size="lg" />
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  error: {
    color: colors.danger,
    fontSize: fontSize.sm,
    fontWeight: '700',
    lineHeight: 20,
    marginTop: spacing.xs,
  },
});
