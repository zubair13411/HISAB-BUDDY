import { Copy, Download } from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { useT } from '../../i18n/LanguageProvider';
import { useInstall } from '../../pwa/useInstall';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';

interface InstallButtonProps {
  variant?: 'auth' | 'sidebar';
  showLabels?: boolean;
  onActionComplete?: () => void;
}

function IOSShareIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="w-5 h-5 inline-block shrink-0 align-text-bottom text-black"
    >
      <path d="M12 3v12" />
      <path d="M8 7l4-4 4 4" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}

async function copyAppLink(): Promise<boolean> {
  const url = window.location.origin;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const InstallButton: React.FC<InstallButtonProps> = ({
  variant = 'auth',
  showLabels = true,
  onActionComplete,
}) => {
  const { t } = useT();
  const { showToast } = useToast();
  const [guideOpen, setGuideOpen] = useState(false);

  const handleInstalled = useCallback(() => {
    setGuideOpen(false);
    showToast('pwa.installedToast', 'success');
  }, [showToast]);

  const { isInstalled, canPromptInstall, guideKind, promptNativeInstall } =
    useInstall(handleInstalled);

  // Never show download/install button when already running in standalone mode
  if (isInstalled) {
    return null;
  }

  // Sidebar item appears ONLY when browser install prompt is natively ready
  if (variant === 'sidebar' && !canPromptInstall) {
    return null;
  }

  const handleClick = async () => {
    onActionComplete?.();
    if (canPromptInstall) {
      const outcome = await promptNativeInstall();
      if (outcome === 'unavailable') {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  const handleCopy = async () => {
    const copied = await copyAppLink();
    if (copied) {
      showToast('pwa.linkCopied', 'success');
    }
  };

  const renderGuideContent = () => {
    if (guideKind === 'ios-safari' || guideKind === 'ios-other') {
      const step1 = guideKind === 'ios-safari' ? t('pwa.iosStep1') : t('pwa.iosOtherStep1');
      const step2 = guideKind === 'ios-safari' ? t('pwa.iosStep2') : t('pwa.iosOtherStep2');
      const step3 = guideKind === 'ios-safari' ? t('pwa.iosStep3') : t('pwa.iosOtherStep3');

      return (
        <div className="space-y-4">
          <ol className="space-y-3">
            <li className="rounded-[12px] bg-page border border-line p-3.5 flex items-start gap-3">
              <span className="w-7 h-7 rounded-[8px] bg-black text-text-on-black font-bold inline-flex items-center justify-center shrink-0">
                1
              </span>
              <div className="text-text space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span>{step1}</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-card border border-line">
                    <IOSShareIcon />
                  </span>
                </div>
              </div>
            </li>

            <li className="rounded-[12px] bg-page border border-line p-3.5 flex items-start gap-3">
              <span className="w-7 h-7 rounded-[8px] bg-black text-text-on-black font-bold inline-flex items-center justify-center shrink-0">
                2
              </span>
              <span className="text-text">{step2}</span>
            </li>

            <li className="rounded-[12px] bg-page border border-line p-3.5 flex items-start gap-3">
              <span className="w-7 h-7 rounded-[8px] bg-black text-text-on-black font-bold inline-flex items-center justify-center shrink-0">
                3
              </span>
              <span className="text-text">{step3}</span>
            </li>
          </ol>

          <div className="pt-1 flex justify-end">
            <Button variant="primary" fullWidth onClick={() => setGuideOpen(false)}>
              {t('pwa.gotIt')}
            </Button>
          </div>
        </div>
      );
    }

    if (guideKind === 'in-app' || guideKind === 'unsupported-copy') {
      const body = guideKind === 'in-app' ? t('pwa.inAppBody') : t('pwa.unsupportedBody');
      return (
        <div className="space-y-4">
          <p className="text-text leading-relaxed">{body}</p>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Button variant="primary" fullWidth onClick={() => void handleCopy()}>
              <Copy className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{t('pwa.copyLink')}</span>
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setGuideOpen(false)}>
              {t('app.close')}
            </Button>
          </div>
        </div>
      );
    }

    const body =
      guideKind === 'mac-safari' ? t('pwa.macSafariBody') : t('pwa.chromiumHintBody');

    return (
      <div className="space-y-4">
        <p className="text-text leading-relaxed">{body}</p>
        <div className="flex justify-end pt-1">
          <Button variant="primary" fullWidth onClick={() => setGuideOpen(false)}>
            {t('pwa.gotIt')}
          </Button>
        </div>
      </div>
    );
  };

  const guideTitle =
    guideKind === 'ios-safari'
      ? t('pwa.iosSafariTitle')
      : guideKind === 'ios-other'
        ? t('pwa.iosOtherTitle')
        : guideKind === 'in-app'
          ? t('pwa.inAppTitle')
          : guideKind === 'mac-safari'
            ? t('pwa.macSafariTitle')
            : guideKind === 'unsupported-copy'
              ? t('pwa.unsupportedTitle')
              : t('pwa.chromiumHintTitle');

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          title={showLabels ? undefined : t('pwa.sidebarInstall')}
          aria-label={t('pwa.sidebarInstall')}
          className={`w-full min-h-[44px] flex items-center ${
            showLabels ? 'gap-3 px-3' : 'justify-center'
          } rounded-[12px] text-rodeo-dust hover:bg-rodeo-dust/15 transition-colors cursor-pointer`}
        >
          <Download className="w-5 h-5 shrink-0" strokeWidth={1.5} />
          {showLabels && <span className="truncate">{t('pwa.sidebarInstall')}</span>}
        </button>
      ) : (
        <div className="mt-4 flex flex-col items-center text-center space-y-1.5">
          <Button
            type="button"
            variant="primary"
            fullWidth
            onClick={() => void handleClick()}
            className="sm:w-auto sm:min-w-[220px]"
          >
            <Download className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>{t('pwa.downloadApp')}</span>
          </Button>
          <p className="text-text-muted">{t('pwa.downloadSubline')}</p>
        </div>
      )}

      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title={guideTitle}
        maxWidthClass="md:max-w-md"
      >
        {renderGuideContent()}
      </Modal>
    </>
  );
};
