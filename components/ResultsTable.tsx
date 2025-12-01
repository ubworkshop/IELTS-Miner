import React from 'react';
import { SearchResult } from '../types';

interface ResultsTableProps {
  results: SearchResult[];
  query: string;
  onSave: (item: SearchResult) => void;
  savedSignatures: Set<string>;
}

export const ResultsTable: React.FC<ResultsTableProps> = ({ results, query, onSave, savedSignatures }) => {
  if (results.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500 bg-white rounded-lg border border-slate-200">
        <p className="text-lg">No examples found for <span className="font-bold">"{query}"</span> in the uploaded documents.</p>
        <p className="text-sm mt-2">Try uploading more magazines or searching for a more common academic word.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-slate-700 font-semibold uppercase tracking-wider text-xs border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 w-1/6">Source</th>
              <th className="px-6 py-4 w-2/5">Target Sentence & Translation</th>
              <th className="px-6 py-4 w-1/3">Context (Meaning)</th>
              <th className="px-6 py-4 w-16 text-center">Save</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {results.map((row, index) => {
              // Create a signature to check if saved. Assuming sentence + source is unique enough.
              const signature = `${row.sentence.trim()}|${row.source.trim()}`;
              const isSaved = savedSignatures.has(signature);

              return (
                <tr key={index} className="hover:bg-indigo-50/30 transition-colors group">
                  <td className="px-6 py-4 font-medium text-slate-900 align-top">
                    <div className="line-clamp-2" title={row.source}>
                     📄 {row.source}
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <div className="flex flex-col gap-2">
                      <p 
                        className="font-serif text-slate-800 text-base leading-relaxed"
                        dangerouslySetInnerHTML={{ 
                          __html: row.sentence
                            .replace(/\*\*(.*?)\*\*/g, '<span class="bg-yellow-100 text-yellow-800 font-bold px-1 rounded mx-0.5">$1</span>') 
                        }} 
                      />
                      <p className="text-slate-500 text-sm italic border-l-2 border-indigo-200 pl-3">
                        {row.translation}
                      </p>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top text-slate-600">
                    <div className="flex items-start gap-2">
                      <span className="mt-1.5 block w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0"></span>
                      <span>{row.context}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top text-center">
                    <button
                      onClick={() => onSave(row)}
                      disabled={isSaved}
                      className={`p-2 rounded-full transition-all duration-200 ${
                        isSaved 
                          ? 'bg-indigo-100 text-indigo-600 cursor-default' 
                          : 'text-slate-300 hover:bg-indigo-50 hover:text-indigo-500 hover:scale-110'
                      }`}
                      title={isSaved ? 'Saved to list' : 'Save to study list'}
                    >
                      <svg className="w-5 h-5" fill={isSaved ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};