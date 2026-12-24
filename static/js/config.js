/* ============================================================
   ECONQUEST v5 — Runtime configuration
   backend: 'auto'    – zkusí /api, když neodpoví, hraje se offline
            'server'  – vždy používá /api
            'offline' – bez serveru (GitHub Pages, USB, školní PC)
   Nastavení: window.ECONQUEST_CONFIG v static/js/config.local.js
   nebo parametr v URL ?offline=1
   ============================================================ */

const params = new URLSearchParams(location.search);
const user = (typeof window !== 'undefined' && window.ECONQUEST_CONFIG) || {};

export const CONFIG = {
  backend: params.has('offline') ? 'offline' : (user.backend || 'auto'),
  apiBase: user.apiBase || './api',
  dataVersion: '5.0.0'
};
