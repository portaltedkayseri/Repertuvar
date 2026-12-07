import {CheckCircle2, ExternalLink, Mic2, Send} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import type {SongSuggestion} from '../types';
import {sanitizeExternalUrl} from '../utils/storage';

interface SuggestSongViewProps {
  suggestions: SongSuggestion[];
  defaultMemberName?: string;
  onSubmitSuggestion: (payload: {
    suggesterName: string;
    title: string;
    artist: string;
    externalUrl?: string;
    reason: string;
  }) => Promise<void> | void;
}

export const SuggestSongView: React.FC<SuggestSongViewProps> = ({
  suggestions,
  defaultMemberName = '',
  onSubmitSuggestion,
}) => {
  const [suggesterName, setSuggesterName] = useState(defaultMemberName);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [reason, setReason] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (defaultMemberName && !suggesterName) {
      setSuggesterName(defaultMemberName);
    }
  }, [defaultMemberName, suggesterName]);

  const pendingSuggestions = suggestions.filter((s) => s.status === 'pending');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggesterName.trim() || !title.trim() || !artist.trim() || !reason.trim()) {
      return;
    }

    await onSubmitSuggestion({
      suggesterName: suggesterName.trim(),
      title: title.trim(),
      artist: artist.trim(),
      externalUrl: externalUrl.trim() || undefined,
      reason: reason.trim(),
    });

    setTitle('');
    setArtist('');
    setExternalUrl('');
    setReason('');
    setSubmittedSuccess(true);
    setTimeout(() => setSubmittedSuccess(false), 5000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Suggestion Form */}
      <section className="lg:col-span-7 rounded-2xl bg-[#0D1633] border border-white/10 p-5 sm:p-7 space-y-5">
        <div>
          <p className="text-xs font-medium text-[#F5B82E]">
            Koro Üyesi Şarkı Tavsiyesi
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white">
            Yeni Şarkı Öner
          </h1>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Koromuzun repertuvarına yakışacağını düşündüğünüz şarkıyı önerin. Öneriniz Şef onayına iletilir.
          </p>
        </div>

        {submittedSuccess && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-4 flex items-start gap-3 text-sm text-emerald-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Öneriniz alındı!</p>
              <p className="text-xs text-emerald-200/90 mt-0.5">
                Şarkı tavsiyeniz &ldquo;Onay Bekleyen Öneriler&rdquo; listesine eklendi. Şef onayladığında ana repertuvarda yer alacak.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="suggester-name"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Adınız Soyadınız *
            </label>
            <input
              id="suggester-name"
              type="text"
              required
              value={suggesterName}
              onChange={(e) => setSuggesterName(e.target.value)}
              placeholder="Örn: Selin Arslan"
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="suggest-song-title"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Önerilen Şarkı Adı *
              </label>
              <input
                id="suggest-song-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Yalnızlık Senfonisi"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
              />
            </div>

            <div>
              <label
                htmlFor="suggest-artist"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Sanatçı Adı *
              </label>
              <input
                id="suggest-artist"
                type="text"
                required
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Örn: Sertab Erener"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="suggest-url"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              YouTube / Spotify Linki (İsteğe Bağlı)
            </label>
            <input
              id="suggest-url"
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
            />
          </div>

          <div>
            <label
              htmlFor="suggest-reason"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Neden bu şarkıyı söylemeliyiz? *
            </label>
            <textarea
              id="suggest-reason"
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Çok sesli vokal düzenlemesine uygunluğu, konser enerjisi veya sahne fikriniz..."
              className="w-full p-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E] resize-y"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Öneriyi Şefe Gönder</span>
          </button>
        </form>
      </section>

      {/* Pending Suggestions Feed */}
      <aside className="lg:col-span-5 rounded-2xl bg-[#0D1633] border border-white/10 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-display font-bold text-white">
            Onay Bekleyen Öneriler
          </h2>
          <span className="font-mono text-xs text-[#F5B82E] tabular-nums">
            {pendingSuggestions.length} Bekleyen
          </span>
        </div>

        {pendingSuggestions.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <Mic2 className="w-7 h-7 text-slate-500 mx-auto" />
            <p className="text-sm text-slate-400">
              Şu anda onay bekleyen şarkı önerisi bulunmuyor. İlk öneriyi siz gönderebilirsiniz.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {pendingSuggestions.map((sug) => {
              const safeUrl = sanitizeExternalUrl(sug.externalUrl);
              return (
                <div key={sug.id} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-400">
                        Öneren: {sug.suggesterName} <span aria-hidden="true">·</span> {sug.artist}
                      </p>
                      <h3 className="text-base font-display font-semibold text-white">
                        {sug.title}
                      </h3>
                    </div>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${sug.title} bağlantısını aç`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-300 hover:text-[#F5B82E] hover:bg-white/5 shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {sug.reason}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
};
