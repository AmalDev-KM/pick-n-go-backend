interface ImportMetaEnv {
  /** Base URL of the Pick N Go backend, e.g. http://localhost:3000 (no trailing slash). */
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
