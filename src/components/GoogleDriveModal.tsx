import {
  AlertTriangle,
  CloudUpload,
  Download,
  ExternalLink,
  FileAudio,
  FileJson,
  FileText,
  FolderOpen,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useState} from 'react';
import {CONDUCTOR_PIN} from '../data/seedData';
import type {ChoirAppData, MediaAttachment} from '../types';
import {
  getAccessToken,
  getCurrentGoogleUser,
  googleLogout,
  googleSignIn,
  initAuth,
} from '../utils/googleAuth';
import {
  deleteDriveFile,
  downloadDriveFileAsDataUrl,
  downloadDriveFileAsText,
  type DriveFileItem,
  findExistingBackupFile,
  listDriveFiles,
  uploadJsonBackupToDrive,
} from '../utils/googleDrive';
import {
  formatFileSize,
  saveMediaBlob,
  uploadMediaToServer,
} from '../utils/mediaStorage';
import {createExportBundle} from '../utils/storage';
import {GoogleSignInButton} from './GoogleSignInButton';

export type DriveModalMode = 'archive' | 'audio' | 'pdf';

interface GoogleDriveModalProps {
  isOpen: boolean;
  mode: DriveModalMode;
  isAdmin: boolean;
  appData?: ChoirAppData;
  onClose: () => void;
  onPickMedia?: (attachment: MediaAttachment) => void;
  onImportJsonText?: (rawJson: string) => Promise<void>;
  onNotify?: (msg: string) => void;
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({
  isOpen,
  mode,
  isAdmin,
  appData,
  onClose,
  onPickMedia,
  onImportJsonText,
  onNotify,
}) => {
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getAccessToken());
  const [userEmail, setUserEmail] = useState<string | null>(
    () => getCurrentGoogleUser()?.email ?? null,
  );
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyFileId, setBusyFileId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKind, setFilterKind] = useState<'all' | 'audio' | 'pdf' | 'json'>(
    mode === 'audio' ? 'audio' : mode === 'pdf' ? 'pdf' : 'all',
  );
  const [error, setError] = useState<string | null>(null);

  // Explicit user confirmation states for destructive / mutating Drive operations
  const [pendingDeleteFile, setPendingDeleteFile] = useState<DriveFileItem | null>(
    null,
  );
  const [pendingOverwriteFile, setPendingOverwriteFile] =
    useState<DriveFileItem | null>(null);

  useEffect(() => {
    setFilterKind(mode === 'audio' ? 'audio' : mode === 'pdf' ? 'pdf' : 'all');
  }, [mode]);

  useEffect(() => {
    const unsub = initAuth(
      (user) => {
        setNeedsAuth(false);
        setUserEmail(user.email);
      },
      () => {
        setNeedsAuth(true);
        setUserEmail(null);
      },
    );
    return () => unsub();
  }, []);

  const loadFiles = useCallback(async () => {
    if (!getAccessToken()) {
      setNeedsAuth(true);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await listDriveFiles({
        query: searchQuery,
        kind: filterKind,
        pageSize: 30,
      });
      setFiles(list);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Google Drive dosyaları alınamadı.';
      setError(msg);
      if (msg.includes('oturum')) {
        setNeedsAuth(true);
      }
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filterKind]);

  useEffect(() => {
    if (isOpen && getAccessToken()) {
      setNeedsAuth(false);
      setUserEmail(getCurrentGoogleUser()?.email ?? null);
      void loadFiles();
    } else if (isOpen) {
      setNeedsAuth(true);
    }
  }, [isOpen, loadFiles]);

  if (!isOpen) return null;

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await googleSignIn();
      setUserEmail(result.user.email);
      setNeedsAuth(false);
      await loadFiles();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Google ile giriş yapılamadı.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await googleLogout();
    setNeedsAuth(true);
    setUserEmail(null);
    setFiles([]);
  };

  const handlePickMediaFile = async (file: DriveFileItem) => {
    if (!onPickMedia) return;
    setBusyFileId(file.id);
    setError(null);
    try {
      const fallbackMime =
        mode === 'audio' ? 'audio/mpeg' : 'application/pdf';
      const {dataUrl, size, mimeType} = await downloadDriveFileAsDataUrl(
        file.id,
        file.mimeType || fallbackMime,
      );
      const prefix = mode === 'audio' ? 'audio' : 'pdf';
      const id = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaBlob(id, dataUrl);
      if (isAdmin) {
        void uploadMediaToServer(id, dataUrl, CONDUCTOR_PIN);
      }
      onPickMedia({
        id,
        name: file.name,
        mimeType,
        size,
      });
      onNotify?.(`"${file.name}" Google Drive'dan şarkıya eklendi.`);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Dosya Google Drive üzerinden alınamadı.',
      );
    } finally {
      setBusyFileId(null);
    }
  };

  const handleImportJsonFromDrive = async (file: DriveFileItem) => {
    if (!onImportJsonText) return;
    setBusyFileId(file.id);
    setError(null);
    try {
      const text = await downloadDriveFileAsText(file.id);
      await onImportJsonText(text);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'JSON dosyası Google Drive üzerinden yüklenemedi.',
      );
    } finally {
      setBusyFileId(null);
    }
  };

  const handleStartBackup = async () => {
    if (!appData) return;
    setLoading(true);
    setError(null);
    try {
      const existing = await findExistingBackupFile('ted-koro-repertuvar.json');
      if (existing) {
        setPendingOverwriteFile(existing);
        setLoading(false);
        return;
      }
      const bundle = await createExportBundle(appData);
      await uploadJsonBackupToDrive(
        JSON.stringify(bundle, null, 2),
        'ted-koro-repertuvar.json',
      );
      onNotify?.('Repertuvar yedeği Google Drive klasörüne kaydedildi.');
      await loadFiles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Google Drive yedeklemesi başarısız.',
      );
    } finally {
      setLoading(false);
    }
  };

  const confirmOverwriteBackup = async () => {
    if (!pendingOverwriteFile || !appData) return;
    const target = pendingOverwriteFile;
    setPendingOverwriteFile(null);
    setLoading(true);
    setError(null);
    try {
      const bundle = await createExportBundle(appData);
      await uploadJsonBackupToDrive(
        JSON.stringify(bundle, null, 2),
        target.name,
        target.id,
      );
      onNotify?.(`"${target.name}" Google Drive üzerinde güncellendi.`);
      await loadFiles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Drive dosyası güncellenemedi.',
      );
    } finally {
      setLoading(false);
    }
  };

  const confirmDeleteDriveFile = async () => {
    if (!pendingDeleteFile) return;
    const target = pendingDeleteFile;
    setPendingDeleteFile(null);
    setBusyFileId(target.id);
    setError(null);
    try {
      await deleteDriveFile(target.id);
      setFiles((prev) => prev.filter((f) => f.id !== target.id));
      onNotify?.(`"${target.name}" Google Drive'dan silindi.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Google Drive dosyası silinemedi.',
      );
    } finally {
      setBusyFileId(null);
    }
  };

  const modalTitle =
    mode === 'audio'
      ? "Google Drive'dan Ses Dosyası Seç"
      : mode === 'pdf'
        ? "Google Drive'dan Nota / Söz PDF Seç"
        : 'Google Drive Koro Arşivi ve Yedekleme';

  const renderFileIcon = (item: DriveFileItem) => {
    const lower = item.name.toLowerCase();
    if (
      item.mimeType.startsWith('audio/') ||
      lower.endsWith('.mp3') ||
      lower.endsWith('.wav') ||
      lower.endsWith('.m4a')
    ) {
      return <FileAudio className="w-5 h-5 text-[#F5B82E] shrink-0" />;
    }
    if (item.mimeType === 'application/pdf' || lower.endsWith('.pdf')) {
      return <FileText className="w-5 h-5 text-[#E30613] shrink-0" />;
    }
    if (item.mimeType === 'application/json' || lower.endsWith('.json')) {
      return <FileJson className="w-5 h-5 text-emerald-400 shrink-0" />;
    }
    return <FolderOpen className="w-5 h-5 text-slate-300 shrink-0" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#0D1633] border border-white/15 p-5 sm:p-6 text-[#F8FAFC] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden shrink-0" />

        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10 shrink-0">
          <div>
            <p className="text-xs font-medium text-[#F5B82E]">
              Google Drive Entegrasyonu
            </p>
            <h2 id="drive-modal-title" className="text-lg sm:text-xl font-display font-bold text-white">
              {modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Destructive / Mutating Action Confirmation Sub-Dialogs */}
        {pendingOverwriteFile && (
          <div className="my-4 rounded-xl bg-amber-500/15 border border-amber-400/40 p-4 space-y-3 shrink-0">
            <div className="flex items-start gap-2.5 text-sm text-amber-100">
              <AlertTriangle className="w-5 h-5 text-[#F5B82E] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">
                  Mevcut Yedek Dosyasının Üzerine Yazılsın mı?
                </p>
                <p className="text-xs text-amber-100/90 mt-1 leading-relaxed">
                  Google Drive hesabınızda <strong className="text-white">{pendingOverwriteFile.name}</strong> dosyası zaten mevcut. Onaylarsanız mevcut içeriğin üzerine güncel repertuvar ve playlist verileri yazılacaktır.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingOverwriteFile(null)}
                className="min-h-[40px] px-4 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={confirmOverwriteBackup}
                className="min-h-[40px] px-4 rounded-lg bg-[#F5B82E] hover:bg-[#e5aa22] text-xs font-semibold text-[#070D1F] cursor-pointer"
              >
                Üzerine Yazmayı Onayla
              </button>
            </div>
          </div>
        )}

        {pendingDeleteFile && (
          <div className="my-4 rounded-xl bg-[#E30613]/15 border border-[#E30613]/40 p-4 space-y-3 shrink-0">
            <div className="flex items-start gap-2.5 text-sm text-red-100">
              <AlertTriangle className="w-5 h-5 text-[#E30613] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">
                  Google Drive Dosyası Silinsin mi?
                </p>
                <p className="text-xs text-red-100/90 mt-1 leading-relaxed">
                  <strong className="text-white">{pendingDeleteFile.name}</strong> dosyasını Google Drive hesabınızdan silmek üzeresiniz. Bu işlem geri alınamaz.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteFile(null)}
                className="min-h-[40px] px-4 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={confirmDeleteDriveFile}
                className="min-h-[40px] px-4 rounded-lg bg-[#E30613] hover:bg-[#c80510] text-xs font-semibold text-white cursor-pointer"
              >
                Kalıcı Olarak Sil
              </button>
            </div>
          </div>
        )}

        {needsAuth ? (
          <div className="py-10 px-4 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-[#070D1F] border border-white/10 flex items-center justify-center mx-auto text-[#F5B82E]">
              <FolderOpen className="w-7 h-7" />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h3 className="text-base font-display font-bold text-white">
                Google Drive Hesabınızı Bağlayın
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Google Drive&apos;daki koro notalarını, referans ses kayıtlarını ve repertuvar yedeklerini görüntülemek veya aktarmak için Google hesabınızla izin verin.
              </p>
            </div>
            {error && <p className="text-xs text-[#E30613]">{error}</p>}
            <div className="flex justify-center">
              <GoogleSignInButton onClick={handleSignIn} disabled={loading} />
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto pt-4 space-y-4">
            {/* Connected User Bar + Backup Action */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#070D1F] border border-white/10 px-4 py-3">
              <div className="text-xs text-slate-300 truncate">
                Bağlı Hesap:{' '}
                <strong className="text-white">{userEmail || 'Google Hesabı'}</strong>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {mode === 'archive' && isAdmin && appData && (
                  <button
                    type="button"
                    onClick={handleStartBackup}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#F5B82E] hover:bg-[#e5aa22] text-[#070D1F] text-xs font-semibold cursor-pointer"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>Drive&apos;a Yedekle</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void loadFiles()}
                  aria-label="Drive listesini yenile"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Çıkış</span>
                </button>
              </div>
            </div>

            {/* Search & Filter */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void loadFiles();
                  }}
                  placeholder="Drive dosyalarında ara..."
                  className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
                />
              </div>

              {mode === 'archive' && (
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(
                    [
                      {id: 'all', label: 'Tümü'},
                      {id: 'json', label: 'JSON'},
                      {id: 'audio', label: 'Ses'},
                      {id: 'pdf', label: 'PDF'},
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterKind(tab.id)}
                      className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        filterKind === tab.id
                          ? 'bg-[#F5B82E] text-[#070D1F]'
                          : 'bg-[#070D1F] text-slate-300 border border-white/10 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-xl bg-[#E30613]/15 border border-[#E30613]/30 p-3 text-xs text-red-200">
                {error}
              </div>
            )}

            {/* File List */}
            {loading && files.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Google Drive dosyaları yükleniyor...
              </div>
            ) : files.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Eşleşen Google Drive dosyası bulunamadı.
              </div>
            ) : (
              <ul className="divide-y divide-white/10 rounded-xl bg-[#070D1F] border border-white/10 px-4">
                {files.map((item) => {
                  const isJson =
                    item.mimeType === 'application/json' ||
                    item.name.toLowerCase().endsWith('.json');
                  const isBusy = busyFileId === item.id;
                  const sizeNum = item.size ? Number(item.size) : 0;

                  return (
                    <li
                      key={item.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="mt-0.5">{renderFileIcon(item)}</div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-400 font-mono tabular-nums">
                            {sizeNum > 0 ? formatFileSize(sizeNum) : 'Google Dosyası'}
                            {item.modifiedTime
                              ? ` · ${new Date(item.modifiedTime).toLocaleDateString('tr-TR')}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {(mode === 'audio' || mode === 'pdf') && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handlePickMediaFile(item)}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#E30613] hover:bg-[#c80510] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{isBusy ? 'Alınıyor...' : 'Şarkıya Ekle'}</span>
                          </button>
                        )}

                        {mode === 'archive' && isJson && onImportJsonText && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleImportJsonFromDrive(item)}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{isBusy ? 'Yükleniyor...' : 'Repertuvara Yükle'}</span>
                          </button>
                        )}

                        {item.webViewLink && (
                          <a
                            href={item.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${item.name} Drive'da aç`}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/15 text-slate-200"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}

                        {mode === 'archive' && isAdmin && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setPendingDeleteFile(item)}
                            aria-label={`${item.name} Drive'dan sil`}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-[#E30613]/20 text-slate-300 hover:text-[#E30613] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
