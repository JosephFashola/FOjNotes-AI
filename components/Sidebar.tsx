
import React from 'react';
import { NoteEntry } from '../types';

interface SidebarProps {
  notes: NoteEntry[];
  activeNoteId: string | null;
  onNoteSelect: (id: string) => void;
  onNewNote: () => void;
  onOpenProfile: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ notes, activeNoteId, onNoteSelect, onNewNote, onOpenProfile }) => {
  return (
    <div className="w-80 h-full flex flex-col bg-[#0f141e] border-r border-slate-800/50">
      <div className="p-6">
        <div className="h-10 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-sm mb-2 flex items-center px-4">
           <span className="font-black text-white tracking-tighter text-lg opacity-0">FOJNotes AI</span>
        </div>
        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Workspace</p>
      </div>

      <div className="px-4 space-y-3 mb-8">
        <button 
          onClick={onNewNote}
          className="w-full py-3.5 px-4 bg-[#4f46e5] hover:bg-[#4338ca] text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/40"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          New Session
        </button>
        
        <button 
          onClick={onOpenProfile}
          className="w-full py-3 px-4 bg-[#1e2532] border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Train AI Style
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 space-y-2">
        {notes.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs italic opacity-40">
            No active synapse captures.
          </div>
        ) : (
          notes.map((note) => (
            <button
              key={note.id}
              onClick={() => onNoteSelect(note.id)}
              className={`w-full text-left p-4 rounded-xl transition-all border ${
                activeNoteId === note.id 
                  ? 'bg-[#1e2532] border-[#4f46e5]/50 text-white shadow-xl' 
                  : 'bg-transparent border-transparent text-slate-400 hover:bg-[#1e2532]/40 hover:text-slate-200'
              }`}
            >
              <div className="font-black truncate text-sm mb-1.5 leading-tight">
                {note.originalTranscript.substring(0, 50) || 'Untitled Capture'}
              </div>
              <div className="text-[10px] font-bold opacity-60 flex items-center gap-2 uppercase tracking-tighter">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth={2.5}/></svg>
                {new Date(note.timestamp).toLocaleDateString()} at {new Date(note.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </button>
          ))
        )}
      </div>

      <div className="p-4 border-t border-slate-800/50 text-[10px] text-slate-600 flex justify-between font-bold uppercase tracking-widest">
        <span>PRO-SYNC v1.2</span>
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#4f46e5]"></span>
          Neural Engine Active
        </span>
      </div>
    </div>
  );
};

export default Sidebar;
