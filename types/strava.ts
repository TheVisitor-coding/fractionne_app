export interface StravaTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number; // Unix timestamp (seconds)
  athlete_id: number;
  athlete_name: string;
}

export interface StravaUploadResponse {
  id: number;
  status: string;
  error: string | null;
  activity_id: number | null;
}

export type StravaUploadStatus =
  | 'idle'
  | 'uploading'
  | 'polling'
  | 'success'
  | 'error';
