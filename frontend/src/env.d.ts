/// <reference path="../.astro/types.d.ts" />

interface ImportMetaEnv {
  readonly PUBLIC_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare namespace App {
  interface Locals {
    authStatus: import('./lib/authHint').AuthStatus;
    authUser: import('./lib/authHint').AuthDisplayUser | null;
  }
}
