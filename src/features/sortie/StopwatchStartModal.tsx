import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/Field';
import { fieldErrorId } from '../../lib/fieldErrorId';
import { Modal } from '../../components/ui/Modal';
import { ModalHeader } from '../../components/ui/ModalHeader';
import { DESTINATIONS } from '../../data/seed';
import { DestinationMaterialHint } from '../../components/game/DestinationMaterialHint';
import { useUnsavedChangesGuard } from '../../hooks/useUnsavedChangesGuard';
import { useAppStore } from '../../stores/appStore';
import { CategorySelectFields, type CategorySelection } from '../taxonomy/CategorySelectFields';
import { createDefaultCategorySelection } from '../taxonomy/categorySelection';
import { PartyFormation } from './PartyFormation';

interface StopwatchStartModalProps {
  open: boolean;
  onClose: () => void;
}

interface StopwatchFormSnapshot {
  title: string;
  description: string;
  categoryId: string;
  subCategoryId: string;
  destinationId: string;
  characterIds: string[];
}

function serializeSnapshot(snapshot: StopwatchFormSnapshot): string {
  return JSON.stringify(snapshot);
}

/** 内容を設定したストップウォッチタスクを、その場で開始するモーダル */
export function StopwatchStartModal({ open, onClose }: StopwatchStartModalProps) {
  const characters = useAppStore((s) => s.characters);
  const categories = useAppStore((s) => s.categories);
  const startStopwatchTask = useAppStore((s) => s.startStopwatchTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selection, setSelection] = useState<CategorySelection>(() =>
    createDefaultCategorySelection(categories),
  );
  const [destinationId, setDestinationId] = useState(DESTINATIONS[0].id);
  const [characterIds, setCharacterIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [titleError, setTitleError] = useState('');
  const baselineRef = useRef<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      baselineRef.current = null;
      return;
    }
    const defaultSelection = createDefaultCategorySelection(categories);
    const initialCharacterIds =
      characters[0] !== undefined ? [characters[0].definitionId] : [];
    setTitle('');
    setDescription('');
    setSelection(defaultSelection);
    setDestinationId(DESTINATIONS[0].id);
    setCharacterIds(initialCharacterIds);
    setError('');
    setTitleError('');
    baselineRef.current = serializeSnapshot({
      title: '',
      description: '',
      categoryId: defaultSelection.categoryId,
      subCategoryId: defaultSelection.subCategoryId,
      destinationId: DESTINATIONS[0].id,
      characterIds: initialCharacterIds,
    });
  }, [open, characters, categories]);

  const currentSnapshot = serializeSnapshot({
    title,
    description,
    categoryId: selection.categoryId,
    subCategoryId: selection.subCategoryId,
    destinationId,
    characterIds,
  });
  const isDirty = baselineRef.current !== null && baselineRef.current !== currentSnapshot;
  const { requestClose, confirmDialog } = useUnsavedChangesGuard(isDirty, onClose);

  if (!open) return null;

  const toggleCharacter = (id: string) => {
    const next = characterIds.includes(id)
      ? characterIds.filter((c) => c !== id)
      : [...characterIds, id];
    setCharacterIds(next);
    if (next.length > 0) setError('');
  };

  const destination = DESTINATIONS.find((item) => item.id === destinationId) ?? DESTINATIONS[0];

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim() === '') {
      setTitleError('タスク名を入力してください。');
      titleInputRef.current?.focus();
      return;
    }
    setTitleError('');
    if (characterIds.length === 0) {
      setError('派遣するキャラクターを1人以上選んでください。');
      return;
    }
    const sessionId = startStopwatchTask(
      {
        title,
        description,
        category: '',
        categoryId: selection.categoryId === '' ? undefined : selection.categoryId,
        subCategoryId: selection.subCategoryId === '' ? undefined : selection.subCategoryId,
      },
      destinationId,
      characterIds,
    );
    if (sessionId === null) {
      setError('計測を開始できませんでした。進行中の作業がないか確認してください。');
      return;
    }
    onClose();
  };

  return (
    <>
      <Modal open onClose={requestClose} ariaLabel="ストップウォッチで開始">
        <ModalHeader
          title="ストップウォッチで開始"
          subtitle="予定時間を決めず、今から経過時間を計測します。終了時に報酬を確定します。"
          onClose={() => void requestClose()}
        />
        <form onSubmit={onSubmit} noValidate>
          <Field
            label="タスク名（必須）"
            htmlFor="stopwatch-title"
            error={titleError === '' ? undefined : titleError}
          >
            <TextInput
              ref={titleInputRef}
              id="stopwatch-title"
              value={title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                if (titleError !== '' && nextTitle.trim() !== '') setTitleError('');
              }}
              placeholder="例：数学の問題集 p.40-50"
              maxLength={100}
              required
              aria-invalid={titleError === '' ? undefined : true}
              aria-describedby={
                titleError === '' ? undefined : fieldErrorId('stopwatch-title')
              }
            />
          </Field>
          <Field label="内容・メモ" htmlFor="stopwatch-desc">
            <TextArea
              id="stopwatch-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="例：関数の応用問題を解く"
              maxLength={500}
            />
          </Field>
          <CategorySelectFields
            idPrefix="stopwatch"
            value={selection}
            onChange={setSelection}
          />
          <Field label="派遣先（探索先）" htmlFor="stopwatch-destination">
            <SelectInput
              id="stopwatch-destination"
              value={destinationId}
              onChange={(e) => setDestinationId(e.target.value)}
            >
              {DESTINATIONS.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.name} — {destination.description}
                </option>
              ))}
            </SelectInput>
          </Field>
          <DestinationMaterialHint destination={destination} />
          <PartyFormation
            characters={characters}
            selectedIds={characterIds}
            destination={destination}
            onToggle={toggleCharacter}
          />
          <p className="list-item__meta">
            <Badge>予定時間なし</Badge> 作業中は経過時間のみ表示されます。
          </p>
          {error !== '' && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="btn-row">
            <Button type="submit">ストップウォッチで開始</Button>
            <Button type="button" variant="secondary" onClick={() => void requestClose()}>
              閉じる
            </Button>
          </div>
        </form>
      </Modal>
      {confirmDialog}
    </>
  );
}
