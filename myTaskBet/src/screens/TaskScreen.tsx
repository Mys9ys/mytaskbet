import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Switch,
  TouchableOpacity,
  Image,
} from 'react-native';
import TaskForm from '../components/TaskForm';
import SoftCatRail from '../components/SoftCatRail';
import SoftConfirmModal, {SoftConfirmTone} from '../components/SoftConfirmModal';
import TaskService, {Task, CreateTaskInput} from '../utils/TaskService';
import {useAuth} from '../context/AuthContext';
import {PERIOD_SHORT_LABELS, TaskPeriod} from '../constants/period';
import {Icons} from '../assets/icons';
import {isTaskCategory, TaskCategory} from '../types/categories';

type Notice = {
  title: string;
  message: string;
  tone: SoftConfirmTone;
};

function volumeFromDescription(description: string | undefined): string {
  if (!description?.trim()) return '—';
  const s = description.trim();
  return s.split(/\s+(?:в|за)\s+/i)[0] || s;
}

function periodShort(period: string | undefined): string {
  if (period && period in PERIOD_SHORT_LABELS) {
    return PERIOD_SHORT_LABELS[period as TaskPeriod];
  }
  return period ?? '—';
}

function TaskScreen({route, navigation}: any) {
  const {taskId, mode: routeMode} = route.params || {};
  const isCreatingNew = taskId === 'new';
  const {refreshUser, user} = useAuth();
  const [task, setTask] = React.useState<Task | null>(null);
  const [loading, setLoading] = React.useState(!isCreatingNew);
  const [busy, setBusy] = React.useState(false);
  const [editTitle, setEditTitle] = React.useState('');
  const [editRemindAt, setEditRemindAt] = React.useState('');
  const [isCopyMode, setIsCopyMode] = React.useState(routeMode === 'copy');
  const [notice, setNotice] = React.useState<Notice | null>(null);

  React.useEffect(() => {
    if (!isCreatingNew && taskId) {
      (async () => {
        try {
          const loaded = await TaskService.getById(taskId);
          if (!loaded) navigation.goBack();
          else {
            setTask(loaded);
            setEditTitle(loaded.title);
            setEditRemindAt(loaded.remind_at ?? '');
            if (routeMode === 'copy') setIsCopyMode(true);
          }
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [taskId, isCreatingNew, navigation, routeMode]);

  const handleSave = async (taskData: CreateTaskInput) => {
    setBusy(true);
    try {
      await TaskService.create(taskData);
      await refreshUser();
      navigation.goBack();
    } catch (e: any) {
      setNotice({
        title: 'Создание',
        message: e?.response?.data?.detail ?? 'Не удалось создать',
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  const saveSoftEdit = async () => {
    if (!task) return;
    const time = editRemindAt.trim();
    if (time && !/^\d{1,2}:\d{2}$/.test(time)) {
      setNotice({
        title: 'Время',
        message: 'Формат напоминания: ЧЧ:ММ, например 10:30',
        tone: 'danger',
      });
      return;
    }
    setBusy(true);
    try {
      const updated = await TaskService.softUpdate(task.id, {
        title: editTitle.trim(),
        remind_at: time || undefined,
      });
      setTask(updated);
      setEditRemindAt(updated.remind_at ?? '');
      setNotice({title: 'Сохранено', message: 'Изменения записаны', tone: 'ok'});
    } catch (e: any) {
      setNotice({
        title: 'Редактирование',
        message: e?.response?.data?.detail ?? 'Нельзя изменить',
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  const submitCopy = async () => {
    if (!task) return;
    setBusy(true);
    try {
      if (editTitle.trim() && editTitle.trim() !== task.title) {
        await TaskService.softUpdate(task.id, {title: editTitle.trim()});
      }
      await refreshUser();
      navigation.goBack();
    } catch (e: any) {
      setNotice({
        title: 'Копия',
        message: e?.response?.data?.detail ?? 'Не удалось',
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  const changeCategory = async (cat: TaskCategory) => {
    if (!task || task.category === cat) return;
    setBusy(true);
    try {
      const updated = await TaskService.softUpdate(task.id, {category: cat});
      setTask(updated);
    } catch (e: any) {
      setNotice({
        title: 'Категория',
        message: e?.response?.data?.detail ?? 'Не удалось сменить',
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  const toggleRecurring = async (value: boolean) => {
    if (!task) return;
    setBusy(true);
    try {
      const updated = await TaskService.softUpdate(task.id, {is_recurring: value});
      setTask(updated);
    } catch (e: any) {
      setNotice({
        title: 'Серия',
        message: e?.response?.data?.detail ?? 'Не удалось изменить',
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  const closeWith = async (action: 'complete' | 'fail' | 'partial') => {
    if (!task) return;
    setBusy(true);
    try {
      if (action === 'complete') await TaskService.complete(task.id);
      else if (action === 'partial') await TaskService.partial(task.id);
      else await TaskService.fail(task.id);
      await refreshUser();
      navigation.goBack();
    } catch (e: any) {
      setNotice({
        title: 'Задача',
        message: e?.response?.data?.detail ?? 'Ошибка',
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <ActivityIndicator style={{marginTop: 48}} />;
  }

  if (isCreatingNew) {
    return (
      <View style={styles.root}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backChevron}>‹</Text>
          </TouchableOpacity>
          <View style={styles.hdrTitleRow}>
            <Text style={styles.hdrTitle}>Новая задача</Text>
            <Image source={Icons.act.plus} style={styles.hdrIcon} />
          </View>
          <Image source={Icons.nav.profile} style={styles.hdrAvatar} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow: 1}}>
          <TaskForm onSubmit={handleSave} softSplit />
          {busy ? <ActivityIndicator style={{margin: 16}} /> : null}
        </ScrollView>
      </View>
    );
  }

  if (!task) return null;

  const cat = isTaskCategory(task.category) ? task.category : 'reading';
  const canEdit = Boolean(task.can_edit);
  const canPartial = Boolean(task.can_partial);
  const open = !task.is_completed;
  const headerTitle = isCopyMode ? 'Копия' : canEdit ? 'Правка' : 'Задача';
  const headerIcon = isCopyMode ? Icons.act.copy : canEdit ? Icons.act.edit : Icons.act.check;

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backChevron}>‹</Text>
        </TouchableOpacity>
        <View style={styles.hdrTitleRow}>
          <Text style={styles.hdrTitle}>{headerTitle}</Text>
          <Image source={headerIcon} style={styles.hdrIcon} />
        </View>
        <Image source={Icons.nav.profile} style={styles.hdrAvatar} />
      </View>

      <View style={styles.split}>
        <SoftCatRail
          selected={cat}
          hideAll
          onSelect={c => {
            if (c !== 'all' && open) changeCategory(c);
          }}
        />
        <ScrollView
          style={styles.main}
          contentContainerStyle={styles.mainPad}
          keyboardShouldPersistTaps="handled">
          {canEdit || isCopyMode ? (
            <TextInput
              style={styles.titleInput}
              value={editTitle}
              onChangeText={setEditTitle}
              placeholder="Название задачи"
              placeholderTextColor="#94a3b8"
              editable={canEdit || isCopyMode}
            />
          ) : (
            <View style={styles.titleInput}>
              <Text style={styles.titleReadonly}>{task.title}</Text>
            </View>
          )}

          {canEdit ? (
            <TextInput
              style={styles.remindInput}
              value={editRemindAt}
              onChangeText={setEditRemindAt}
              placeholder="Напоминание ЧЧ:ММ"
              placeholderTextColor="#94a3b8"
              keyboardType="numbers-and-punctuation"
            />
          ) : task.remind_at ? (
            <Text style={styles.remindReadonly}>⏰ {task.remind_at}</Text>
          ) : null}

          <View style={styles.metaCard}>
            <View style={styles.metaCol}>
              <Text style={styles.metaLab}>Период</Text>
              <Text style={styles.metaVal}>{periodShort(task.period)}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLab}>Объём</Text>
              <Text style={styles.metaVal} numberOfLines={1}>
                {volumeFromDescription(task.description)}
              </Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLab}>Ставка</Text>
              <Text style={styles.metaVal}>{task.bid_amount}</Text>
            </View>
          </View>

          {open ? (
            <View style={styles.ctaRow}>
              <View style={styles.repeatBox}>
                <Text style={styles.repeatLabel}>Повтор каждый период</Text>
                <Switch
                  value={Boolean(task.is_recurring)}
                  onValueChange={toggleRecurring}
                  disabled={busy}
                  trackColor={{false: '#cbd5e1', true: '#7dd3fc'}}
                  thumbColor={task.is_recurring ? '#0ea5e9' : '#fff'}
                />
              </View>
              <TouchableOpacity
                style={styles.checkBtn}
                disabled={busy}
                onPress={() => {
                  if (isCopyMode) submitCopy();
                  else if (canEdit) saveSoftEdit();
                  else closeWith('complete');
                }}
                accessibilityLabel="Сохранить">
                <Image source={Icons.act.check} style={styles.checkImg} />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Исходы (выполнено / ~80% / провал) — только со списка «Сегодня», не в Правке */}
          {open && !isCopyMode && !canEdit ? (
            <View style={styles.quickActions}>
              <TouchableOpacity
                style={[styles.quickBtn, {borderColor: '#6ee7b7'}]}
                disabled={busy}
                onPress={() => closeWith('complete')}>
                <Image source={Icons.act.check} style={styles.quickIcon} />
                <Text style={styles.quickText}>Выполнено</Text>
              </TouchableOpacity>
              {canPartial ? (
                <TouchableOpacity
                  style={[styles.quickBtn, {borderColor: '#fbbf24'}]}
                  disabled={busy}
                  onPress={() => closeWith('partial')}>
                  <Text style={[styles.quickText, {color: '#b45309'}]}>~80%</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={[styles.quickBtn, {borderColor: '#fca5a5'}]}
                disabled={busy}
                onPress={() => closeWith('fail')}>
                <Image source={Icons.act.fail} style={styles.quickIcon} />
                <Text style={[styles.quickText, {color: '#dc2626'}]}>Провал</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {!open ? (
            <Text style={styles.closed}>
              Закрыто:{' '}
              {task.outcome === 'success'
                ? 'успех'
                : task.outcome === 'partial_80'
                  ? '~80%'
                  : task.outcome === 'auto_failed'
                    ? 'автопровал'
                    : 'провал'}
            </Text>
          ) : null}

          {user ? (
            <Text style={styles.hint}>Баланс {Math.round(user.points)}</Text>
          ) : null}
          {busy ? <ActivityIndicator style={{marginTop: 12}} /> : null}
        </ScrollView>
      </View>
      <SoftConfirmModal
        visible={notice != null}
        title={notice?.title ?? ''}
        message={notice?.message ?? ''}
        confirmLabel="Ок"
        singleAction
        tone={notice?.tone ?? 'ok'}
        icon={notice?.tone === 'danger' ? Icons.act.fail : Icons.act.check}
        onCancel={() => setNotice(null)}
        onConfirm={() => setNotice(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#eef2f9'},
  topBar: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  backBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#eef2f9',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  backChevron: {fontSize: 18, fontWeight: '700', color: '#334155', marginTop: -2},
  hdrTitleRow: {
    position: 'absolute',
    left: 56 + 10 - 12 + 12,
    right: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hdrTitle: {fontSize: 17, fontWeight: '700', color: '#1e293b'},
  hdrIcon: {width: 18, height: 18, borderRadius: 5},
  hdrAvatar: {width: 32, height: 32, borderRadius: 16, marginLeft: 'auto'},
  split: {flex: 1, flexDirection: 'row'},
  main: {flex: 1, minWidth: 0},
  mainPad: {padding: 10, paddingBottom: 28},
  titleInput: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#93c5fd',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 44,
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 10,
  },
  titleReadonly: {fontSize: 15, fontWeight: '600', color: '#0f172a'},
  remindInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 10,
  },
  remindReadonly: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 10,
    marginLeft: 4,
  },
  metaCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d4deef',
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginBottom: 10,
    flexDirection: 'row',
  },
  metaCol: {flex: 1, alignItems: 'center'},
  metaLab: {fontSize: 10, fontWeight: '700', color: '#64748b', marginBottom: 4},
  metaVal: {fontSize: 14, fontWeight: '800', color: '#0f172a'},
  ctaRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12},
  repeatBox: {
    flex: 1,
    height: 40,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  repeatLabel: {flex: 1, fontSize: 11, fontWeight: '600', color: '#1e293b'},
  checkBtn: {width: 40, height: 40, borderRadius: 12, overflow: 'hidden'},
  checkImg: {width: 40, height: 40, borderRadius: 12},
  quickActions: {gap: 8},
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  quickIcon: {width: 22, height: 22, borderRadius: 6},
  quickText: {fontSize: 14, fontWeight: '700', color: '#059669'},
  closed: {textAlign: 'center', marginTop: 24, fontSize: 15, color: '#64748b'},
  hint: {marginTop: 16, fontSize: 12, color: '#94a3b8', textAlign: 'center'},
});

export default TaskScreen;
