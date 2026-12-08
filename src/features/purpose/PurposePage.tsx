import React from 'react';
import { LineReveal, Reveal } from '../../components/ui/Reveal';
import { useT } from '../../i18n/LanguageProvider';

export const PurposePage: React.FC = () => {
  const { t } = useT();

  const sections = [
    { title: t('purpose.dashboardTitle'), body: t('purpose.dashboardBody') },
    { title: t('purpose.salesTitle'), body: t('purpose.salesBody') },
    { title: t('purpose.invoicesTitle'), body: t('purpose.invoicesBody') },
    { title: t('purpose.returnsTitle'), body: t('purpose.returnsBody') },
    { title: t('purpose.revenueTitle'), body: t('purpose.revenueBody') },
    { title: t('purpose.profitTitle'), body: t('purpose.profitBody') },
    { title: t('purpose.whoTitle'), body: t('purpose.whoBody') },
    { title: t('purpose.promiseTitle'), body: t('purpose.promiseBody') },
  ];

  return (
    <article className="max-w-3xl space-y-8">
      <header className="space-y-4 pb-6 border-b border-line">
        <h1 className="font-bold tracking-[0.08em] uppercase text-text">
          <LineReveal text={t('purpose.title')} />
        </h1>
        <p className="text-text">{t('purpose.intro1')}</p>
        <p className="text-text-muted">{t('purpose.intro2')}</p>
      </header>

      <div className="divide-y divide-line">
        {sections.map((sec, idx) => (
          <Reveal key={sec.title} delay={idx * 0.03}>
            <section className="group py-6 space-y-2">
              <h2 className="font-bold text-text transition-all duration-200 group-hover:tracking-[0.03em] group-hover:translate-x-[3px]">
                {sec.title}
              </h2>
              <p className="text-text-muted">{sec.body}</p>
            </section>
          </Reveal>
        ))}
      </div>
    </article>
  );
};
