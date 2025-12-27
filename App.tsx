
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import VoiceVisualizer from './components/VoiceVisualizer';
import { NoteEntry, VoiceState, UserProfile, Task } from './types';
import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type } from '@google/genai';
import { createBlob, decode, decodeAudioData } from './utils/audio-utils';
import { expandIdea, processNoteIntelligence } from './services/geminiService';

const STORAGE_KEY = 'fojnotes_saved_sessions_v1';
const PROFILE_KEY = 'fojnotes_user_profile';

const THINKING_MESSAGES = [
  "Mapping semantic clusters...",
  "Distilling verbal entropy...",
  "Extracting latent intentions...",
  "Synthesizing cognitive bridges...",
  "Extrapolating value vectors...",
  "Optimizing for retention...",
  "Aligning with neural profile..."
];

const createReminderDeclaration: FunctionDeclaration = {
  name: 'create_calendar_reminder',
  parameters: {
    type: Type.OBJECT,
    description: 'Creates a reminder or calendar event based on user speech.',
    properties: {
      title: { type: Type.STRING, description: 'The title of the reminder.' },
      time: { type: Type.STRING, description: 'The time/date for the reminder.' },
      details: { type: Type.STRING, description: 'Extra details or context.' }
    },
    required: ['title', 'time']
  }
};

const App: React.FC = () => {
  const [notes, setNotes] = useState<NoteEntry[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    communicationStyle: 'Brief, technical, and data-driven. Use bullet points.',
    professionalContext: 'Software Engineering & AI Architecture'
  });
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>({
    isActive: false,
    isListening: false,
    isPaused: false,
    error: null
  });
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [streamingTranscript, setStreamingTranscript] = useState('');
  const [modelResponse, setModelResponse] = useState('');
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [thinkingIndex, setThinkingIndex] = useState(0);
  const [neuralFlux, setNeuralFlux] = useState('14.0MS');
  
  const isPausedRef = useRef(false);
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [editBuffer, setEditBuffer] = useState('');

  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  
  const accumulatedTranscriptRef = useRef<string>('');
  const lastChunkRef = useRef<string>('');

  useEffect(() => {
    const savedNotes = localStorage.getItem(STORAGE_KEY);
    const savedProfile = localStorage.getItem(PROFILE_KEY);
    if (savedNotes) {
      try { setNotes(JSON.parse(savedNotes)); } catch (e) { console.error(e); }
    }
    if (savedProfile) {
      try { setProfile(JSON.parse(savedProfile)); } catch (e) { console.error(e); }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    isPausedRef.current = voiceState.isPaused;
  }, [voiceState.isPaused]);

  useEffect(() => {
    if (isFinalizing || (activeNoteId && notes.find(n => n.id === activeNoteId)?.isExpanding)) {
      const interval = setInterval(() => {
        setThinkingIndex(prev => (prev + 1) % THINKING_MESSAGES.length);
      }, 2000);
      return () => clearInterval(interval);
    }
    if (voiceState.isActive && !voiceState.isPaused) {
        const fluxInterval = setInterval(() => {
            setNeuralFlux(`${(10 + Math.random() * 5).toFixed(1)}MS`);
        }, 3000);
        return () => clearInterval(fluxInterval);
    }
  }, [isFinalizing, activeNoteId, notes, voiceState.isActive, voiceState.isPaused]);

  const activeNote = notes.find(n => n.id === activeNoteId);

  const toggleTask = (noteId: string, taskId: string) => {
    setNotes(prev => prev.map(n => n.id === noteId ? {
      ...n,
      tasks: n.tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t)
    } : n));
  };

  const reprocessNote = async (id: string, transcript: string) => {
    setNotes(prev => prev.map(n => n.id === id ? { 
      ...n, 
      originalTranscript: transcript,
      isExpanding: true,
      structuredNote: 'Updating analysis...',
      expandedIdeas: 'Re-evaluating concepts...'
    } : n));

    try {
      const intelligence = await processNoteIntelligence(transcript, profile);
      const expanded = await expandIdea(transcript, profile);
      
      setNotes(prev => prev.map(n => n.id === id ? {
        ...n,
        structuredNote: intelligence.structuredNote,
        tasks: intelligence.tasks,
        calendarEvents: intelligence.calendarEvents,
        expandedIdeas: expanded,
        isExpanding: false
      } : n));
    } catch (err) {
      console.error("Processing failed", err);
      setNotes(prev => prev.map(n => n.id === id ? { ...n, isExpanding: false } : n));
    }
  };

  const startEditing = () => {
    if (activeNote) {
      setEditBuffer(activeNote.originalTranscript);
      setIsEditingTranscript(true);
    }
  };

  const cancelEditing = () => {
    setIsEditingTranscript(false);
  };

  const saveAndReprocess = async () => {
    if (activeNote && editBuffer.trim() !== activeNote.originalTranscript) {
      setIsEditingTranscript(false);
      await reprocessNote(activeNote.id, editBuffer.trim());
    } else {
      setIsEditingTranscript(false);
    }
  };

  const handleFinalizeNote = async (transcript: string) => {
    if (!transcript.trim()) {
      setIsFinalizing(false);
      return;
    }

    const id = Math.random().toString(36).substr(2, 9);
    const newNote: NoteEntry = {
      id,
      timestamp: Date.now(),
      originalTranscript: transcript,
      structuredNote: 'Intelligent synthesis in progress...',
      expandedIdeas: 'Mining concepts...',
      tasks: [],
      calendarEvents: [],
      isExpanding: true
    };

    setNotes(prev => [newNote, ...prev]);
    setActiveNoteId(id);
    setIsFinalizing(false);

    try {
      const intelligence = await processNoteIntelligence(transcript, profile);
      const expanded = await expandIdea(transcript, profile);
      
      setNotes(prev => prev.map(n => n.id === id ? {
        ...n,
        structuredNote: intelligence.structuredNote,
        tasks: intelligence.tasks,
        calendarEvents: intelligence.calendarEvents,
        expandedIdeas: expanded,
        isExpanding: false
      } : n));
    } catch (err) {
      console.error("Processing failed", err);
      setNotes(prev => prev.map(n => n.id === id ? { ...n, isExpanding: false } : n));
    }
  };

  const stopSession = useCallback(async () => {
    setIsFinalizing(true);
    await new Promise(r => setTimeout(r, 1200));

    const finalTranscript = (accumulatedTranscriptRef.current + ' ' + streamingTranscript).trim();
    
    if (sessionRef.current) {
      try { await sessionRef.current.close(); } catch (e) {}
      sessionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    setVoiceState(prev => ({ ...prev, isActive: false, isListening: false, isPaused: false }));
    setCurrentTranscript('');
    setStreamingTranscript('');
    setModelResponse('');
    accumulatedTranscriptRef.current = '';
    lastChunkRef.current = '';

    handleFinalizeNote(finalTranscript);
  }, [streamingTranscript]);

  const togglePause = () => {
    setVoiceState(prev => ({ ...prev, isPaused: !prev.isPaused }));
  };

  const startSession = async () => {
    try {
      accumulatedTranscriptRef.current = '';
      lastChunkRef.current = '';
      setCurrentTranscript('');
      setStreamingTranscript('');
      setModelResponse('');

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = inputCtx;
      
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      outputAudioContextRef.current = outputCtx;

      setVoiceState({ isActive: true, isListening: true, isPaused: false, error: null });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              if (!isPausedRef.current) {
                const inputData = e.inputBuffer.getChannelData(0);
                const pcmBlob = createBlob(inputData);
                sessionPromise.then(session => {
                  session.sendRealtimeInput({ media: pcmBlob });
                });
              }
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'create_calendar_reminder') {
                  sessionPromise.then(session => {
                    session.sendToolResponse({
                      functionResponses: { id: fc.id, name: fc.name, response: { result: "Scheduled reminder: " + fc.args.title } }
                    });
                  });
                }
              }
            }

            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              if (text !== lastChunkRef.current) {
                setStreamingTranscript(text);
                lastChunkRef.current = text;
              }
            }

            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              setModelResponse(prev => prev + text);
            }
            
            if (message.serverContent?.turnComplete) {
              setStreamingTranscript(prev => {
                const completed = prev.trim();
                if (completed) {
                  accumulatedTranscriptRef.current += ' ' + completed;
                  setCurrentTranscript(accumulatedTranscriptRef.current.trim());
                }
                lastChunkRef.current = '';
                return '';
              });
              setTimeout(() => setModelResponse(''), 5000);
            }

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
              const ctx = outputAudioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const buffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }
          },
          onerror: (e) => setVoiceState(prev => ({ ...prev, error: 'Neural connection dropped.' })),
          onclose: () => setVoiceState(prev => ({ ...prev, isActive: false }))
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{ functionDeclarations: [createReminderDeclaration] }],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          },
          systemInstruction: `You are FOJNotes Neural Engine. Verbatim transcription is first priority.`
        }
      });

      sessionRef.current = await sessionPromise;

    } catch (err) {
      console.error(err);
      setVoiceState({ isActive: false, isListening: false, isPaused: false, error: 'Microphone access required.' });
    }
  };

  // Helper to process markdown-like strings into formatted React elements
  const renderLine = (line: string, key: number) => {
    // Clean literal '\n' string tokens if they exist due to double-encoding
    const cleanLine = line.replace(/\\n/g, '\n').trim();
    if (!cleanLine) return <br key={key} />;

    // Headings
    if (cleanLine.startsWith('# ')) {
      return <h1 key={key} className="text-[120px] font-black tracking-tighter leading-[0.85] text-white mb-24">{cleanLine.replace('# ', '')}</h1>;
    }
    if (cleanLine.startsWith('## ')) {
      return <h2 key={key} className="text-7xl font-black tracking-tighter leading-[0.9] text-white mt-40 mb-14">{cleanLine.replace('## ', '')}</h2>;
    }
    if (cleanLine.startsWith('### ')) {
      return <h3 key={key} className="text-5xl font-black tracking-tighter text-indigo-500 mt-24 mb-10">{cleanLine.replace('### ', '')}</h3>;
    }

    // List Items (Bullet or Asterisk)
    if (cleanLine.startsWith('* ') || cleanLine.startsWith('- ')) {
      const content = cleanLine.substring(2);
      // Handle bold sub-parts like **Item Title:**
      const boldMatch = content.match(/^\*\*(.*?)\*\*(.*)/);
      if (boldMatch) {
        return (
          <div key={key} className="text-4xl font-bold text-slate-300 mb-6 flex gap-4 tracking-tight leading-snug">
            <span className="text-indigo-500">•</span>
            <span>
              <strong className="text-white font-black">{boldMatch[1]}</strong>
              {boldMatch[2]}
            </span>
          </div>
        );
      }
      return (
        <div key={key} className="text-3xl font-bold text-slate-400 mb-5 flex gap-4 ml-6 tracking-tight leading-relaxed">
          <span className="text-indigo-500/50">•</span>
          {content}
        </div>
      );
    }

    // Bold sections A. B. C.
    if (cleanLine.startsWith('**')) {
      return <p key={key} className="text-4xl font-black tracking-tight text-white mb-8 mt-12 leading-tight uppercase">{cleanLine.replace(/\*\*/g, '')}</p>;
    }

    // Normal paragraph
    return <p key={key} className="text-3xl font-medium text-slate-400 mb-10 leading-relaxed tracking-tight">{cleanLine}</p>;
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0a0d14] text-slate-100">
      <Sidebar 
        notes={notes} 
        activeNoteId={activeNoteId} 
        onNoteSelect={(id) => { setActiveNoteId(id); setIsEditingTranscript(false); }} 
        onNewNote={() => { setActiveNoteId(null); if (!voiceState.isActive) startSession(); }}
        onOpenProfile={() => setIsProfileOpen(true)}
      />

      <main className="flex-1 flex flex-col relative">
        <header className="h-24 bg-[#0a0d14] border-b border-slate-800/40 flex items-center justify-between px-10 z-10">
          <div className="flex items-center gap-6">
            <div className={`w-3.5 h-3.5 rounded-full transition-all duration-500 ${voiceState.isActive ? (voiceState.isPaused ? 'bg-amber-500' : 'bg-red-500') : 'bg-slate-700'}`}></div>
            <div>
              <h2 className="text-[17px] font-black tracking-tight text-white leading-tight">FOJNotes Core</h2>
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Profile: {profile.name || 'GUEST'}</span>
                <span className="w-1 h-1 rounded-full bg-slate-800"></span>
                <span className="text-[9px] text-indigo-400 font-black uppercase tracking-widest animate-pulse">Neural Flux: {neuralFlux}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {voiceState.isActive ? (
              <>
                <button onClick={togglePause} className={`p-3 rounded-2xl transition-all border ${voiceState.isPaused ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' : 'bg-[#1e2532] border-slate-800 text-slate-400'}`}>
                  {voiceState.isPaused ? <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg> : <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>}
                </button>
                <button onClick={stopSession} className="px-8 py-3 rounded-full font-black bg-white text-black hover:bg-slate-200 text-sm uppercase tracking-widest">Stop Distill</button>
              </>
            ) : (
              <button onClick={startSession} className="px-10 py-3.5 rounded-full font-black bg-white text-black hover:bg-slate-200 text-sm uppercase tracking-widest">Initiate Session</button>
            )}
          </div>
        </header>

        <div className="flex-1 p-16 overflow-y-auto custom-scrollbar">
          {!activeNote && !voiceState.isActive ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-4xl mx-auto space-y-10">
               <h3 className="text-8xl font-black tracking-tighter leading-[0.85] text-white">Capture <br/><span className="text-slate-700">Everything.</span></h3>
               <p className="text-slate-500 text-xl font-bold uppercase tracking-widest">Strategic Intel Architecture</p>
            </div>
          ) : (
            <div className="max-w-full mx-auto pb-48">
              {voiceState.isActive && (
                <div className="mb-24">
                  <p className="text-9xl font-black text-white leading-[0.85] tracking-tighter">
                    {currentTranscript}
                    <span className="text-indigo-500">
                      {voiceState.isPaused ? <span className="text-amber-500/40 italic"> (Paused) </span> : streamingTranscript || <span className="text-slate-800/30"> ... </span>}
                    </span>
                  </p>
                </div>
              )}

              {activeNote && (
                <div className="animate-in fade-in duration-1000">
                  <div className="selection:bg-indigo-500/30">
                    {activeNote.structuredNote.split('\n').map((line, i) => renderLine(line, i))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mt-60">
                    <div className="p-16 rounded-[4rem] bg-[#1e2532] border border-slate-800">
                       <h3 className="text-[10px] font-black uppercase tracking-[0.5em] mb-12 text-indigo-400">Tactical Inventory</h3>
                       <div className="space-y-10">
                        {activeNote.tasks.map(task => (
                          <div key={task.id} className="flex items-center gap-6 group">
                            <div className="w-12 h-12 rounded-full border-[6px] border-slate-800 flex-shrink-0 group-hover:border-indigo-500 transition-colors"></div>
                            <span className="text-4xl font-black text-white tracking-tighter">{task.text}</span>
                          </div>
                        ))}
                       </div>
                    </div>

                    <div className="p-16 rounded-[4rem] bg-[#0a0d14] border border-slate-800/40">
                       <h3 className="text-[10px] font-black uppercase tracking-[0.5em] mb-12 text-purple-400">Neural Matrix</h3>
                       <div className="text-2xl font-bold text-slate-500 leading-relaxed tracking-tight">
                          {activeNote.expandedIdeas.split('\n').map((l, i) => <p key={i} className="mb-6">{l}</p>)}
                       </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {voiceState.isActive && (
           <div className="absolute bottom-16 left-1/2 -translate-x-1/2 glass px-14 py-8 rounded-[4rem] border-indigo-500/60 shadow-2xl flex flex-col items-center gap-6 z-50 min-w-[600px] max-w-4xl">
             <div className="flex items-center gap-12 w-full">
                <div className="flex items-center gap-6">
                    <div className="flex gap-2.5 h-8 items-end">
                    {[1,2,3,4].map(i => <div key={i} className={`w-2.5 rounded-full ${voiceState.isPaused ? 'bg-amber-500 h-2' : 'bg-red-500 animate-bounce'}`} style={{height: voiceState.isPaused ? '8px' : '100%', animationDelay: `${i * 0.1}s` }}></div>)}
                    </div>
                    <div className="flex flex-col">
                    <span className="text-[10px] font-black text-white uppercase tracking-[0.3em]">Synapse Sync</span>
                    <span className={`text-[10px] font-black uppercase tracking-widest ${voiceState.isPaused ? 'text-amber-500' : 'text-red-500'}`}>{voiceState.isPaused ? 'Paused' : 'Recording'}</span>
                    </div>
                </div>
                <p className="text-2xl text-indigo-100 flex-1 truncate font-semibold italic tracking-tight">
                  {voiceState.isPaused ? "Capture suspended..." : streamingTranscript || "Capturing neural flux..."}
                </p>
                <div className="flex items-center gap-3">
                   <button onClick={togglePause} className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center">{voiceState.isPaused ? <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg> : <svg className="w-5 h-5 text-slate-300" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>}</button>
                   <button onClick={stopSession} className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center"><svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24"><path d="M6 6h12v12H6z"/></svg></button>
                </div>
             </div>
             {modelResponse && !voiceState.isPaused && <p className="text-lg font-bold text-white leading-relaxed p-6 bg-indigo-500/10 rounded-3xl border border-indigo-500/20 w-full">{modelResponse}</p>}
           </div>
        )}
      </main>
    </div>
  );
};

export default App;
