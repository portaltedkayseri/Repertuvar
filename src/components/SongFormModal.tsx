import {FileText, FolderOpen, Headphones, Trash2, Upload, X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {CONDUCTOR_PIN, DEFAULT_CATEGORIES} from '../data/seedData';
import type {MediaAttachment, Song} from '../types';
import {
  formatFileSize,
  readFileAsDataUrl,
  saveMediaBlob,
  uploadMediaToServer,
} from '../utils/mediaStorage';
import {GoogleDriveModal} from './GoogleDriveModal';

interface SongFormModalProps {
  isOpen: boolean;
  initialSong: Song | null;
  onClose: () => void;
  onSave: (song: Song) => void;
}

export const SongFormModal: React.FC<SongFormModalProps> = ({
  isOpen,
  initialSong,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [audioFile, setAudioFile] = useState<MediaAttachment | undefined>(undefined);
  const [pdfFile, setPdfFile] = useState<MediaAttachment | undefined>(undefined);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [drivePickerMode, setDrivePickerMode] = useState<'audio' | 'pdf' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialSong) {
      setTitle(initialSong.title);
      setArtist(initialSong.artist);
      if (DEFAULT_CATEGORIES.includes(initialSong.category)) {
        setCategory(initialSong.category);
        setCustomCategory('');
      } else {
        setCategory('__custom__');
        setCustomCategory(initialSong.category);
      }
      setNotes(initialSong.notes);
      setExternalUrl(initialSong.externalUrl || '');
      setAudioFile(initialSong.audioFile);
      setPdfFile(initialSong.pdfFile);
    } else {
      setTitle('');
      setArtist('');
      setCategory(DEFAULT_CATEGORIES[0]);
      setCustomCategory('');
      setNotes('');
      setExternalUrl('');
      setAudioFile(undefined);
      setPdfFile(undefined);
    }
    setUploadError(null);
  }, [isOpen, initialSong]);

  if (!isOpen) return null;

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('Ses dosyası 15 MB boyutunu aşmamalıdır.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const id = `audio-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaBlob(id, dataUrl);
      void uploadMediaToServer(id, dataUrl, CONDUCTOR_PIN);
      setAudioFile({
        id,
        name: file.name,
        mimeType: file.type || 'audio/mpeg',
        size: file.size,
      });
    } catch {
      setUploadError('Ses dosyası yüklenirken hata oluştu.');
    }
    e.target.value = '';
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('PDF dosyası 15 MB boyutunu aşmamalıdır.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const id = `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaBlob(id, dataUrl);
      void uploadMediaToServer(id, dataUrl, CONDUCTOR_PIN);
      setPdfFile({
        id,
        name: file.name,
        mimeType: file.type || 'application/pdf',
        size: file.size,
      });
    } catch {
      setUploadError('PDF dosyası yüklenirken hata oluştu.');
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) return;
    setIsSaving(true);
    const resolvedCategory =
      category === '__custom__'
        ? customCategory.trim() || 'Genel'
        : category;

    const song: Song = {
      id: initialSong?.id || `song-${Date.now()}`,
      title: title.trim(),
      artist: artist.trim(),
      category: resolvedCategory,
      notes: notes.trim(),
      externalUrl: externalUrl.trim() || undefined,
      audioFile,
      pdfFile,
      createdAt: initialSong?.createdAt || new Date().toISOString(),
    };

    onSave(song);
    setIsSaving(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-form-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0D1633] border border-white/15 p-5 sm:p-6 text-[#F8FAFC] shadow-2xl">
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <h2 id="song-form-title" className="text-xl font-display font-bold text-white">
            {initialSong ? 'Şarkıyı Düzenle' : 'Repertuvara Yeni Şarkı Ekle'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Şarkı Adı *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Gülpembe"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Orijinal Sanatçı *
              </label>
              <input
                type="text"
                required
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Örn: Barış Manço"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Kategori *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F5B82E]"
              >
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">Diğer (Özel Kategori Yaz)</option>
              </select>
            </div>

            {category === '__custom__' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Özel Kategori Adı *
                </label>
                <input
                  type="text"
                  required
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Örn: 90'lar Rock"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Koro Düzenleme Notları
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Örn: Soprano girişli, Ton: La Minör, nakaratta 3 sesli armoni..."
              className="w-full p-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E] resize-y"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Orijinal Şarkı Bağlantısı (YouTube / Spotify)
            </label>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... veya https://open.spotify.com/..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
            />
          </div>

          {uploadError && (
            <p className="text-xs text-[#E30613] font-medium">{uploadError}</p>
          )}

          {/* Media Uploads: Audio + PDF (Local Device or Google Drive) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl bg-[#070D1F] border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <Headphones className="w-4 h-4 text-[#F5B82E]" />
                <span>Referans Ses (MP3 / WAV)</span>
              </div>

              {audioFile ? (
                <div className="flex items-center justify-between gap-2 text-xs text-slate-300 bg-white/5 rounded-lg p-2">
                  <span className="truncate">
                    {audioFile.name} ({formatFileSize(audioFile.size)})
                  </span>
                  <button
                    type="button"
                    onClick={() => setAudioFile(undefined)}
                    aria-label="Ses dosyasını kaldır"
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-400 hover:text-[#E30613] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="min-h-[40px] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Cihazdan Ses Yükle</span>
                    <input
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a"
                      onChange={handleAudioUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setDrivePickerMode('audio')}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#131F42] hover:bg-[#192854] border border-white/10 text-xs font-medium text-[#F5B82E] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Google Drive&apos;dan Seç</span>
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#070D1F] border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <FileText className="w-4 h-4 text-[#E30613]" />
                <span>Nota / Söz PDF&apos;i</span>
              </div>

              {pdfFile ? (
                <div className="flex items-center justify-between gap-2 text-xs text-slate-300 bg-white/5 rounded-lg p-2">
                  <span className="truncate">
                    {pdfFile.name} ({formatFileSize(pdfFile.size)})
                  </span>
                  <button
                    type="button"
                    onClick={() => setPdfFile(undefined)}
                    aria-label="PDF dosyasını kaldır"
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-400 hover:text-[#E30613] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="min-h-[40px] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Cihazdan PDF Yükle</span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handlePdfUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setDrivePickerMode('pdf')}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#131F42] hover:bg-[#192854] border border-white/10 text-xs font-medium text-[#F5B82E] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Google Drive&apos;dan Seç</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-slate-200 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-sm font-semibold text-white cursor-pointer"
            >
              {initialSong ? 'Değişiklikleri Kaydet' : 'Repertuvara Ekle'}
            </button>
          </div>
        </form>
      </div>

      {drivePickerMode && (
        <GoogleDriveModal
          isOpen={true}
          mode={drivePickerMode}
          isAdmin={true}
          onClose={() => setDrivePickerMode(null)}
          onPickMedia={(attachment) => {
            if (drivePickerMode === 'audio') {
              setAudioFile(attachment);
            } else {
              setPdfFile(attachment);
            }
          }}
        />
      )}
    </div>
  );
};
