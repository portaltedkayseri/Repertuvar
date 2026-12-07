import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Headphones,
  Music2,
  X,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import type {Song} from '../types';
import {formatFileSize, getMediaBlob} from '../utils/mediaStorage';
import {sanitizeExternalUrl} from '../utils/storage';

interface SongDetailModalProps {
  song: Song | null;
  onClose: () => void;
  playlistContext?: {
    playlistTitle: string;
    currentIndex: number;
    totalCount: number;
    onPrev?: () => void;
    onNext?: () => void;
  };
}

export const SongDetailModal: React.FC<SongDetailModalProps> = ({
  song,
  onClose,
  playlistContext,
}) => {
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [pdfDataUrl, setPdfDataUrl] = useState<string | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  useEffect(() => {
    let active = true;
    setAudioDataUrl(null);
    setPdfDataUrl(null);
    setShowPdfPreview(false);

    if (!song) return;

    if (song.audioFile?.id) {
      getMediaBlob(song.audioFile.id).then((url) => {
        if (active) setAudioDataUrl(url);
      });
    }
    if (song.pdfFile?.id) {
      getMediaBlob(song.pdfFile.id).then((url) => {
        if (active) setPdfDataUrl(url);
      });
    }

    return () => {
      active = false;
    };
  }, [song]);

  if (!song) return null;

  const safeExternalUrl = sanitizeExternalUrl(song.externalUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0D1633] border border-white/15 p-5 sm:p-6 text-[#F8FAFC] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        {playlistContext && (
          <div className="mb-3 flex items-center justify-between text-xs text-[#F5B82E] font-medium">
            <span className="truncate">{playlistContext.playlistTitle}</span>
            <span className="font-mono tabular-nums shrink-0 ml-2">
              {String(playlistContext.currentIndex + 1).padStart(2, '0')} /{' '}
              {String(playlistContext.totalCount).padStart(2, '0')}
            </span>
          </div>
        )}

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">
              {song.category} <span aria-hidden="true">·</span> {song.artist}
            </p>
            <h2
              id="song-modal-title"
              className="mt-1 text-xl sm:text-2xl font-display font-bold text-white leading-snug"
            >
              {song.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 rounded-xl bg-[#070D1F] border border-white/10 p-4">
          <h3 className="text-xs font-semibold text-[#F5B82E] tracking-wide mb-2">
            Şefin Koro Düzenleme Notları
          </h3>
          <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
            {song.notes || 'Bu eser için henüz özel bir düzenleme notu eklenmemiş.'}
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {safeExternalUrl && (
            <a
              href={safeExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white font-semibold text-sm flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Music2 className="w-4 h-4 shrink-0" />
                <span>Orijinal Şarkıyı Dinle (YouTube / Spotify)</span>
              </span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          )}

          {song.audioFile && (
            <div className="rounded-xl bg-[#070D1F] border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <span className="flex items-center gap-2 font-medium truncate">
                  <Headphones className="w-4 h-4 text-[#F5B82E] shrink-0" />
                  <span className="truncate">{song.audioFile.name}</span>
                </span>
                <span className="font-mono text-slate-400 shrink-0 tabular-nums">
                  {formatFileSize(song.audioFile.size)}
                </span>
              </div>
              {audioDataUrl ? (
                <audio controls className="w-full h-10" src={audioDataUrl}>
                  Tarayıcınız ses oynatmayı desteklemiyor.
                </audio>
              ) : (
                <p className="text-xs text-slate-400">
                  Referans ses dosyası bu cihazda bulunamadı. Şefin güncel JSON dosyasını yükleyebilirsiniz.
                </p>
              )}
            </div>
          )}

          {song.pdfFile && (
            <div className="rounded-xl bg-[#070D1F] border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <span className="flex items-center gap-2 font-medium truncate">
                  <FileText className="w-4 h-4 text-[#E30613] shrink-0" />
                  <span className="truncate">{song.pdfFile.name}</span>
                </span>
                <span className="font-mono text-slate-400 shrink-0 tabular-nums">
                  {formatFileSize(song.pdfFile.size)}
                </span>
              </div>

              {pdfDataUrl ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPdfPreview((prev) => !prev)}
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {showPdfPreview ? 'Önizlemeyi Gizle' : 'Nota / Sözleri Görüntüle'}
                  </button>
                  <a
                    href={pdfDataUrl}
                    download={song.pdfFile.name}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-[#F5B82E] hover:bg-[#e5aa22] text-[#070D1F] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF İndir</span>
                  </a>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  PDF dosyası bu cihazda bulunamadı. Şefin güncel JSON dosyasını yükleyebilirsiniz.
                </p>
              )}

              {showPdfPreview && pdfDataUrl && (
                <iframe
                  title={song.pdfFile.name}
                  src={pdfDataUrl}
                  className="w-full h-80 rounded-lg border border-white/10 bg-white"
                />
              )}
            </div>
          )}
        </div>

        {playlistContext && (playlistContext.onPrev || playlistContext.onNext) && (
          <div className="mt-6 pt-4 border-t border-white/10 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={playlistContext.onPrev}
              disabled={!playlistContext.onPrev}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-35 disabled:pointer-events-none text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Önceki Şarkı</span>
            </button>
            <button
              type="button"
              onClick={playlistContext.onNext}
              disabled={!playlistContext.onNext}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#e5aa22] disabled:opacity-35 disabled:pointer-events-none text-[#070D1F] text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Sonraki Şarkı</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
