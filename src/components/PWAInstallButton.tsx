import {AlertCircle, Check, Copy, Download, Share2, Smartphone, X} from 'lucide-react';
import React, {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'compact';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'primary',
  className = '',
}) => {
  const {isInstallable, isInstalled, isIOS, isAndroid, isInAppBrowser, install} =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'compact'
            ? `inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`
            : `inline-flex items-center justify-center gap-2.5 min-h-[48px] px-5 py-3 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-sm font-semibold shadow-lg shadow-[#E30613]/25 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${className}`
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Uygulamayı İndir</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0D1633] border border-white/15 p-6 text-[#F8FAFC] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#E30613]/15 border border-[#E30613]/30 flex items-center justify-center text-[#E30613]">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="install-guide-title" className="text-lg font-display font-bold">
                    Telefonuna Uygulama Olarak Kur
                  </h3>
                  <p className="text-xs text-slate-400">
                    APK / Ana Ekran Kısayolu (Çevrimdışı Uyumlu)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Kapat"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInAppBrowser && (
              <div className="mt-4 rounded-xl bg-amber-500/15 border border-amber-400/30 p-3.5 flex items-start gap-2.5 text-xs text-amber-100">
                <AlertCircle className="w-4 h-4 text-[#F5B82E] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#F5B82E]">
                    Uygulama İçi Tarayıcı Algılandı (WhatsApp / Sosyal Medya)
                  </p>
                  <p className="leading-relaxed">
                    Doğrudan kurulum için sağ üst veya alt menüden{' '}
                    <strong className="text-white">
                      {isIOS ? "Safari'de Aç" : "Chrome'da / Tarayıcıda Aç"}
                    </strong>{' '}
                    seçeneğine dokunun ya da aşağıdaki linki kopyalayıp tarayıcınıza yapıştırın.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-4 space-y-4 text-sm text-slate-200 leading-relaxed">
              {isIOS ? (
                <div className="rounded-xl bg-[#070D1F] border border-white/10 p-4 space-y-2.5">
                  <p className="font-semibold text-[#F5B82E]">iPhone / iPad (Safari) Adımları:</p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-[#F5B82E] tabular-nums">1.</span>
                    <span>
                      Linki <strong className="text-white">Safari</strong> ile açın ve alttaki{' '}
                      <strong className="text-white inline-flex items-center gap-1">
                        <Share2 className="w-3.5 h-3.5" /> Paylaş
                      </strong>{' '}
                      simgesine dokunun.
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-[#F5B82E] tabular-nums">2.</span>
                    <span>
                      Aşağı kaydırıp <strong className="text-white">Ana Ekrana Ekle</strong> seçeneğine dokunun.
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-[#F5B82E] tabular-nums">3.</span>
                    <span>Sağ üstten <strong className="text-white">Ekle</strong> butonuna basın.</span>
                  </p>
                </div>
              ) : isAndroid ? (
                <div className="rounded-xl bg-[#070D1F] border border-white/10 p-4 space-y-2.5">
                  <p className="font-semibold text-[#F5B82E]">Android (Chrome / WebAPK) Adımları:</p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-[#F5B82E] tabular-nums">1.</span>
                    <span>
                      Sayfayı <strong className="text-white">Google Chrome</strong> ile açın ve sağ üstteki{' '}
                      <strong className="text-white">⋮ Menü</strong> simgesine dokunun.
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-[#F5B82E] tabular-nums">2.</span>
                    <span>
                      <strong className="text-white">Uygulamayı Yükle</strong> veya{' '}
                      <strong className="text-white">Ana Ekrana Ekle</strong> seçeneğini seçin.
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="font-mono text-[#F5B82E] tabular-nums">3.</span>
                    <span>Onayladığınızda telefonunuza tam ekran TED Koro uygulaması olarak kurulur.</span>
                  </p>
                </div>
              ) : (
                <div className="rounded-xl bg-[#070D1F] border border-white/10 p-4 space-y-2.5">
                  <p className="font-semibold text-[#F5B82E]">Kurulum Talimatı:</p>
                  <p>
                    Tarayıcı adres çubuğundaki <strong className="text-white">Yükle</strong> simgesine veya telefonunuzun tarayıcı menüsünden{' '}
                    <strong className="text-white">Ana Ekrana Ekle / Uygulamayı Yükle</strong> seçeneğine dokunun.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={handleCopyUrl}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#070D1F] hover:bg-white/5 border border-white/15 text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Portal Linki Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#F5B82E]" />
                    <span>Portal Linkini Kopyala</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full min-h-[46px] rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Anladım
            </button>
          </div>
        </div>
      )}
    </>
  );
};
