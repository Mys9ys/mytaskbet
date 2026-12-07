import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import SoftHeader from '../components/SoftHeader';
import DailySlotsCard from '../components/DailySlotsCard';
import {SoftBarChart, SoftDonut} from '../components/SoftBars';
import {useAuth} from '../context/AuthContext';
import {Icons} from '../assets/icons';
import RankingsApi from '../services/RankingsApi';
import TaskService from '../utils/TaskService';

type Period = 'week' | 'month';

function Delta({value}: {value: number}) {
  const up = value >= 0;
  return (
    <Text style={[styles.delta, {color: up ? '#16a34a' : '#dc2626'}]}>
      {up ? '▲' : '▼'} {up ? '+' : ''}
      {value}% к прошл.
    </Text>
  );
}

function ProfileScreen({navigation}: any) {
  const {user, logout} = useAuth();
  const [period, setPeriod] = React.useState<Period>('week');
  const [loading, setLoading] = React.useState(true);
  const [successRate, setSuccessRate] = React.useState(72);
  const [failRate, setFailRate] = React.useState(18);
  const [stakes, setStakes] = React.useState(310);
  const [deltaSuccess, setDeltaSuccess] = React.useState(12);
  const [deltaFail, setDeltaFail] = React.useState(-4);
  const [deltaStakes, setDeltaStakes] = React.useState(8);
  const [daySuccess, setDaySuccess] = React.useState([2, 3, 1, 4, 2, 1, 1]);
  const [dayFail, setDayFail] = React.useState([1, 0, 1, 0, 1, 1, 0]);
  const [outcomes, setOutcomes] = React.useState({ok: 14, fail: 4, active: 3});
  const [activeCount, setActiveCount] = React.useState(0);

  React.useEffect(() => {
    const unsub = navigation.addListener?.('focus', () => {
      TaskService.getAll('active')
        .then(list => setActiveCount(list.length))
        .catch(() => undefined);
    });
    return typeof unsub === 'function' ? unsub : undefined;
  }, [navigation]);

  React.useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [mine, history, active] = await Promise.all([
          RankingsApi.mine().catch(() => null),
          TaskService.getHistory().catch(() => ({days: []})),
          TaskService.getAll('active').catch(() => []),
        ]);
        setActiveCount(active.length);
        const days = (history.days ?? []).slice(0, period === 'week' ? 7 : 30);
        let ok = 0;
        let fail = 0;
        let stakeSum = 0;
        const byDow = Array(7).fill(0).map(() => ({ok: 0, fail: 0}));
        for (const d of days) {
          const dow = (new Date(d.date + 'T12:00:00').getDay() + 6) % 7;
          ok += d.success.length;
          fail += d.failed.length + d.partial.length;
          for (const t of d.success) {
            stakeSum += t.bid_amount;
            byDow[dow].ok += 1;
          }
          for (const t of [...d.failed, ...d.partial]) {
            byDow[dow].fail += 1;
          }
        }
        const closed = ok + fail;
        if (closed > 0) {
          setSuccessRate(Math.round((ok / closed) * 100));
          setFailRate(Math.round((fail / closed) * 100));
        }
        setStakes(stakeSum || Math.round(user?.total_earned_points ?? 0));
        setOutcomes({ok: ok || 1, fail: fail || 0, active: active.length});
        setDaySuccess(byDow.map(x => x.ok));
        setDayFail(byDow.map(x => x.fail));
        // Sketch deltas until backend period-compare exists
        const base = mine?.points ?? user?.achievement_points ?? 0;
        setDeltaSuccess(base >= 0 ? 12 : -5);
        setDeltaFail(fail > ok ? 6 : -4);
        setDeltaStakes(8);
      } finally {
        setLoading(false);
      }
    })();
  }, [period, user?.achievement_points, user?.total_earned_points]);

  if (!user) return null;

  return (
    <View style={styles.root}>
      <SoftHeader title="Профиль" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Image source={Icons.nav.profile} style={styles.avatarImg} />
          </View>
          <View style={{flex: 1}}>
            <Text style={styles.name}>{user.username}</Text>
            <Text style={styles.sub}>
              баланс {Math.round(user.points)} · очки {user.achievement_points}
            </Text>
          </View>
          <TouchableOpacity onPress={logout} accessibilityLabel="Выход">
            <Image source={Icons.act.logout} style={styles.logout} />
          </TouchableOpacity>
        </View>

        <DailySlotsCard used={activeCount} />

        <View style={styles.seg}>
          {(
            [
              ['week', 'Неделя'],
              ['month', 'Месяц'],
            ] as const
          ).map(([id, lab]) => {
            const on = period === id;
            return (
              <TouchableOpacity
                key={id}
                style={[styles.segBtn, on && styles.segOn]}
                onPress={() => setPeriod(id)}>
                <Text style={[styles.segText, on && styles.segTextOn]}>{lab}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {loading ? (
          <ActivityIndicator style={{marginTop: 24}} />
        ) : (
          <>
            <View style={styles.kpiRow}>
              {[
                ['Успех', `${successRate}%`, deltaSuccess],
                ['Провал', `${failRate}%`, deltaFail],
                ['Ставки', String(stakes), deltaStakes],
              ].map(([a, b, d]) => (
                <View key={String(a)} style={styles.kpi}>
                  <Text style={styles.kpiLab}>{a}</Text>
                  <Text style={styles.kpiVal}>{b}</Text>
                  <Delta value={Number(d)} />
                </View>
              ))}
            </View>

            <View style={styles.cardBlock}>
              <Text style={styles.blockTitle}>
                Исходы {period === 'week' ? 'недели' : 'месяца'}
              </Text>
              <SoftDonut
                slices={[
                  {label: 'Успех', value: outcomes.ok, color: '#16a34a'},
                  {label: 'Провал', value: outcomes.fail, color: '#dc2626'},
                  {label: 'Активн.', value: outcomes.active, color: '#94a3b8'},
                ]}
              />
            </View>

            <View style={styles.cardBlock}>
              <View style={styles.blockHead}>
                <Text style={styles.blockTitle}>Выполнение по дням</Text>
                <Delta value={9} />
              </View>
              <SoftBarChart
                categories={['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']}
                series={[
                  {name: 'Успех', data: daySuccess, color: '#16a34a'},
                  {name: 'Провал', data: dayFail, color: '#dc2626'},
                ]}
                height={170}
              />
            </View>

            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => navigation.navigate('Rank')}>
              <Image source={Icons.nav.rank} style={styles.linkIcon} />
              <Text style={styles.linkText}>Открыть рейтинг</Text>
            </TouchableOpacity>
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
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {width: 52, height: 52, borderRadius: 26, overflow: 'hidden'},
  avatarImg: {width: 52, height: 52},
  name: {fontSize: 16, fontWeight: '800', color: '#0f172a'},
  sub: {fontSize: 12, color: '#64748b', marginTop: 2},
  logout: {width: 28, height: 28, borderRadius: 8},
  seg: {flexDirection: 'row', gap: 6, marginBottom: 10},
  segBtn: {
    flex: 1,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segOn: {backgroundColor: '#0ea5e9', borderWidth: 0},
  segText: {fontSize: 12, fontWeight: '700', color: '#1e293b'},
  segTextOn: {color: '#fff'},
  kpiRow: {flexDirection: 'row', gap: 8, marginBottom: 10},
  kpi: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 8,
  },
  kpiLab: {fontSize: 10, fontWeight: '700', color: '#64748b'},
  kpiVal: {fontSize: 18, fontWeight: '800', color: '#0f172a', marginTop: 2},
  delta: {fontSize: 11, fontWeight: '800', marginTop: 2},
  cardBlock: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 10,
    marginBottom: 10,
  },
  blockHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  blockTitle: {fontSize: 12, fontWeight: '700', color: '#0f172a', marginBottom: 6},
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
  },
  linkIcon: {width: 28, height: 28, borderRadius: 8},
  linkText: {fontSize: 14, fontWeight: '700', color: '#0ea5e9'},
});

export default ProfileScreen;
