/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_SPEECH_PROVIDER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
