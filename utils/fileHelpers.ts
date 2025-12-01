import { UploadedFile } from '../types';

export const readTextFile = (file: File): Promise<UploadedFile> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const textContent = reader.result as string;
      
      // Normalize MIME type
      let mimeType = 'text/plain'; // Default for our usage

      resolve({
        id: Math.random().toString(36).substring(7),
        name: file.name,
        type: mimeType,
        data: textContent, // Raw text content
        size: file.size,
      });
    };
    reader.onerror = reject;
    reader.readAsText(file); // Read as text, not DataURL
  });
};

export const parseMarkdownTable = (markdown: string): Array<{ source: string; sentence: string; translation: string; context: string }> => {
  const lines = markdown.trim().split('\n');
  const results = [];
  
  // Simple parser for standard markdown tables
  // Skips header and separator lines
  let headerFound = false;
  let separatorFound = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;

    const cells = trimmed.split('|').map(c => c.trim()).filter(c => c !== '');
    
    // Expecting 4 columns now: Source, Sentence, Translation, Context
    if (cells.length < 4) continue;

    if (!headerFound) {
      if (cells[0].toLowerCase().includes('source')) {
        headerFound = true;
      }
      continue;
    }

    if (!separatorFound) {
      if (cells[0].includes('---')) {
        separatorFound = true;
      }
      continue;
    }

    // Data row
    results.push({
      source: cells[0],
      sentence: cells[1],
      translation: cells[2],
      context: cells[3]
    });
  }

  return results;
};