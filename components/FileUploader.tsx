import React, { useCallback } from 'react';
import { UploadedFile } from '../types';
import { readTextFile } from '../utils/fileHelpers';

interface FileUploaderProps {
  onFilesAdded: (files: UploadedFile[]) => void;
  disabled: boolean;
}

const MAX_FILE_SIZE_MB = 2; // Reduced to 2MB to prevent XHR errors with large payloads
const MAX_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const FileUploader: React.FC<FileUploaderProps> = ({ onFilesAdded, disabled }) => {
  
  const validateAndProcessFiles = useCallback(async (fileList: FileList | File[]) => {
    // Handle both FileList (from input/drop) and array of Files
    const filesArray: File[] = Array.isArray(fileList) ? fileList : Array.from(fileList);
    const validFiles: File[] = [];
    let hasError = false;

    for (const file of filesArray) {
      const lowerName = file.name.toLowerCase();
      // Check for Markdown or Text extensions
      const isMd = lowerName.endsWith('.md') || lowerName.endsWith('.markdown');
      const isTxt = file.type === 'text/plain' || lowerName.endsWith('.txt');

      if (!isMd && !isTxt) {
        continue;
      }
      
      if (file.size > MAX_BYTES) {
        alert(`File "${file.name}" exceeds the ${MAX_FILE_SIZE_MB}MB limit. Please split it into smaller files.`);
        hasError = true;
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      // Only alert if we actually processed some files but none were valid
      if (filesArray.length > 0 && !hasError) {
         alert("Please upload Markdown (.md) or Text (.txt) files.");
      }
      return;
    }

    const processedFiles = await Promise.all(validFiles.map(readTextFile));
    onFilesAdded(processedFiles);
  }, [onFilesAdded]);

  const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (disabled) return;
    await validateAndProcessFiles(e.dataTransfer.files);
  }, [disabled, validateAndProcessFiles]);

  const handleInputChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || !e.target.files) return;
    await validateAndProcessFiles(e.target.files);
    // Reset input value to allow selecting the same file again if needed
    e.target.value = '';
  }, [disabled, validateAndProcessFiles]);

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors duration-200 
        ${disabled ? 'opacity-50 cursor-not-allowed border-slate-300 bg-slate-50' : 'border-indigo-300 bg-indigo-50/50 hover:bg-indigo-50 hover:border-indigo-400 cursor-pointer'}
      `}
    >
      <input
        type="file"
        multiple
        accept=".md,.markdown,.txt"
        onChange={handleInputChange}
        className="hidden"
        id="file-upload"
        disabled={disabled}
      />
      <label htmlFor="file-upload" className="cursor-pointer block h-full">
        <div className="flex flex-col items-center gap-3">
          <svg className="w-10 h-10 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <div>
            <span className="font-semibold text-indigo-600">Click to upload</span>
            <span className="text-slate-500"> or drag and drop</span>
          </div>
          <p className="text-xs text-slate-400">Markdown or Text files (max {MAX_FILE_SIZE_MB}MB)</p>
        </div>
      </label>
    </div>
  );
};