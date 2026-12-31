import { useEffect, useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import type { Task } from '@tasmate/types';
import { useMobileAppStore } from '../../stores/appStore';
import { useDiscardGuard } from '../../hooks/useDiscardGuard';
import { FormField, GameButton, GameTextInput, ModalSheet } from '../../ui';
import { CategoryPicker, type CategorySelection } from '../taxonomy/CategoryPicker';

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
  const [titleError, setTitleError] = useState<string | null>(null);
  const baselineRef = useRef<string | null>(null);
  const titleRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (!open || task === undefined) {
      baselineRef.current = null;
      return;
    }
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
    setTitleError(null);
    baselineRef.current = JSON.stringify({
      title: task.title,
      description: task.description,
      categoryId,
      subCategoryId,
    });
  }, [open, task, categories, subCategories]);

  const isDirty =
    baselineRef.current !== null &&
    baselineRef.current !==
      JSON.stringify({
        title,
        description,
        categoryId: selection.categoryId,
        subCategoryId: selection.subCategoryId,
      });
  const requestClose = useDiscardGuard(isDirty, onClose);

  const handleSave = () => {
    if (task === undefined) return;
    const trimmedTitle = title.trim();
    if (trimmedTitle === '') {
      setTitleError('クエスト名を入力してください。');
      titleRef.current?.focus();
      return;
    }
    setTitleError(null);
    const categoryId = selection.categoryId === '' ? undefined : selection.categoryId;
    updateTask(task.id, {
      title: trimmedTitle,
      description: description.trim(),
      category: '',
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
      onClose={requestClose}
    >
      <FormField
        label="クエスト名（必須）"
        error={titleError ?? undefined}
      >
        <GameTextInput
          inputRef={titleRef}
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            if (titleError !== null && value.trim() !== '') setTitleError(null);
          }}
          maxLength={100}
          invalid={titleError !== null}
          accessibilityHint={titleError ?? undefined}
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

      <GameButton label="保存" onPress={handleSave} size="lg" />
    </ModalSheet>
  );
}
