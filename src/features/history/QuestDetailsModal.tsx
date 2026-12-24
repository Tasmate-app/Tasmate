import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Field, TextArea, TextInput } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { useAppStore } from '../../stores/appStore';
import type { Task } from '../../types/index';
import { CategorySelectFields, type CategorySelection } from '../taxonomy/CategorySelectFields';

interface QuestDetailsModalProps {
  open: boolean;
  task?: Task;
  onClose: () => void;
}

/** 完了クエストのタイトル・分類を修正するモーダル */
export function QuestDetailsModal({ open, task, onClose }: QuestDetailsModalProps) {
  const updateTask = useAppStore((s) => s.updateTask);
  const categories = useAppStore((s) => s.categories);
  const subCategories = useAppStore((s) => s.subCategories);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selection, setSelection] = useState<CategorySelection>({
    categoryId: '',
    subCategoryId: '',
  });
  const [error, setError] = useState('');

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
    setError('');
  }, [open, task, categories, subCategories]);

  if (!open || task === undefined) return null;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle === '') {
      setError('クエスト名を入力してください。');
      return;
    }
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
    <Modal open onClose={onClose} ariaLabel="クエスト情報を編集">
      <h2>クエスト情報を編集</h2>
        <p className="list-item__meta">
          完了したクエストのタイトルと分類を修正できます。日付・時刻・計測方式は変更されません。
        </p>
        <form onSubmit={onSubmit}>
          <Field label="クエスト名（必須）" htmlFor="quest-details-title">
            <TextInput
              id="quest-details-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={100}
              required
            />
          </Field>
          <Field label="内容・メモ" htmlFor="quest-details-description">
            <TextArea
              id="quest-details-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={500}
            />
          </Field>
          <CategorySelectFields
            idPrefix="quest-details"
            value={selection}
            onChange={setSelection}
          />
          {error !== '' && <p className="form-error">{error}</p>}
          <div className="btn-row">
            <Button type="submit" disabled={title.trim() === ''}>
              保存
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              キャンセル
            </Button>
          </div>
        </form>
    </Modal>
  );
}
