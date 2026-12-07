import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import SoftHeader from '../components/SoftHeader';
import {SoftBarChart} from '../components/SoftBars';
import RankingsApi, {LeaderboardEntry} from '../services/RankingsApi';
import {useAuth} from '../context/AuthContext';
import {Icons} from '../assets/icons';

type Scope = 'week' | 'month' | 'all';

function RankingsScreen({navigation}: any) {
  const {user} = useAuth();
  const [scope, setScope] = React.useState<Scope>('week');
  const [rows, setRows] = React.useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await RankingsApi.leaderboard('points', {limit: 20});
      setRows(data.entries ?? []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load, scope]);

  const chartCats = rows.slice(0, 5).map(r => r.username);
  const chartData = rows.slice(0, 5).map(r => r.value);

  return (
    <View style={styles.root}>
      <SoftHeader title="Рейтинг" onProfilePress={() => navigation.navigate('Profile')} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.pad}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
        <View style={styles.seg}>
          {(
            [
              ['week', 'Неделя'],
              ['month', 'Месяц'],
              ['all', 'Всё время'],
            ] as const
          ).map(([id, lab]) => {
            const on = scope === id;
            return (
              <TouchableOpacity
                key={id}
                style={[styles.segBtn, on && styles.segOn]}
                onPress={() => setScope(id)}>
                <Text style={[styles.segText, on && styles.segTextOn]}>{lab}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {loading && rows.length === 0 ? (
          <ActivityIndicator style={{marginTop: 32}} />
        ) : rows.length === 0 ? (
          <Text style={styles.empty}>Пока нет данных рейтинга</Text>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.blockTitle}>Топ по очкам</Text>
              <SoftBarChart
                categories={chartCats}
                series={[{name: 'Очки', data: chartData, color: '#0ea5e9'}]}
                horizontal
              />
            </View>

            <View style={styles.table}>
              {rows.map((r, i) => {
                const me = user && r.username === user.username;
                return (
                  <View key={`${r.user_id}-${r.rank_position}`} style={[styles.row, me && styles.rowMe]}>
                    <View style={[styles.place, r.rank_position <= 3 && styles.placeTop]}>
                      <Text style={styles.placeText}>{r.rank_position || i + 1}</Text>
                    </View>
                    <View style={styles.avatar}>
                      <Image source={Icons.nav.profile} style={styles.avatarImg} />
                    </View>
                    <View style={{flex: 1}}>
                      <Text style={styles.name}>{r.username}</Text>
                      <Text style={styles.score}>{Math.round(r.value)} очков</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#eef2f9'},
  scroll: {flex: 1},
  pad: {padding: 10, paddingBottom: 28},
  seg: {flexDirection: 'row', gap: 6, marginBottom: 10},
  segBtn: {
    flex: 1,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segOn: {backgroundColor: '#0ea5e9', borderWidth: 0},
  segText: {fontSize: 11, fontWeight: '700', color: '#1e293b'},
  segTextOn: {color: '#fff'},
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 10,
    marginBottom: 10,
  },
  blockTitle: {fontSize: 12, fontWeight: '700', color: '#0f172a', marginBottom: 6},
  table: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e2e8f0',
  },
  rowMe: {backgroundColor: '#f0f9ff'},
  place: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeTop: {backgroundColor: '#fef3c7'},
  placeText: {fontSize: 12, fontWeight: '800', color: '#0f172a'},
  avatar: {width: 28, height: 28, borderRadius: 14, overflow: 'hidden'},
  avatarImg: {width: 28, height: 28},
  name: {fontSize: 13, fontWeight: '700', color: '#0f172a'},
  score: {fontSize: 11, color: '#64748b'},
  empty: {textAlign: 'center', marginTop: 40, color: '#64748b', fontSize: 14},
});

export default RankingsScreen;
