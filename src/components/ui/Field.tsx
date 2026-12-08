import { AlertCircle } from 'lucide-react';
import React from 'react';

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}

export const Field: React.FC<FieldProps> = ({
  id,
  label,
  hint,
  error,
  required,
  rightSlot,
  children,
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-bold text-text">
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>
        {rightSlot}
      </div>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-error"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-1 text-error" strokeWidth={1.5} />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
};
