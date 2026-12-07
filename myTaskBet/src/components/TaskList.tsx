import * as React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import {Task} from '../utils/TaskService';
import {isTaskCategory} from '../types/categories';
import {PERIOD_SHORT_LABELS, TaskPeriod} from '../constants/period';
import {Icons} from '../assets/icons';
import {isRemindDue} from '../utils/reminders';
import SoftConfirmModal, {SoftConfirmTone} from './SoftConfirmModal';
import RingingAlarmBadge from './RingingAlarmBadge';

type TaskListProps = {
  tasks: Task[];
  emptyText?: string;
  /** upcoming = consent offers (tomorrow), not live stakes yet */
  mode?: 'active' | 'upcoming';
  /** Clock tick so remind highlight updates without remount. */
  nowMs?: number;
  onTaskPress?: (task: Task) => void;
  onTaskEdit?: (task: Task) => void;
  onTaskCopy?: (task: Task) => void;
  onTaskComplete?: (task: Task) => void;
  onTaskFail?: (task: Task) => void;
  onTaskAccept?: (task: Task) => void;
  onTaskDecline?: (task: Task) => void;
};

function volumeFromDescription(description: string | undefined): string {
  if (!description?.trim()) {
    return '—';
  }
  const s = description.trim();
  const cut = s.split(/\s+(?:в|за)\s+/i)[0];
  return cut || s;
}

function periodShort(period: string | undefined): string {
  if (period && period in PERIOD_SHORT_LABELS) {
    return PERIOD_SHORT_LABELS[period as TaskPeriod];
  }
  return period ?? '—';
}

function IconAct({
  kind,
  onPress,
  label,
}: {
  kind: 'copy' | 'edit' | 'check' | 'fail';
  onPress: () => void;
  label: string;
}) {
  const border = {copy: '#93c5fd', edit: '#cbd5e1', check: '#6ee7b7', fail: '#fca5a5'}[kind];
  return (
    <TouchableOpacity
      style={[styles.actBtn, {borderColor: border}]}
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}>
      <Image source={Icons.act[kind]} style={styles.actImg} />
    </TouchableOpacity>
  );
}

function TaskList({
  tasks,
  emptyText,
  mode = 'active',
  nowMs,
  onTaskPress,
  onTaskEdit,
  onTaskCopy,
  onTaskComplete,
  onTaskFail,
  onTaskAccept,
  onTaskDecline,
}: TaskListProps) {
  const now = nowMs != null ? new Date(nowMs) : new Date();
  const [confirm, setConfirm] = React.useState<{
    title: string;
    message: string;
    confirmLabel: string;
    tone: SoftConfirmTone;
    icon: keyof typeof Icons.act;
    onYes: () => void;
  } | null>(null);

  if (tasks.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          {emptyText ??
            (mode === 'upcoming'
              ? 'На завтра пока ничего не запланировано'
              : 'Нет активных задач. Создай первую!')}
        </Text>
      </View>
    );
  }

  const confirmComplete = (task: Task) => {
    setConfirm({
      title: 'Выполнено',
      message: `Закрыть «${task.title}» как успех?`,
      confirmLabel: 'Да',
      tone: 'ok',
      icon: 'check',
      onYes: () => onTaskComplete?.(task),
    });
  };

  const confirmFail = (task: Task) => {
    setConfirm({
      title: 'Провал',
      message: `Закрыть «${task.title}» без выполнения?`,
      confirmLabel: 'Да',
      tone: 'danger',
      icon: 'fail',
      onYes: () => onTaskFail?.(task),
    });
  };

  const confirmCopy = (task: Task) => {
    setConfirm({
      title: 'Копия',
      message: `Сделать копию «${task.title}»? Спишется новая ставка.`,
      confirmLabel: 'Копировать',
      tone: 'neutral',
      icon: 'copy',
      onYes: () => onTaskCopy?.(task),
    });
  };

  const renderItem = ({item}: {item: Task}) => {
    const cat = isTaskCategory(item.category) ? item.category : 'reading';
    const upcoming = mode === 'upcoming' || item.awaiting_consent;
    const hasRemind = Boolean(item.remind_at) && !upcoming && !item.is_completed;
    const remindDue = hasRemind && isRemindDue(item.remind_at, now);
    const stakeHint =
      item.difficulty === 'hard' ? 100 : item.difficulty === 'medium' ? 50 : 20;
    const dateLabel = item.period_date
      ? item.period_date.split('-').reverse().join('.')
      : '—';
    const metaLine = upcoming
      ? `На ${dateLabel} · ждёт согласия · ставка ${stakeHint} · ${periodShort(
          item.period,
        )} · ${volumeFromDescription(item.description)}`
      : `${item.bid_amount} · ${periodShort(item.period)} · ${volumeFromDescription(
          item.description,
        )}${item.remind_at ? ` · ${item.remind_at}` : ''}`;

    return (
      <View
        style={[
          styles.card,
          upcoming && styles.cardUpcoming,
          remindDue && styles.cardRemindDue,
        ]}>
        {hasRemind ? <RingingAlarmBadge active={remindDue} /> : null}
        <TouchableOpacity
          style={styles.topRow}
          onPress={() => onTaskPress?.(item)}
          activeOpacity={0.7}
          disabled={!onTaskPress}>
          <View style={styles.catFrame}>
            <Image source={Icons.cat[cat]} style={styles.catImg} />
          </View>
          <View style={[styles.textCol, hasRemind && styles.textColWithAlarm]}>
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.meta} numberOfLines={2}>
              {metaLine}
            </Text>
          </View>
        </TouchableOpacity>
        {upcoming ? (
          <View style={styles.consentRow}>
            {onTaskAccept ? (
              <TouchableOpacity
                style={[styles.consentBtn, styles.consentOk]}
                onPress={() => onTaskAccept(item)}>
                <Text style={styles.consentOkText}>Принять</Text>
              </TouchableOpacity>
            ) : null}
            {onTaskDecline ? (
              <TouchableOpacity
                style={[styles.consentBtn, styles.consentNo]}
                onPress={() => onTaskDecline(item)}>
                <Text style={styles.consentNoText}>Не актуально</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          <View style={styles.actions}>
            {onTaskCopy ? (
              <IconAct kind="copy" label="Копировать" onPress={() => confirmCopy(item)} />
            ) : null}
            {onTaskEdit && item.can_edit ? (
              <IconAct kind="edit" label="Редактировать" onPress={() => onTaskEdit(item)} />
            ) : null}
            {onTaskComplete ? (
              <IconAct kind="check" label="Выполнено" onPress={() => confirmComplete(item)} />
            ) : null}
            {onTaskFail ? (
              <IconAct kind="fail" label="Провал" onPress={() => confirmFail(item)} />
            ) : null}
          </View>
        )}
      </View>
    );
  };

  return (
    <>
      <FlatList
        data={tasks}
        renderItem={renderItem}
        keyExtractor={item => String(item.id)}
        style={styles.container}
        contentContainerStyle={styles.listPad}
      />
      <SoftConfirmModal
        visible={confirm != null}
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        confirmLabel={confirm?.confirmLabel}
        tone={confirm?.tone}
        icon={confirm ? Icons.act[confirm.icon] : undefined}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const yes = confirm?.onYes;
          setConfirm(null);
          yes?.();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
  listPad: {padding: 10, paddingBottom: 16},
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#d4deef',
    gap: 8,
    overflow: 'visible',
  },
  cardUpcoming: {
    borderColor: '#93c5fd',
    backgroundColor: '#f8fbff',
  },
  /** After remind_at — yellow frame; alarm badge rings in the corner */
  cardRemindDue: {
    borderColor: '#eab308',
    backgroundColor: '#fffbeb',
    borderWidth: 2,
  },
  textColWithAlarm: {paddingRight: 28},
  consentRow: {flexDirection: 'row', gap: 8},
  consentBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  consentOk: {backgroundColor: '#ecfdf5', borderColor: '#6ee7b7'},
  consentOkText: {color: '#059669', fontWeight: '800', fontSize: 13},
  consentNo: {backgroundColor: '#fef2f2', borderColor: '#fca5a5'},
  consentNoText: {color: '#dc2626', fontWeight: '700', fontSize: 13},
  topRow: {flexDirection: 'row', gap: 10, alignItems: 'flex-start'},
  catFrame: {
    width: 40,
    height: 40,
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  catImg: {width: 40, height: 40},
  textCol: {flex: 1, minWidth: 0, paddingRight: 4},
  title: {fontSize: 14, fontWeight: '700', color: '#0f172a', lineHeight: 19},
  meta: {fontSize: 12, color: '#64748b', marginTop: 3},
  actions: {flexDirection: 'row', gap: 6},
  actBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 2,
  },
  actImg: {width: 20, height: 20, borderRadius: 5},
  emptyContainer: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20},
  emptyText: {fontSize: 15, color: '#64748b', textAlign: 'center'},
});

export default TaskList;
