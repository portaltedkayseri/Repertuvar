import {INITIAL_CHOIR_DATA} from '../data/seedData';
import type {ChoirAppData, ChoirMember, ExportBundle, SongSuggestion} from '../types';
import {getMediaBlob, saveMediaBlob} from './mediaStorage';

const STORAGE_KEY = 'ted_mezunlar_koro_data_v1';
const ADMIN_SESSION_KEY = 'ted_mezunlar_koro_admin_v1';
const PROFILE_KEY = 'ted_mezunlar_koro_my_profile_v1';

export function loadLocalChoirData(): ChoirAppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_CHOIR_DATA));
      return INITIAL_CHOIR_DATA;
    }
    const parsed = JSON.parse(raw) as Partial<ChoirAppData>;
    return {
      songs: Array.isArray(parsed.songs) ? parsed.songs : INITIAL_CHOIR_DATA.songs,
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : INITIAL_CHOIR_DATA.playlists,
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : INITIAL_CHOIR_DATA.suggestions,
      members: Array.isArray(parsed.members) ? parsed.members : INITIAL_CHOIR_DATA.members,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return INITIAL_CHOIR_DATA;
  }
}

export function saveLocalChoirData(data: ChoirAppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadAdminSession(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveAdminSession(isAdmin: boolean): void {
  try {
    if (isAdmin) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } else {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore
  }
}

export function loadMyMemberId(): string | null {
  try {
    return localStorage.getItem(PROFILE_KEY);
  } catch {
    return null;
  }
}

export function saveMyMemberId(id: string): void {
  try {
    localStorage.setItem(PROFILE_KEY, id);
  } catch {
    // Ignore
  }
}

export function sanitizeExternalUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export async function createExportBundle(data: ChoirAppData): Promise<ExportBundle> {
  const mediaBlobs: Record<string, string> = {};
  let totalChars = 0;
  const MAX_EMBEDDED_CHARS = 12 * 1024 * 1024; // Keep JSON export practical for WhatsApp sharing

  for (const song of data.songs) {
    const attachmentIds = [song.audioFile?.id, song.pdfFile?.id].filter(
      (id): id is string => Boolean(id),
    );
    for (const id of attachmentIds) {
      const blob = await getMediaBlob(id);
      if (blob && totalChars + blob.length <= MAX_EMBEDDED_CHARS) {
        mediaBlobs[id] = blob;
        totalChars += blob.length;
      }
    }
  }

  return {
    ...data,
    version: 1,
    mediaBlobs: Object.keys(mediaBlobs).length > 0 ? mediaBlobs : undefined,
  };
}

export async function parseAndImportBundle(rawJson: string): Promise<ChoirAppData> {
  const parsed = JSON.parse(rawJson) as Partial<ExportBundle>;
  if (!parsed || !Array.isArray(parsed.songs) || !Array.isArray(parsed.playlists)) {
    throw new Error('Geçersiz repertuvar JSON dosyası. Lütfen şefin paylaştığı güncel listeyi seçin.');
  }

  if (parsed.mediaBlobs && typeof parsed.mediaBlobs === 'object') {
    for (const [id, dataUrl] of Object.entries(parsed.mediaBlobs)) {
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
        await saveMediaBlob(id, dataUrl);
      }
    }
  }

  const nextData: ChoirAppData = {
    songs: parsed.songs,
    playlists: parsed.playlists,
    suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
    members: Array.isArray(parsed.members) ? parsed.members : [],
    updatedAt: new Date().toISOString(),
  };

  saveLocalChoirData(nextData);
  return nextData;
}

export async function fetchServerSync(): Promise<ChoirAppData | null> {
  try {
    const res = await fetch('/api/sync', {cache: 'no-store'});
    if (!res.ok) return null;
    const remote = (await res.json()) as ChoirAppData;
    if (!remote || !Array.isArray(remote.songs)) return null;
    return remote;
  } catch {
    return null;
  }
}

export async function pushMemberToServer(member: ChoirMember): Promise<ChoirAppData | null> {
  try {
    const res = await fetch('/api/members', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(member),
    });
    if (!res.ok) return null;
    return (await res.json()) as ChoirAppData;
  } catch {
    return null;
  }
}

export async function pushSuggestionToServer(suggestion: SongSuggestion): Promise<ChoirAppData | null> {
  try {
    const res = await fetch('/api/suggestions', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(suggestion),
    });
    if (!res.ok) return null;
    return (await res.json()) as ChoirAppData;
  } catch {
    return null;
  }
}

export async function pushAdminStateToServer(data: ChoirAppData, pin: string): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/state', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-conductor-pin': pin,
      },
      body: JSON.stringify(data),
    });
    return res.ok;
  } catch {
    return false;
  }
}
