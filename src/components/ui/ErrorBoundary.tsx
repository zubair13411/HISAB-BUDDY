import React from 'react';
import { useT } from '../../i18n/LanguageProvider';
import { Button } from './Button';

interface ErrorBoundaryState {
  hasError: boolean;
}

class InnerErrorBoundary extends React.Component<
  {
    children: React.ReactNode;
    title: string;
    body: string;
    reloadLabel: string;
  },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Uncaught application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-page p-6">
          <div className="max-w-md w-full rounded-[16px] bg-card border border-line p-6 text-center shadow-card space-y-3">
            <h1 className="font-bold text-text">{this.props.title}</h1>
            <p className="text-text-muted">{this.props.body}</p>
            <div className="pt-2">
              <Button variant="primary" onClick={() => window.location.reload()}>
                {this.props.reloadLabel}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export const ErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useT();
  return (
    <InnerErrorBoundary
      title={t('app.errorBoundaryTitle')}
      body={t('app.errorBoundaryBody')}
      reloadLabel={t('app.reload')}
    >
      {children}
    </InnerErrorBoundary>
  );
};
