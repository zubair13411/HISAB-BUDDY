import React from 'react';
import { Reveal } from '../../components/ui/Reveal';
import { useT } from '../../i18n/LanguageProvider';

export const TemplatePage: React.FC = () => {
  const { t } = useT();

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="rounded-[16px] bg-card border border-line p-6 shadow-card">
          <h1 className="font-bold text-text">{t('template.title')}</h1>
          <p className="text-text-muted mt-2">{t('template.body')}</p>
        </div>
      </Reveal>
    </div>
  );
};
