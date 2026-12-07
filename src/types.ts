export interface MediaAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  category: string;
  notes: string;
  externalUrl?: string;
  audioFile?: MediaAttachment;
  pdfFile?: MediaAttachment;
  createdAt: string;
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  songIds: string[];
  createdAt: string;
}

export type SuggestionStatus = 'pending' | 'approved';

export interface SongSuggestion {
  id: string;
  suggesterName: string;
  title: string;
  artist: string;
  externalUrl?: string;
  reason: string;
  status: SuggestionStatus;
  createdAt: string;
}

export type MemberGender = 'Kadın' | 'Erkek' | 'Belirtmek İstemiyorum';
export type VoicePart = 'Soprano' | 'Alto' | 'Tenor' | 'Bas' | 'Belirsiz';

export interface ChoirMember {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  gender: MemberGender;
  voicePart?: VoicePart;
  createdAt: string;
}

export interface ChoirAppData {
  songs: Song[];
  playlists: Playlist[];
  suggestions: SongSuggestion[];
  members: ChoirMember[];
  updatedAt: string;
}

export interface ExportBundle extends ChoirAppData {
  version: number;
  mediaBlobs?: Record<string, string>;
}

export type AppTab = 'repertoire' | 'playlists' | 'suggest' | 'members' | 'admin';
