import api from './api';

export type LeaderboardEntry = {
  user_id: number;
  username: string;
  value: number;
  rank_position: number;
};

export async function leaderboard(limit = 20) {
  const {data} = await api.get<{entries: LeaderboardEntry[]}>(
    '/rankings/leaderboard/points',
    {params: {limit}},
  );
  return data.entries ?? [];
}
