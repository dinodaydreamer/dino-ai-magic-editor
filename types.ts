import React from 'react';

export interface UploadedImage {
  file: File;
  previewUrl: string;
  base64: string; // Pure base64 without data prefix
  mimeType: string;
}

export enum EditorMode {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface PresetField {
  key: string;
  label: string;
  placeholder?: string;
}

export interface PresetPrompt {
  id: string;
  label: string;
  icon: React.ReactNode;
  template: string; // Replaces static prompt with a template string
  description: string;
  category: string; // 'style' | 'concept' | 'portrait' | 'env' | 'creative' | 'tool'
  fields?: PresetField[]; // Optional fields for user input
}

export interface OutputSettings {
  model: 'flash' | 'pro'; // flash = gemini-2.5, pro = gemini-3-pro
  ratio: 'original' | '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
  resolution?: '1K' | '2K' | '4K'; // Only for PRO model
}