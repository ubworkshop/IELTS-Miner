import React from 'react';
import { SavedVocabularyItem } from '../types';

interface StudyListProps {
  items: SavedVocabularyItem[];
  onRemove: (id: string) => void;
}

export const StudyList: React.FC<StudyListProps> = ({ items, onRemove }) => {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
           <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
           </svg>
        </div>
        <h3 className="text-xl font-medium text-slate-800">Your study list is empty</h3>
        <p className="text-sm mt-2 max-w-sm text-center text-slate-400">Save interesting vocabulary and example sentences from your search results to review them here later.</p>
      </div>
    );
  }

  // Sort items by date added (newest first)
  const sortedItems = [...items].sort((a, b) => b.dateAdded - a.dateAdded);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
       <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <h2 className="text-2xl font-bold text-slate-800 font-serif">My Vocabulary List</h2>
          <span className="text-sm font-medium bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full">
            {items.length} Saved Items
          </span>
       </div>
       
       <div className="grid gap-6">
         {sortedItems.map(item => (
           <div key={item.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-6 relative group hover:shadow-md transition-shadow">
             <div className="flex-1 space-y-3">
               <div className="flex items-center gap-2 text-xs text-slate-500 uppercase tracking-wider font-semibold">
                 <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600">Added {new Date(item.dateAdded).toLocaleDateString()}</span>
                 <span className="text-slate-300">•</span>
                 <span>📄 {item.source}</span>
               </div>
               
               <p 
                  className="font-serif text-lg text-slate-900 leading-relaxed"
                  dangerouslySetInnerHTML={{ 
                    __html: item.sentence
                      .replace(/\*\*(.*?)\*\*/g, '<span class="bg-yellow-100 text-yellow-800 font-bold px-1 rounded mx-0.5">$1</span>') 
                  }} 
                />
               
               <div className="grid md:grid-cols-2 gap-4 pt-3">
                 <div className="text-sm text-slate-600 border-l-4 border-indigo-200 pl-3 italic py-1 bg-indigo-50/30 rounded-r">
                   {item.translation}
                 </div>
                 <div className="text-sm text-slate-600">
                   <span className="font-semibold text-slate-700 block mb-1 text-xs uppercase tracking-wide">Context</span>
                   {item.context}
                 </div>
               </div>
             </div>
             
             <div className="flex md:flex-col justify-end md:justify-start gap-2 border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-6 md:w-16 shrink-0">
                <button 
                  onClick={() => onRemove(item.id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center w-full"
                  title="Remove from study list"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
             </div>
           </div>
         ))}
       </div>
    </div>
  );
};