
export interface Task {
  id: string;
  text: string;
  completed: boolean;
  dueDate?: string;
}

export interface CalendarEvent {
  title: string;
  time: string;
  description?: string;
}

export interface NoteEntry {
  id: string;
  timestamp: number;
  originalTranscript: string;
  structuredNote: string;
  expandedIdeas: string;
  tasks: Task[];
  calendarEvents: CalendarEvent[];
  isExpanding: boolean;
}

export interface UserProfile {
  name: string;
  communicationStyle: string;
  professionalContext: string;
}

export interface VoiceState {
  isActive: boolean;
  isListening: boolean;
  isPaused: boolean;
  error: string | null;
}

export enum MessageType {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system'
}

export interface ChatMessage {
  type: MessageType;
  text: string;
  timestamp: number;
}
