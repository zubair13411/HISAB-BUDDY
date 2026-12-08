import React from 'react';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  body,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="rounded-[16px] bg-card border border-line px-6 py-10 text-center shadow-card">
      <p className="font-bold text-text mb-2">{title}</p>
      <p className="text-text-muted max-w-md mx-auto">{body}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
};
