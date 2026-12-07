/** Prefer relative `/api` so Vite proxy hits :8000 in dev. Override with VITE_API_BASE. */
export const API_BASE_URL = import.meta.env.VITE_API_BASE ?? '/api';
