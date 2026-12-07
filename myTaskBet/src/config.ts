/**
 * API base URL.
 *
 * Modes (switch manually for now):
 * - Local Wi‑Fi / LDPlayer reverse: http://127.0.0.1:8000 or http://192.168.1.12:8000
 * - Beget VPS battle test: http://YOUR_VPS_IP:8000
 */
const USE_REMOTE = false; // set true after Beget is up
const REMOTE_API = 'http://YOUR_VPS_IP:8000';
/** LDPlayer: use 127.0.0.1 + adb reverse. Physical Android Wi‑Fi: LAN IP e.g. 192.168.1.12 */
const LOCAL_API = 'http://127.0.0.1:8000';

export const API_ORIGIN = USE_REMOTE ? REMOTE_API : LOCAL_API;
export const API_BASE_URL = `${API_ORIGIN}/api`;
