import {Lock, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {CONDUCTOR_PIN} from '../data/seedData';

interface AdminPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AdminPinModal: React.FC<AdminPinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError('');
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (cleaned.length !== 4) {
      setError('Lütfen 4 haneli şef PIN kodunu girin.');
      return;
    }

    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({pin: cleaned}),
      });
      if (res.ok) {
        onSuccess();
        onClose();
        return;
      }
      if (res.status === 401) {
        setError('Hatalı PIN kodu. Varsayılan Şef PIN: 1928');
        return;
      }
    } catch {
      // Offline PWA fallback verification
    }

    if (cleaned === CONDUCTOR_PIN) {
      onSuccess();
      onClose();
    } else {
      setError('Hatalı PIN kodu. Varsayılan Şef PIN: 1928');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#0D1633] border border-white/15 p-6 text-[#F8FAFC] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E30613]/15 border border-[#E30613]/30 flex items-center justify-center text-[#E30613]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 id="pin-modal-title" className="text-lg font-display font-bold text-white">
                Şef (Admin) Girişi
              </h2>
              <p className="text-xs text-slate-400">4 haneli yetki PIN kodunu girin</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <input
              ref={inputRef}
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                setError('');
              }}
              placeholder="••••"
              aria-label="4 haneli Şef PIN kodu"
              className="w-full min-h-[54px] text-center font-mono text-2xl tracking-[0.6em] rounded-xl bg-[#070D1F] border border-white/15 text-white placeholder:text-slate-600 focus:outline-none focus:border-[#F5B82E]"
            />
            <p className="mt-2 text-xs text-slate-400 text-center">
              Yönetim modunu açmak için şef PIN kodunu (Örn: <span className="font-mono text-[#F5B82E]">1928</span>) girin.
            </p>
          </div>

          {error && (
            <p className="text-xs text-[#E30613] text-center font-medium">{error}</p>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Giriş Yap
          </button>
        </form>
      </div>
    </div>
  );
};
