import { AnimatePresence, m, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  FileText,
  History,
  Languages,
  Lock,
  Menu,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeroArt } from '../../components/art/HeroArt';
import { InteractiveAccountingFrame } from '../../components/landing/InteractiveAccountingFrame';
import { LanguageToggle } from '../../components/layout/LanguageToggle';
import { InstallButton } from '../../components/pwa/InstallButton';
import { Button } from '../../components/ui/Button';
import { Reveal } from '../../components/ui/Reveal';
import { useT } from '../../i18n/LanguageProvider';
import { prefetchRoute } from '../../lib/perf';

type SectionId = 'our-work' | 'how-it-works' | 'benefits' | 'purpose';

export const LandingPage: React.FC = () => {
  const { lang, t } = useT();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>('our-work');

  const { scrollYProgress } = useScroll();
  const progressScaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    document.title = `${t('app.wordmark')} · ${t('app.tagline')}`;
  }, [lang, t]);

  const navItems: Array<{ id: SectionId; label: string }> = useMemo(
    () => [
      { id: 'our-work', label: t('landing.navOurWork') },
      { id: 'how-it-works', label: t('landing.navHowItWorks') },
      { id: 'benefits', label: t('landing.navBenefits') },
      { id: 'purpose', label: t('landing.navPurpose') },
    ],
    [t],
  );

  // Scroll-spy for top navigation active underline
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observers: IntersectionObserver[] = [];

    navItems.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActiveSection(id);
          });
        },
        { rootMargin: '-30% 0px -55% 0px', threshold: 0.05 },
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => observers.forEach((obs) => obs.disconnect());
  }, [navItems]);

  const scrollTo = (id: SectionId) => {
    setMobileMenuOpen(false);
    setActiveSection(id);
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const wordmarkChars = useMemo(() => Array.from(t('landing.heroTitle')), [t]);

  const ourWorkItems = [
    {
      icon: ShoppingBag,
      title: t('landing.workSalesTitle'),
      body: t('landing.workSalesBody'),
    },
    {
      icon: FileText,
      title: t('landing.workInvoicesTitle'),
      body: t('landing.workInvoicesBody'),
    },
    {
      icon: RotateCcw,
      title: t('landing.workReturnsTitle'),
      body: t('landing.workReturnsBody'),
    },
    {
      icon: Lock,
      title: t('landing.workTotalsTitle'),
      body: t('landing.workTotalsBody'),
    },
  ];

  const howSteps = [
    { title: t('overview.step1Title'), body: t('overview.step1Body') },
    { title: t('overview.step2Title'), body: t('overview.step2Body') },
    { title: t('overview.step3Title'), body: t('overview.step3Body') },
  ];

  const benefits = [
    {
      icon: FileText,
      title: t('overview.benefit1Title'),
      body: t('overview.benefit1Body'),
      wide: true,
      dark: true,
    },
    {
      icon: RotateCcw,
      title: t('overview.benefit2Title'),
      body: t('overview.benefit2Body'),
      wide: false,
      dark: false,
    },
    {
      icon: History,
      title: t('overview.benefit3Title'),
      body: t('overview.benefit3Body'),
      wide: false,
      dark: false,
    },
    {
      icon: ShieldCheck,
      title: t('overview.benefit4Title'),
      body: t('overview.benefit4Body'),
      wide: false,
      dark: false,
    },
    {
      icon: Languages,
      title: t('overview.benefit5Title'),
      body: t('overview.benefit5Body'),
      wide: true,
      dark: false,
    },
  ];

  return (
    <div className="min-h-dvh bg-page text-text flex flex-col">
      {/* Strict 3-zone Top Bar Contract: [Brand wordmark] — [4 nav links] — [Demo button on far right] */}
      <header className="sticky top-0 z-40 h-[calc(64px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-page/95 backdrop-blur-sm border-b border-line">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-5">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
            }}
            className="text-[14px] sm:text-[18px] font-bold tracking-[0.12em] sm:tracking-[0.18em] text-text hover:text-french-beige transition-colors whitespace-nowrap shrink-0"
          >
            {t('app.wordmark')}
          </a>

          {/* Zone 2: 4 single-line nav links */}
          <nav
            aria-label={t('nav.mainNav')}
            className="hidden md:flex items-center gap-7"
          >
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive ? 'text-text font-bold' : 'text-text-muted hover:text-text'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <m.span
                      layoutId="hisab-landing-nav-underline"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 320, damping: 30 }
                      }
                      className="absolute left-0 right-0 bottom-0 h-[2px] bg-black"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Create account, Demo & EN/BN toggle in the top-right corner */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={t('nav.toggleMenu')}
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-[10px] text-text hover:bg-soft transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" strokeWidth={1.5} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.5} />
              )}
            </button>

            <Button
              variant="secondary"
              onMouseEnter={() => prefetchRoute('/signup')}
              onTouchStart={() => prefetchRoute('/signup')}
              onClick={() => navigate('/signup')}
              className="hidden sm:inline-flex min-h-[40px] px-4 whitespace-nowrap shrink-0"
            >
              {t('nav.signUp')}
            </Button>

            <Button
              variant="primary"
              onMouseEnter={() => prefetchRoute('/dashboard')}
              onTouchStart={() => prefetchRoute('/dashboard')}
              onClick={() => navigate('/dashboard')}
              className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-4 whitespace-nowrap shrink-0"
            >
              <span>{t('landing.demoBtn')}</span>
              <ArrowRight className="w-4 h-4 hidden sm:inline-block" strokeWidth={1.75} />
            </Button>

            <LanguageToggle />
          </div>
        </div>

        {/* Scroll progress bar */}
        {!shouldReduceMotion && (
          <m.div
            aria-hidden="true"
            style={{ scaleX: progressScaleX, transformOrigin: '0% 50%' }}
            className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-french-beige pointer-events-none"
          />
        )}

        {/* Compact mobile nav drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <m.nav
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              aria-label={t('nav.mainNav')}
              className="md:hidden absolute left-0 right-0 top-full bg-card border-b border-line shadow-card px-4 py-3 flex flex-col gap-1"
            >
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className={`w-full text-left px-3 py-2.5 min-h-[44px] rounded-[10px] transition-colors cursor-pointer ${
                    activeSection === item.id
                      ? 'bg-soft text-text font-bold'
                      : 'text-text-muted hover:bg-soft hover:text-text'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <Link
                to="/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="sm:hidden w-full text-left px-3 py-2.5 min-h-[44px] rounded-[10px] font-bold text-text hover:bg-soft transition-colors flex items-center border-t border-line mt-1 pt-2.5"
              >
                {t('nav.signUp')}
              </Link>
            </m.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="top" className="flex-1">
        {/* 1. HERO SECTION: Animated HISAB BUDDY title + interactive mouse-tracking accounting artwork */}
        <section className="relative bg-black border-b border-black overflow-hidden">
          <HeroArt />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left: Animated Brand Wordmark & Headline */}
              <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                <h1
                  aria-label={t('landing.heroTitle')}
                  className="text-[clamp(2.5rem,5.2vw,4.25rem)] leading-[1.06] font-bold tracking-[0.06em] text-text-on-black text-balance"
                >
                  {shouldReduceMotion ? (
                    t('landing.heroTitle')
                  ) : (
                    <span aria-hidden="true" className="inline-block">
                      {wordmarkChars.map((ch, idx) => (
                        <m.span
                          key={`${ch}-${idx}`}
                          initial={{ opacity: 0, y: 26 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.42,
                            delay: 0.04 + idx * 0.038,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className={`inline-block whitespace-pre ${
                            idx >= 6 ? 'text-french-beige' : 'text-text-on-black'
                          }`}
                        >
                          {ch}
                        </m.span>
                      ))}
                    </span>
                  )}
                </h1>

                <m.p
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="text-[clamp(1.2rem,2vw,1.5rem)] leading-snug font-bold text-rodeo-dust text-balance"
                >
                  {t('landing.heroTagline')}
                </m.p>

                <m.p
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="text-text-on-black/85 leading-relaxed max-w-xl"
                >
                  {t('landing.heroBody')}
                </m.p>

                <m.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-wrap items-center gap-4 pt-2"
                >
                  <Link
                    to="/signup"
                    onMouseEnter={() => prefetchRoute('/signup')}
                    className="group relative inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-[12px] bg-[#FFFFFF] text-black border border-[#FFFFFF] font-bold whitespace-nowrap shrink-0 overflow-hidden transition-all duration-150 active:scale-[0.98] hover:border-rodeo-dust"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-rodeo-dust transition-transform duration-300 ease-out group-hover:translate-x-0"
                    />
                    <span className="relative z-10 inline-flex items-center gap-2">
                      <span>{t('landing.heroPrimary')}</span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        strokeWidth={1.75}
                      />
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => scrollTo('our-work')}
                    className="inline-flex items-center gap-2 text-rodeo-dust hover:text-text-on-black transition-colors min-h-[48px] px-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t('landing.heroSecondary')}</span>
                    <ArrowDown className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </m.div>
              </div>

              {/* Right: Interactive Mouse-Tracking Accounting Illustration */}
              <div className="lg:col-span-6 flex items-center">
                <InteractiveAccountingFrame />
              </div>
            </div>
          </div>
        </section>

        {/* Quiet unboxed channel line */}
        <div className="border-b border-line bg-card">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3 text-text-muted">
            <span className="whitespace-nowrap">{t('landing.platformsLabel')}</span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-text font-bold">
              <span>{t('platform.tiktok')}</span>
              <span aria-hidden="true" className="text-text-muted font-normal">·</span>
              <span>{t('platform.facebook')}</span>
              <span aria-hidden="true" className="text-text-muted font-normal">·</span>
              <span>{t('platform.website')}</span>
              <span aria-hidden="true" className="text-text-muted font-normal">·</span>
              <span>{t('platform.instagram')}</span>
              <span aria-hidden="true" className="text-text-muted font-normal">·</span>
              <span>{t('platform.whatsapp')}</span>
            </div>
          </div>
        </div>

        {/* 2. OUR WORK */}
        <section
          id="our-work"
          className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10"
        >
          <Reveal>
            <header className="max-w-2xl space-y-3">
              <h2 className="text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight font-bold text-text text-balance">
                {t('landing.ourWorkTitle')}
              </h2>
              <p className="text-text-muted leading-relaxed">{t('landing.ourWorkSub')}</p>
            </header>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ourWorkItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delay={idx * 0.05} className="h-full">
                  <article className="group h-full rounded-[16px] bg-card border border-line hover:border-black p-6 sm:p-7 shadow-card transition-all duration-200 hover:-translate-y-1 space-y-4">
                    <span className="w-11 h-11 rounded-[12px] bg-soft group-hover:bg-french-beige transition-colors inline-flex items-center justify-center">
                      <Icon className="w-5 h-5 text-black" strokeWidth={1.5} />
                    </span>
                    <h3 className="font-bold text-text text-[18px] transition-transform duration-200 group-hover:translate-x-[2px]">
                      {item.title}
                    </h3>
                    <p className="text-text-muted leading-relaxed">{item.body}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* 3. HOW IT WORKS */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-y border-line bg-card"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
            <Reveal>
              <header className="max-w-2xl space-y-3">
                <h2 className="text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight font-bold text-text text-balance">
                  {t('overview.howTitle')}
                </h2>
                <p className="text-text-muted leading-relaxed">{t('overview.howSub')}</p>
              </header>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {howSteps.map((step, idx) => (
                <Reveal key={step.title} delay={idx * 0.07} className="h-full">
                  <div className="group h-full pt-5 border-t border-line-strong hover:border-black transition-colors space-y-3">
                    <h3 className="font-bold text-text text-[18px] transition-transform duration-200 group-hover:translate-x-[2px]">
                      {step.title}
                    </h3>
                    <p className="text-text-muted leading-relaxed">{step.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 4. BENEFITS (Asymmetric Bento) */}
        <section
          id="benefits"
          className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10"
        >
          <Reveal>
            <header className="max-w-2xl space-y-3">
              <h2 className="text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight font-bold text-text text-balance">
                {t('overview.benefitsTitle')}
              </h2>
              <p className="text-text-muted leading-relaxed">{t('overview.benefitsSub')}</p>
            </header>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {benefits.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal
                  key={item.title}
                  delay={idx * 0.05}
                  className={item.wide ? 'md:col-span-2 h-full' : 'h-full'}
                >
                  <article
                    className={`group h-full rounded-[16px] border p-6 sm:p-7 shadow-card transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-5 ${
                      item.dark
                        ? 'bg-black border-black text-text-on-black'
                        : 'bg-card border-line text-text hover:border-black'
                    }`}
                  >
                    <span
                      className={`w-10 h-10 rounded-[12px] inline-flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                        item.dark ? 'bg-french-beige text-black' : 'bg-soft text-black'
                      }`}
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.5} />
                    </span>
                    <div className="space-y-2">
                      <h3
                        className={`font-bold text-[18px] ${
                          item.dark ? 'text-text-on-black' : 'text-text'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p
                        className={`leading-relaxed max-w-2xl ${
                          item.dark ? 'text-rodeo-dust' : 'text-text-muted'
                        }`}
                      >
                        {item.body}
                      </p>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* 5. PURPOSE (Rodeo Dust Section Band) */}
        <section id="purpose" className="scroll-mt-20 bg-rodeo-dust border-y border-line-strong">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-8">
            <Reveal>
              <header className="max-w-3xl space-y-4">
                <h2 className="text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight font-bold text-black text-balance">
                  {t('landing.purposeTitle')}
                </h2>
                <p className="text-black leading-relaxed">{t('purpose.intro1')}</p>
                <p className="text-black/80 leading-relaxed">{t('purpose.intro2')}</p>
              </header>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-black/20">
              <Reveal>
                <div className="space-y-2">
                  <h3 className="font-bold text-black text-[18px]">{t('purpose.whoTitle')}</h3>
                  <p className="text-black/85 leading-relaxed">{t('purpose.whoBody')}</p>
                </div>
              </Reveal>
              <Reveal delay={0.06}>
                <div className="space-y-2">
                  <h3 className="font-bold text-black text-[18px]">{t('purpose.promiseTitle')}</h3>
                  <p className="text-black/85 leading-relaxed">{t('purpose.promiseBody')}</p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 6. FINAL CONVERSION BAND */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-6">
          <Reveal>
            <div className="rounded-[16px] bg-black border border-black p-7 sm:p-10 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <h2 className="text-[clamp(1.4rem,2.3vw,1.9rem)] leading-tight font-bold text-text-on-black text-balance">
                  {t('overview.ctaTitle')}
                </h2>
                <p className="text-rodeo-dust leading-relaxed">{t('overview.ctaBody')}</p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <Button
                  variant="secondary"
                  onMouseEnter={() => prefetchRoute('/signup')}
                  onClick={() => navigate('/signup')}
                  className="w-full sm:w-auto bg-french-beige border-french-beige text-black hover:bg-rodeo-dust hover:border-rodeo-dust whitespace-nowrap"
                >
                  {t('landing.heroPrimary')}
                </Button>
                <Button
                  variant="secondary"
                  onMouseEnter={() => prefetchRoute('/dashboard')}
                  onClick={() => navigate('/dashboard')}
                  className="w-full sm:w-auto bg-transparent border-rodeo-dust/50 text-text-on-black hover:bg-rodeo-dust/15 hover:border-rodeo-dust whitespace-nowrap"
                >
                  {t('landing.openDemo')}
                </Button>
              </div>
            </div>
          </Reveal>

          <div className="flex justify-center">
            <InstallButton variant="auth" />
          </div>
        </section>
      </main>

      {/* Quiet Footer with Language Toggle */}
      <footer className="border-t border-line bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-text-muted">{t('landing.footerCopyright')}</div>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/login"
              className="text-text-muted hover:text-text underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              {t('nav.logIn')}
            </Link>
            <Link
              to="/signup"
              className="text-text font-bold hover:text-french-beige transition-colors whitespace-nowrap"
            >
              {t('nav.signUp')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
