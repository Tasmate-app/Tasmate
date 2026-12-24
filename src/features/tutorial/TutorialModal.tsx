import { useEffect, useState } from 'react';
import { TUTORIAL_STEPS } from '@tasmate/core';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

interface TutorialModalProps {
  open: boolean;
  onClose: () => void;
}

export function TutorialModal({ open, onClose }: TutorialModalProps) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (open) setStepIndex(0);
  }, [open]);

  const step = TUTORIAL_STEPS[stepIndex] ?? TUTORIAL_STEPS[0];
  const lastIndex = TUTORIAL_STEPS.length - 1;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === lastIndex;

  const handleNext = () => {
    if (isLast) {
      onClose();
      return;
    }
    setStepIndex((current) => Math.min(current + 1, lastIndex));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      className="tutorial-modal"
      ariaLabelledBy="tutorial-title"
      ariaDescribedBy="tutorial-body"
    >
      <div className="tutorial-modal__head">
          <div>
            <p className="eyebrow">TUTORIAL / {step.eyebrow}</p>
            <p className="tutorial-modal__count">
              {stepIndex + 1} / {TUTORIAL_STEPS.length}
            </p>
          </div>
          <button
            type="button"
            className="tutorial-modal__close"
            aria-label="チュートリアルを閉じる"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="tutorial-modal__body" aria-live="polite">
          <span className="tutorial-modal__step" aria-hidden="true">
            {String(stepIndex + 1).padStart(2, '0')}
          </span>
          <h2 id="tutorial-title">{step.title}</h2>
          <p id="tutorial-body">{step.body}</p>
          <ul className="tutorial-modal__points">
            {step.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>

        <div className="tutorial-modal__dots" aria-hidden="true">
          {TUTORIAL_STEPS.map((item, index) => (
            <span
              key={item.id}
              className={`tutorial-modal__dot${index === stepIndex ? ' is-active' : ''}`}
            />
          ))}
        </div>

        <div className="tutorial-modal__actions">
          <Button variant="secondary" onClick={onClose}>
            スキップ
          </Button>
          <div className="btn-row">
            <Button
              variant="secondary"
              onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
              disabled={isFirst}
            >
              戻る
            </Button>
            <Button onClick={handleNext}>{isLast ? 'はじめる' : '次へ'}</Button>
          </div>
        </div>
    </Modal>
  );
}
