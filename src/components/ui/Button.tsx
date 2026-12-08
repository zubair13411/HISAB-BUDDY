import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      loading = false,
      fullWidth = false,
      disabled,
      className = '',
      children,
      type = 'button',
      ...rest
    },
    ref,
  ) => {
    const isDisabled = Boolean(disabled || loading);

    const base =
      'group relative inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[12px] font-bold whitespace-nowrap shrink-0 overflow-hidden transition-all duration-150 active:scale-[0.98] disabled:bg-soft disabled:text-text-muted disabled:border-line disabled:pointer-events-none select-none cursor-pointer';

    const variantClass =
      variant === 'primary'
        ? 'bg-black text-text-on-black border border-black hover:text-black'
        : variant === 'secondary'
          ? 'bg-transparent text-text border border-black'
          : 'bg-transparent text-text border border-transparent hover:bg-soft';

    const widthClass = fullWidth ? 'w-full' : '';

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={`${base} ${variantClass} ${widthClass} ${className}`}
        {...rest}
      >
        {variant === 'primary' && !isDisabled && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-french-beige transition-transform duration-300 ease-out group-hover:translate-x-0"
          />
        )}
        {variant === 'secondary' && !isDisabled && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-soft transition-transform duration-300 ease-out group-hover:translate-x-0"
          />
        )}
        <span className="relative z-10 inline-flex items-center justify-center gap-2">
          {children}
        </span>
      </button>
    );
  },
);

Button.displayName = 'Button';
