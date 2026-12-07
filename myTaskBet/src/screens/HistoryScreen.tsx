import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import SoftHeader from '../components/SoftHeader';
import TaskService, {HistoryResponse} from '../utils/TaskService';

function formatRuDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

function lineLabel(outcome: string | null | undefined): string {
  if (outcome === 'success') return 'успех';
  if (outcome === 'partial_80') return '~80%';
  if (outcome === 'auto_failed') return 'автопровал';
  if (outcome === 'failed') return 'провал';
  return outcome ?? '—';
}

function HistoryScreen({navigation}: any) {
  const [data, setData] = React.useState<HistoryResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      setData(await TaskService.getHistory());
    } catch {
      setData({days: []});
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return <ActivityIndicator style={{marginTop: 40}} />;
  }

  const days = data?.days ?? [];

  return (
    <View style={styles.root}>
      <SoftHeader title="История" onProfilePress={() => navigation.navigate('Profile')} />
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
        {days.length === 0 ? (
          <Text style={styles.empty}>Пока нет закрытых задач</Text>
        ) : (
          days.map(day => (
            <View key={day.date} style={styles.dayBlock}>
              <Text style={styles.dayTitle}>{formatRuDate(day.date)}</Text>
              {day.success.length > 0 ? (
                <View style={styles.pack}>
                  <Text style={styles.packTitle}>Успех</Text>
                  {day.success.map(t => (
                    <Text key={t.id} style={styles.line}>
                      · {t.title} · +{t.bid_amount}
                    </Text>
                  ))}
                </View>
              ) : null}
              {day.partial.length > 0 ? (
                <View style={styles.pack}>
                  <Text style={[styles.packTitle, {color: '#b45309'}]}>~80%</Text>
                  {day.partial.map(t => (
                    <Text key={t.id} style={styles.line}>
                      · {t.title} · полставки
                    </Text>
                  ))}
                </View>
              ) : null}
              {day.failed.length > 0 ? (
                <View style={styles.pack}>
                  <Text style={[styles.packTitle, {color: '#dc2626'}]}>Провал</Text>
                  {day.failed.map(t => (
                    <Text key={t.id} style={styles.line}>
                      · {t.title} · −{t.bid_amount} ({lineLabel(t.outcome)})
                    </Text>
                  ))}
                </View>
              ) : null}
              {day.other.length > 0 ? (
                <View style={styles.pack}>
                  <Text style={styles.packTitle}>Другое</Text>
                  {day.other.map(t => (
                    <Text key={t.id} style={styles.line}>
                      · {t.title} · {lineLabel(t.outcome)}
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#eef2f9'},
  container: {flex: 1, backgroundColor: '#eef2f9'},
  empty: {textAlign: 'center', marginTop: 48, color: '#64748b', fontSize: 15},
  dayBlock: {
    marginHorizontal: 10,
    marginTop: 10,
    padding: 14,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  dayTitle: {fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 8},
  pack: {marginBottom: 8},
  packTitle: {fontSize: 13, fontWeight: '800', color: '#059669', marginBottom: 4},
  line: {fontSize: 14, color: '#334155', lineHeight: 20},
});

export default HistoryScreen;
