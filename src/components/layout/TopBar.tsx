import React from 'react';
import { LanguageToggle } from './LanguageToggle';

export const TopBar: React.FC = () => {
  return (
    <>
      <header
        className="no-print fixed top-0 left-0 right-0 z-30 h-[calc(58px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-page/70 backdrop-blur-md border-b border-line/70 pointer-events-none"
        aria-hidden="true"
      />
      <div className="no-print">
        <LanguageToggle floating />
      </div>
    </>
  );
};
