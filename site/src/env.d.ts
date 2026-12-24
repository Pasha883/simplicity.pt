declare namespace App {
  interface Locals {
    isAdmin: boolean;
    user: import('./lib/user-auth').UserSessionSummary | null;
    site: import('./lib/site').SiteId;
    origins: Record<import('./lib/site').SiteId, string>;
  }
}
