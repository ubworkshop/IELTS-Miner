import React, { useState, useRef, useEffect, useMemo } from 'react';
import { FileUploader } from './components/FileUploader';
import { ResultsTable } from './components/ResultsTable';
import { StudyList } from './components/StudyList';
import { UploadedFile, SearchResult, LoadingState, SavedVocabularyItem } from './types';
import { searchInDocuments } from './services/geminiService';
import { readTextFile } from './utils/fileHelpers';

const MAX_FILE_SIZE_MB = 2;
const MAX_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const LOCAL_STORAGE_KEY = 'ielts_miner_saved_items_v1';

const MODELS = [
  { id: 'gemini-3-pro-preview', name: 'Gemini 3.0 Pro', desc: 'Best for complex reasoning & nuance' },
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', desc: 'Faster responses, lighter tasks' },
];

const App: React.FC = () => {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [loadingState, setLoadingState] = useState<LoadingState>(LoadingState.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>(MODELS[0].id);
  const [savedItems, setSavedItems] = useState<SavedVocabularyItem[]>([]);
  const [viewMode, setViewMode] = useState<'search' | 'study'>('search');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved items from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        setSavedItems(JSON.parse(stored));
      }
    } catch (err) {
      console.error("Failed to load saved items", err);
    }
  }, []);

  // Save to localStorage whenever savedItems changes
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(savedItems));
  }, [savedItems]);

  const handleFilesAdded = (newFiles: UploadedFile[]) => {
    setFiles(prev => [...prev, ...newFiles]);
    setError(null);
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleHiddenInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // Check if files exist
    if (!e.target.files || e.target.files.length === 0) return;
    if (loadingState === LoadingState.ANALYZING) return;
    
    const selectedFiles: File[] = Array.from(e.target.files);
    const validFiles: File[] = [];

    for (const file of selectedFiles) {
      const lowerName = file.name.toLowerCase();
      // Check MIME type OR file extension for robustness
      const isMd = lowerName.endsWith('.md') || lowerName.endsWith('.markdown');
      const isTxt = file.type === 'text/plain' || lowerName.endsWith('.txt');

      if (!isMd && !isTxt) {
        continue;
      }
      
      if (file.size > MAX_BYTES) {
        alert(`File "${file.name}" is too large (max ${MAX_FILE_SIZE_MB}MB). It will be skipped.`);
        continue;
      }
      validFiles.push(file);
    }
    
    if (validFiles.length === 0) {
      if (selectedFiles.length > 0) {
        alert("No valid Markdown or Text files selected.");
      }
      // Reset input even if no valid files, so change event fires next time
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    try {
      const processedFiles = await Promise.all(validFiles.map(readTextFile));
      handleFilesAdded(processedFiles);
    } catch (err) {
      console.error("Error processing files:", err);
      alert("Error processing files. Please try again.");
    }
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || files.length === 0) return;

    setLoadingState(LoadingState.ANALYZING);
    setError(null);
    setResults(null);
    setViewMode('search'); // Switch back to search view if searching

    try {
      const data = await searchInDocuments(files, query, selectedModel);
      setResults(data);
      setLoadingState(LoadingState.SUCCESS);
    } catch (err: any) {
      console.error(err);
      const errorMessage = err.message || "Unknown error occurred";
      if (errorMessage.includes("xhr error") || errorMessage.includes("500") || errorMessage.includes("413") || errorMessage.includes("Network Error")) {
        setError("Network Limit Reached: The total content is still too large for the browser to send. Try splitting your files into smaller chunks.");
      } else {
        setError(`Error: ${errorMessage}`);
      }
      setLoadingState(LoadingState.ERROR);
    }
  };

  const getSignature = (item: SearchResult) => `${item.sentence.trim()}|${item.source.trim()}`;

  const savedSignatures = useMemo(() => {
    return new Set(savedItems.map(getSignature));
  }, [savedItems]);

  const handleSaveItem = (item: SearchResult) => {
    const signature = getSignature(item);
    if (savedSignatures.has(signature)) return;

    const newItem: SavedVocabularyItem = {
      ...item,
      id: Math.random().toString(36).substring(7),
      dateAdded: Date.now()
    };
    setSavedItems(prev => [newItem, ...prev]);
  };

  const handleRemoveItem = (id: string) => {
    setSavedItems(prev => prev.filter(item => item.id !== id));
  };

  const isMarkdown = (filename: string) => {
      const lower = filename.toLowerCase();
      return lower.endsWith('.md') || lower.endsWith('.markdown');
  };

  return (
    <div className="flex h-screen w-full bg-slate-50">
      {/* LEFT Sidebar - File Management */}
      <aside className="w-72 bg-white border-r border-slate-200 flex flex-col z-10">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <span className="text-2xl">📚</span> IELTS Miner
          </h1>
          <p className="text-xs text-slate-500 mt-1">Context Vocabulary Tool</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Source Material</h2>
              {files.length > 0 && (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loadingState === LoadingState.ANALYZING}
                  className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors flex items-center gap-1 text-xs font-semibold"
                  title="Add more files"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add
                </button>
              )}
            </div>
            
            {files.length === 0 ? (
              <FileUploader onFilesAdded={handleFilesAdded} disabled={loadingState === LoadingState.ANALYZING} />
            ) : (
              <ul className="space-y-2 animate-in fade-in duration-300">
                {files.map(file => (
                  <li key={file.id} className="group flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-colors">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${isMarkdown(file.name) ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-600'}`}>
                        <span className="text-[9px] font-bold">{isMarkdown(file.name) ? 'MD' : 'TXT'}</span>
                      </div>
                      <div className="flex flex-col min-w-0">
                         <span className="text-xs text-slate-700 truncate font-medium">{file.name}</span>
                         <span className="text-[9px] text-slate-400">{(file.size / 1024).toFixed(1)} KB</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => removeFile(file.id)}
                      className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                      disabled={loadingState === LoadingState.ANALYZING}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              multiple
              accept=".md,.markdown,.txt"
              onChange={handleHiddenInputChange}
            />
          </section>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Search Header */}
        <header className="bg-white border-b border-slate-200 p-6 shadow-sm z-10 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="max-w-3xl w-full">
            <form onSubmit={handleSearch} className="relative flex items-center gap-4">
              <div className="relative flex-1 group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className={`w-5 h-5 ${loadingState === LoadingState.ANALYZING ? 'text-indigo-500 animate-pulse' : 'text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter a vocabulary word (e.g., 'vulnerable')..."
                  className="block w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                  disabled={loadingState === LoadingState.ANALYZING}
                />
              </div>
              <button
                type="submit"
                disabled={!query.trim() || files.length === 0 || loadingState === LoadingState.ANALYZING}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-xl shadow-sm transition-all flex items-center gap-2 whitespace-nowrap"
              >
                {loadingState === LoadingState.ANALYZING ? 'Analyzing...' : 'Search Context'}
              </button>
            </form>
          </div>
          
          <button 
            onClick={() => setViewMode(viewMode === 'search' ? 'study' : 'search')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all border ${
              viewMode === 'study'
                ? 'bg-amber-50 text-amber-700 border-amber-200' 
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            <svg className="w-5 h-5" fill={viewMode === 'study' ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            Study List
            {savedItems.length > 0 && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${viewMode === 'study' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                {savedItems.length}
              </span>
            )}
          </button>
        </header>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 scroll-smooth bg-slate-50/50">
          <div className="max-w-5xl mx-auto w-full">
            
            {/* View Switching Logic */}
            {viewMode === 'study' ? (
              <StudyList items={savedItems} onRemove={handleRemoveItem} />
            ) : (
              <>
                {loadingState === LoadingState.ANALYZING && (
                  <div className="flex flex-col items-center justify-center py-20 animate-in fade-in duration-700">
                    <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-6"></div>
                    <h3 className="text-lg font-semibold text-slate-800">Reading with {MODELS.find(m => m.id === selectedModel)?.name}...</h3>
                    <p className="text-slate-500 mt-2">Searching "{query}" across {files.length} document{files.length !== 1 ? 's' : ''}.</p>
                  </div>
                )}

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center text-red-700">
                    <p className="font-semibold mb-1">⚠️ Analysis Failed</p>
                    <p>{error}</p>
                  </div>
                )}

                {results && (
                  <div className="animate-in slide-in-from-bottom-4 duration-500">
                     <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-bold text-slate-800 font-serif">Search Results</h2>
                        <span className="text-sm font-medium bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full">
                          {results.length} Matches
                        </span>
                     </div>
                     <ResultsTable 
                        results={results} 
                        query={query} 
                        onSave={handleSaveItem}
                        savedSignatures={savedSignatures}
                      />
                  </div>
                )}
                
                {!results && !error && loadingState === LoadingState.IDLE && (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 mt-20">
                    <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                       <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                       </svg>
                    </div>
                    <p className="text-lg font-medium text-slate-500">Ready to mine vocabulary</p>
                    <p className="text-sm mt-2 max-w-md text-center">Upload Markdown files, select your model on the right, and start searching.</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* RIGHT Sidebar - Settings */}
      <aside className="w-72 bg-white border-l border-slate-200 flex flex-col z-10">
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Model Settings</h2>
        </div>
        
        <div className="p-6 space-y-6 flex-1 overflow-y-auto">
          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Model Selection</h3>
            <div className="space-y-3">
              {MODELS.map(model => (
                <button
                  key={model.id}
                  onClick={() => setSelectedModel(model.id)}
                  disabled={loadingState === LoadingState.ANALYZING}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    selectedModel === model.id 
                      ? 'border-indigo-500 bg-indigo-50 shadow-sm ring-1 ring-indigo-500/20' 
                      : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`font-semibold text-sm ${selectedModel === model.id ? 'text-indigo-700' : 'text-slate-700'}`}>
                      {model.name}
                    </span>
                    {selectedModel === model.id && (
                      <svg className="w-4 h-4 text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{model.desc}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Configuration</h3>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11.536 11 11 11.536m0 0L5.414 20.586a1 1 0 01-1.414-1.414l9.172-9.172m.828.828l.828.828" />
                </svg>
                <span className="text-xs font-semibold text-slate-700">API Key</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Your API key is securely pre-configured in the environment.
              </p>
              <div className="mt-2 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                <span className="text-[10px] font-mono text-slate-400">....................</span>
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};

export default App;