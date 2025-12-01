export interface UploadedFile {
  id: string;
  name: string;
  type: string;
  data: string; // Base64 string
  size: number;
}

export interface SearchResult {
  source: string;
  sentence: string;
  translation: string;
  context: string;
}

export interface SavedVocabularyItem extends SearchResult {
  id: string;
  dateAdded: number;
}

export enum LoadingState {
  IDLE = 'IDLE',
  READING_FILES = 'READING_FILES',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}