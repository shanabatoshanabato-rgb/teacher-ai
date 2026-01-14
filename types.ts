export type Language = 'en' | 'ar';
export type ViewMode = 'home' | 'chat' | 'encyclopedia' | 'homework' | 'writer' | 'voice' | 'web-builder' | 'image-gen';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  image?: string; // Base64 string for image attachment
  timestamp: number;
  type?: 'text' | 'image' | 'code' | 'doc-preview' | 'web-result';
  metadata?: any;
}

export interface AppSettings {
  language: Language;
  theme: 'dark' | 'light';
  voiceEnabled: boolean;
  voiceProfile: 'adam' | 'sarah';
  apiKeys: {
    serpApi: string;
    elevenLabs: string;
    nanoBanana: string;
    groq: string;
  };
}

export interface PuterResponse {
  text: string;
  success: boolean;
}

export interface DocGenOptions {
  count: number; // Word count for DOCX, Slide count for PPTX
  includeWebData: boolean;
  webImages?: string[];
  webLinks?: string[];
}

export interface GeneratedWebsite {
  html: string;
  css: string;
  js: string;
}