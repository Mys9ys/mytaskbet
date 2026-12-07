import api, {TOKEN_KEY, USER_KEY} from './api';

export type User = {
  id: number;
  username: string;
  email: string;
  points: number;
  negative_points: number;
  total_earned_points: number;
  streak_count: number;
  max_streak: number;
  task_slots: number;
  achievement_points: number;
  created_at: string;
};

export async function register(data: {
  username: string;
  email: string;
  password: string;
}): Promise<User> {
  const {data: user} = await api.post<User>('/auth/register', data);
  return user;
}

export async function login(loginId: string, password: string): Promise<User> {
  const {data} = await api.post<{access_token: string}>('/auth/login', {
    login: loginId,
    password,
  });
  return loginWithToken(data.access_token);
}

/** After OAuth redirect (`?token=`). */
export async function loginWithToken(token: string): Promise<User> {
  localStorage.setItem(TOKEN_KEY, token);
  const me = await fetchMe();
  localStorage.setItem(USER_KEY, JSON.stringify(me));
  return me;
}

export async function fetchMe(): Promise<User> {
  const {data} = await api.get<User>('/auth/me');
  return data;
}

export async function refreshMe(): Promise<User> {
  const me = await fetchMe();
  localStorage.setItem(USER_KEY, JSON.stringify(me));
  return me;
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function hasToken(): boolean {
  return Boolean(localStorage.getItem(TOKEN_KEY));
}

export async function getDailySlotOffer() {
  const {data} = await api.get<{
    current_slots: number;
    next_slots: number;
    cost_achievement_points: number;
    have_achievement_points: number;
    can_afford: boolean;
  }>('/auth/shop/daily-slot');
  return data;
}

export async function buyDailySlot(): Promise<User> {
  const {data} = await api.post<User>('/auth/shop/daily-slot');
  localStorage.setItem(USER_KEY, JSON.stringify(data));
  return data;
}
