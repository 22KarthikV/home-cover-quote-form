/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the API is, without a slash at the end. */
  readonly VITE_API_URL: string;
  /** The brand to use when the page address has no `?brand=`. */
  readonly VITE_DEFAULT_BRAND?: string;
}
