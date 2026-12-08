import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ hasError = false, className = '', ...rest }, ref) => {
    const border = hasError
      ? 'border-error focus:border-error focus:outline-2 focus:outline-error focus:outline-offset-2'
      : 'border-line hover:border-line-strong focus:bg-soft focus:border-line-strong focus:outline-2 focus:outline-black focus:outline-offset-2 focus:shadow-[inset_0_-2px_0_0_var(--french-beige)]';

    return (
      <input
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-[12px] bg-card text-text placeholder:text-text-muted border transition-colors duration-150 ${border} ${className}`}
        {...rest}
      />
    );
  },
);

Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ hasError = false, className = '', ...rest }, ref) => {
    const border = hasError
      ? 'border-error focus:border-error focus:outline-2 focus:outline-error focus:outline-offset-2'
      : 'border-line hover:border-line-strong focus:bg-soft focus:border-line-strong focus:outline-2 focus:outline-black focus:outline-offset-2 focus:shadow-[inset_0_-2px_0_0_var(--french-beige)]';

    return (
      <textarea
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`w-full min-h-[120px] px-3.5 py-2.5 rounded-[12px] bg-card text-text placeholder:text-text-muted border transition-colors duration-150 resize-y ${border} ${className}`}
        {...rest}
      />
    );
  },
);

Textarea.displayName = 'Textarea';
