import * as React from 'react';
import {
  View,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Text,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TaskList from '../components/TaskList';
import SoftCatRail from '../components/SoftCatRail';
import SoftHeader from '../components/SoftHeader';
import MorningSummaryModal from '../components/MorningSummaryModal';
import TaskService, {Task, TaskCategory, MorningSummary} from '../utils/TaskService';
import {filterTasksByCategory} from '../utils/TaskUtils';
import {useAuth} from '../context/AuthContext';
import {sortRemindDueFirst} from '../utils/reminders';

const morningSeenKey = (forDate: string) => `morning_seen_${forDate}`;

function HomeScreen({navigation}: any) {
  const {user, refreshUser} = useAuth();
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selectedCategory, setSelectedCategory] = React.useState<TaskCategory | 'all'>('all');
  const [dayView, setDayView] = React.useState<'today' | 'tomorrow'>('today');
  const [busyId, setBusyId] = React.useState<number | null>(null);
  const [morning, setMorning] = React.useState<MorningSummary | null>(null);
  const [morningOpen, setMorningOpen] = React.useState(false);
  const [disputeBusy, setDisputeBusy] = React.useState<number | null>(null);
  const [todayCount, setTodayCount] = React.useState(0);

  const loadTasks = React.useCallback(async () => {
    setLoading(true);
    try {
      const loaded = await TaskService.getAll(dayView === 'today' ? 'active' : 'upcoming');
      setTasks(loaded);
      await refreshUser();
    } catch (e: any) {
      Alert.alert('Ошибка', e?.response?.data?.detail ?? 'Не удалось загрузить задачи');
    } finally {
      setLoading(false);
    }
  }, [refreshUser, dayView]);

  const checkMorning = React.useCallback(async () => {
    try {
      const summary = await TaskService.getMorning();
      setMorning(summary);
      const hasBubbles =
        (summary.bubbles?.length ?? 0) > 0 || (summary.consent_offers?.length ?? 0) > 0;
      if (hasBubbles) {
        setMorningOpen(true);
        return;
      }
      if (!summary.needs_attention) {
        setMorningOpen(false);
        return;
      }
      const seen = await AsyncStorage.getItem(morningSeenKey(summary.for_date));
      if (!seen) {
        setMorningOpen(true);
      }
    } catch {
      // morning is best-effort
    }
  }, []);

  React.useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      loadTasks();
      checkMorning();
    });
    loadTasks();
    checkMorning();
    return unsub;
  }, [navigation, loadTasks, checkMorning]);

  React.useEffect(() => {
    if (dayView === 'today') {
      setTodayCount(tasks.length);
    }
  }, [dayView, tasks.length]);

  /** Re-render so remind badge / yellow frame flip when the clock crosses HH:MM. */
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const dismissMorning = async () => {
    if (morning) {
      await AsyncStorage.setItem(morningSeenKey(morning.for_date), '1');
    }
    setMorningOpen(false);
  };

  const refreshMorningState = async () => {
    const summary = await TaskService.getMorning();
    setMorning(summary);
    const hasBubbles =
      (summary.bubbles?.length ?? 0) > 0 || (summary.consent_offers?.length ?? 0) > 0;
    if (!hasBubbles) {
      await AsyncStorage.setItem(morningSeenKey(summary.for_date), '1');
      setMorningOpen(false);
    }
    await loadTasks();
  };

  const onDispute = async (
    taskId: number,
    action: 'success' | 'confirm_fail' | 'partial_80',
  ) => {
    setDisputeBusy(taskId);
    try {
      await TaskService.dispute(taskId, action);
      await refreshUser();
      await refreshMorningState();
    } catch (e: any) {
      Alert.alert('Утро', e?.response?.data?.detail ?? 'Не удалось обновить');
    } finally {
      setDisputeBusy(null);
    }
  };

  const onConsent = async (taskId: number, action: 'accept' | 'decline') => {
    setDisputeBusy(taskId);
    try {
      await TaskService.consent(taskId, action);
      await refreshUser();
      await refreshMorningState();
    } catch (e: any) {
      Alert.alert('Серия', e?.response?.data?.detail ?? 'Не удалось');
    } finally {
      setDisputeBusy(null);
    }
  };

  const openTask = (task: Task) => {
    navigation.navigate('Task' as never, {taskId: String(task.id), mode: 'edit'} as never);
  };

  const closeTask = async (task: Task, action: 'complete' | 'fail') => {
    setBusyId(task.id);
    try {
      if (action === 'complete') {
        await TaskService.complete(task.id);
      } else {
        await TaskService.fail(task.id);
      }
      await refreshUser();
      await loadTasks();
    } catch (e: any) {
      Alert.alert('Задача', e?.response?.data?.detail ?? 'Не удалось обновить');
    } finally {
      setBusyId(null);
    }
  };

  const copyTask = async (task: Task) => {
    setBusyId(task.id);
    try {
      const created = await TaskService.copy(task.id);
      await refreshUser();
      await loadTasks();
      navigation.navigate('Task' as never, {
        taskId: String(created.id),
        mode: 'copy',
      } as never);
    } catch (e: any) {
      Alert.alert('Копия', e?.response?.data?.detail ?? 'Не удалось скопировать (слоты?)');
    } finally {
      setBusyId(null);
    }
  };

  const tomorrowIso = React.useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const visibleTasks =
    dayView === 'tomorrow'
      ? tasks.filter(t => !t.period_date || t.period_date === tomorrowIso)
      : tasks;
  const filtered = sortRemindDueFirst(
    filterTasksByCategory(visibleTasks, selectedCategory),
    new Date(nowMs),
  );
  const pendingBubbles =
    (morning?.bubbles.length ?? 0) + (morning?.consent_offers?.length ?? 0);
  const slotCap = user?.task_slots || 3;
  const slotsFull = (dayView === 'today' ? tasks.length : todayCount) >= slotCap;

  return (
    <View style={styles.container}>
      <SoftHeader
        title={dayView === 'today' ? 'Сегодня' : 'Завтра'}
        onProfilePress={() => navigation.navigate('Profile')}
      />
      <View style={styles.dayTabs}>
        <TouchableOpacity
          style={[styles.dayTab, dayView === 'today' && styles.dayTabOn]}
          onPress={() => setDayView('today')}>
          <Text style={[styles.dayTabText, dayView === 'today' && styles.dayTabTextOn]}>
            Сегодня
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.dayTab, dayView === 'tomorrow' && styles.dayTabOn]}
          onPress={() => setDayView('tomorrow')}>
          <Text style={[styles.dayTabText, dayView === 'tomorrow' && styles.dayTabTextOn]}>
            Завтра
          </Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        style={[styles.slotsHint, slotsFull && styles.slotsHintFull]}
        onPress={() => navigation.navigate('Profile')}
        activeOpacity={0.85}>
        <Text style={[styles.slotsHintText, slotsFull && styles.slotsHintTextFull]}>
          Слоты {dayView === 'today' ? tasks.length : todayCount} / {slotCap}
        </Text>
        <Text style={styles.slotsHintLink}>Профиль →</Text>
      </TouchableOpacity>
      {dayView === 'tomorrow' ? (
        <Text style={styles.tomorrowHint}>
          Сюда попадают регулярные задачи после закрытия сегодня — ставка спишется только после
          «Принять».
        </Text>
      ) : null}
      {pendingBubbles > 0 ? (
        <TouchableOpacity style={styles.morningBanner} onPress={() => setMorningOpen(true)}>
          <Text style={styles.morningBannerText}>
            Утро / серии: {pendingBubbles} — открыть
          </Text>
        </TouchableOpacity>
      ) : null}
      <View style={styles.split}>
        <SoftCatRail selected={selectedCategory} onSelect={setSelectedCategory} />
        <View style={styles.main}>
          {loading ? (
            <ActivityIndicator style={{marginTop: 40}} />
          ) : (
            <TaskList
              tasks={filtered}
              nowMs={nowMs}
              mode={dayView === 'today' ? 'active' : 'upcoming'}
              onTaskPress={openTask}
              onTaskEdit={dayView === 'today' ? openTask : undefined}
              onTaskCopy={dayView === 'today' ? copyTask : undefined}
              onTaskComplete={dayView === 'today' ? t => closeTask(t, 'complete') : undefined}
              onTaskFail={dayView === 'today' ? t => closeTask(t, 'fail') : undefined}
              onTaskAccept={
                dayView === 'tomorrow'
                  ? t => onConsent(t.id, 'accept')
                  : undefined
              }
              onTaskDecline={
                dayView === 'tomorrow'
                  ? t => onConsent(t.id, 'decline')
                  : undefined
              }
            />
          )}
        </View>
      </View>
      {busyId != null ? <ActivityIndicator style={styles.busy} /> : null}
      <MorningSummaryModal
        visible={morningOpen}
        summary={morning}
        busyId={disputeBusy}
        onClose={dismissMorning}
        onDispute={onDispute}
        onConsent={onConsent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#eef2f9'},
  dayTabs: {
    flexDirection: 'row',
    marginHorizontal: 10,
    marginTop: 8,
    gap: 8,
  },
  dayTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  dayTabOn: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  dayTabText: {fontSize: 13, fontWeight: '800', color: '#64748b'},
  dayTabTextOn: {color: '#fff'},
  tomorrowHint: {
    marginHorizontal: 12,
    marginTop: 6,
    marginBottom: 2,
    fontSize: 12,
    color: '#64748b',
    lineHeight: 16,
  },
  split: {flex: 1, flexDirection: 'row'},
  main: {flex: 1, minWidth: 0},
  slotsHint: {
    marginHorizontal: 10,
    marginTop: 8,
    marginBottom: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slotsHintFull: {
    backgroundColor: '#fff7ed',
    borderColor: '#fdba74',
  },
  slotsHintText: {fontSize: 12, fontWeight: '700', color: '#475569'},
  slotsHintTextFull: {color: '#c2410c'},
  slotsHintLink: {fontSize: 11, fontWeight: '700', color: '#0ea5e9'},
  morningBanner: {
    marginHorizontal: 10,
    marginTop: 4,
    marginBottom: 4,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#fdba74',
  },
  morningBannerText: {color: '#c2410c', fontWeight: '700', fontSize: 13},
  busy: {position: 'absolute', alignSelf: 'center', bottom: 24},
});

export default HomeScreen;
