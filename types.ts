
export type Theme = 'cyber' | 'midnight';

export type Language = {
  name: string;
  code: string;
  nativeName: string;
};

export interface ActionItem {
  id: string;
  description: string;
  assignee: string;
  deadline: string;
  source: string;
  status: 'Pending' | 'In-Progress' | 'Completed';
}

export interface DocFile {
  id: string;
  name: string;
  type: string;
  size: number;
  base64: string;
  category?: string;
  uploadDate: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  type?: 'text' | 'table' | 'comparison';
  language?: string;
}

export interface ChatSession {
  messages: Message[];
  isCitationMode: boolean;
}
