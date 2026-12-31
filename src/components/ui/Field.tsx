import type {
  ComponentPropsWithRef,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

interface FieldProps {
  label: string;
  htmlFor: string;
  children: ReactNode;
  error?: string;
}

export function fieldErrorId(htmlFor: string): string {
  return `${htmlFor}-error`;
}

/** ラベル付きフォーム項目のラッパー */
export function Field({ label, htmlFor, children, error }: FieldProps) {
  return (
    <div className={error === undefined ? 'field' : 'field field--invalid'}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error !== undefined && (
        <p id={fieldErrorId(htmlFor)} className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextInput(props: ComponentPropsWithRef<'input'>) {
  return <input {...props} />;
}

export function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} />;
}
