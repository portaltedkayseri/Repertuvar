import {getAccessToken} from './googleAuth';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

const DRIVE_FOLDER_NAME = 'TED Mezunlar Korosu';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

function requireToken(): string {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Google Drive oturumu gerekli. Lütfen önce Google ile giriş yapın.');
  }
  return token;
}

export async function listDriveFiles(options?: {
  query?: string;
  kind?: 'all' | 'audio' | 'pdf' | 'json';
  pageSize?: number;
}): Promise<DriveFileItem[]> {
  const token = requireToken();
  const clauses: string[] = ['trashed = false', `mimeType != '${FOLDER_MIME}'`];

  if (options?.kind === 'audio') {
    clauses.push(
      "(mimeType contains 'audio/' or name contains '.mp3' or name contains '.wav' or name contains '.m4a')",
    );
  } else if (options?.kind === 'pdf') {
    clauses.push("(mimeType = 'application/pdf' or name contains '.pdf')");
  } else if (options?.kind === 'json') {
    clauses.push("(mimeType = 'application/json' or name contains '.json')");
  }

  if (options?.query && options.query.trim()) {
    const safeQ = options.query.trim().replace(/['\\]/g, '\\$&');
    clauses.push(`name contains '${safeQ}'`);
  }

  const params = new URLSearchParams({
    q: clauses.join(' and '),
    fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink)',
    orderBy: 'modifiedTime desc',
    pageSize: String(options?.pageSize || 30),
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Google oturum süresi doldu. Lütfen tekrar giriş yapın.');
    }
    throw new Error('Google Drive dosyaları listelenemedi.');
  }

  const json = (await res.json()) as {files?: DriveFileItem[]};
  return Array.isArray(json.files) ? json.files : [];
}

export async function findOrCreateChoirFolder(): Promise<string> {
  const token = requireToken();
  const safeName = DRIVE_FOLDER_NAME.replace(/['\\]/g, '\\$&');
  const params = new URLSearchParams({
    q: `trashed = false and mimeType = '${FOLDER_MIME}' and name = '${safeName}'`,
    fields: 'files(id,name)',
    pageSize: '1',
  });

  const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {Authorization: `Bearer ${token}`},
  });

  if (searchRes.ok) {
    const data = (await searchRes.json()) as {files?: DriveFileItem[]};
    if (data.files && data.files[0]?.id) {
      return data.files[0].id;
    }
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: FOLDER_MIME,
    }),
  });

  if (!createRes.ok) {
    throw new Error('Google Drive klasörü oluşturulamadı.');
  }
  const folder = (await createRes.json()) as DriveFileItem;
  return folder.id;
}

export async function findExistingBackupFile(
  fileName = 'ted-koro-repertuvar.json',
): Promise<DriveFileItem | null> {
  const token = requireToken();
  const safeName = fileName.replace(/['\\]/g, '\\$&');
  const params = new URLSearchParams({
    q: `trashed = false and name = '${safeName}'`,
    fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink)',
    orderBy: 'modifiedTime desc',
    pageSize: '1',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {Authorization: `Bearer ${token}`},
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {files?: DriveFileItem[]};
  return data.files?.[0] ?? null;
}

export async function uploadJsonBackupToDrive(
  jsonText: string,
  fileName = 'ted-koro-repertuvar.json',
  overwriteFileId?: string,
): Promise<DriveFileItem> {
  const token = requireToken();
  const boundary = '-------tedKoroBoundary314159';

  const metadata: Record<string, unknown> = {
    name: fileName,
    mimeType: 'application/json',
  };

  if (!overwriteFileId) {
    const folderId = await findOrCreateChoirFolder();
    metadata.parents = [folderId];
  }

  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${jsonText}\r\n` +
    `--${boundary}--`;

  const url = overwriteFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
        overwriteFileId,
      )}?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink`;

  const res = await fetch(url, {
    method: overwriteFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary="${boundary}"`,
    },
    body: multipartBody,
  });

  if (!res.ok) {
    throw new Error('Google Drive yedekleme yüklenemedi.');
  }
  return (await res.json()) as DriveFileItem;
}

export async function downloadDriveFileAsText(fileId: string): Promise<string> {
  const token = requireToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: {Authorization: `Bearer ${token}`},
    },
  );
  if (!res.ok) {
    throw new Error('Google Drive dosyası indirilemedi.');
  }
  return res.text();
}

export async function downloadDriveFileAsDataUrl(
  fileId: string,
  fallbackMime = 'application/octet-stream',
): Promise<{dataUrl: string; size: number; mimeType: string}> {
  const token = requireToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: {Authorization: `Bearer ${token}`},
    },
  );
  if (!res.ok) {
    throw new Error('Google Drive medya dosyası indirilemedi.');
  }
  const blob = await res.blob();
  if (blob.size > 15 * 1024 * 1024) {
    throw new Error('Seçilen dosya 15 MB sınırını aşıyor.');
  }
  const mimeType = blob.type || fallbackMime;
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Dosya dönüştürülemedi'));
    };
    reader.onerror = () => reject(reader.error || new Error('Dosya okunamadı'));
    reader.readAsDataURL(blob);
  });

  return {dataUrl, size: blob.size, mimeType};
}

export async function deleteDriveFile(fileId: string): Promise<void> {
  const token = requireToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    },
  );
  if (!res.ok) {
    throw new Error('Google Drive dosyası silinemedi.');
  }
}
