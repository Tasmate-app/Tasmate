interface ModalHeaderProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  titleId?: string;
}

/** Native ModalSheet と同じタイトル・サブタイトル・閉じるボタンの並び */
export function ModalHeader({ title, subtitle, onClose, titleId }: ModalHeaderProps) {
  return (
    <div className="modal__head">
      <div className="modal__head-text">
        <h2 id={titleId} className="modal__title">
          {title}
        </h2>
        {subtitle !== undefined && <p className="modal__subtitle">{subtitle}</p>}
      </div>
      <button
        type="button"
        className="modal__close"
        aria-label="モーダルを閉じる"
        onClick={onClose}
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
