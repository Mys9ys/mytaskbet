import * as React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import {MorningSummary} from '../services/TaskApi';
import {getCategoryMeta} from '../types/categories';

type Props = {
  visible: boolean;
  summary: MorningSummary | null;
  busyId: number | null;
  onClose: () => void;
  onDispute: (taskId: number, action: 'success' | 'confirm_fail' | 'partial_80') => void;
  onConsent: (taskId: number, action: 'accept' | 'decline') => void;
};

function formatRuDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

function MorningSummaryModal({
  visible,
  summary,
  busyId,
  onClose,
  onDispute,
  onConsent,
}: Props) {
  if (!summary) return null;

  const disputes = summary.bubbles ?? [];
  const consents = summary.consent_offers ?? [];
  const hasWork = disputes.length > 0 || consents.length > 0;
  const hasYesterdayStats =
    summary.success_count +
      summary.failed_count +
      (summary.auto_failed_count ?? 0) +
      (summary.partial_count ?? 0) >
      0 || disputes.length > 0;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.kicker}>Утро</Text>
          <Text style={styles.title}>
            {hasYesterdayStats
              ? `Итог за ${formatRuDate(summary.for_date)}`
              : 'Серии на сегодня'}
          </Text>
          {hasYesterdayStats ? (
            <>
              <Text style={styles.sub}>
                Успехов: {summary.success_count} · ~80%: {summary.partial_count ?? 0} ·
                Провалов: {summary.failed_count}
                {summary.auto_failed_count
                  ? ` · Без отметки: ${summary.auto_failed_count}`
                  : ''}
              </Text>
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Бонусы</Text>
                  <Text style={[styles.statValue, {color: '#059669'}]}>
                    +{summary.bonuses_earned}
                  </Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Потери</Text>
                  <Text style={[styles.statValue, {color: '#dc2626'}]}>
                    −{summary.stakes_lost}
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <Text style={styles.sub}>
              Задачи на сегодня ещё ждут согласия — это не вчерашний итог.
            </Text>
          )}

          <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
            {consents.length > 0 ? (
              <>
                <Text style={styles.section}>Серии — согласие</Text>
                <Text style={styles.hint}>
                  Ставка спишется только если нажмёшь «Принять».
                </Text>
                {consents.map(bubble => {
                  const t = bubble.task;
                  const meta = getCategoryMeta(t.category ?? 'reading');
                  const busy = busyId === t.id;
                  const stake = t.difficulty === 'hard' ? 100 : t.difficulty === 'medium' ? 50 : 20;
                  return (
                    <View key={`c-${t.id}`} style={styles.bubble}>
                      <View style={[styles.rail, {backgroundColor: meta.color}]} />
                      <View style={styles.bubbleBody}>
                        <Text style={styles.bubbleTitle}>{t.title}</Text>
                        <Text style={styles.bubbleMeta}>
                          {bubble.prompt} · ставка будет {stake}
                        </Text>
                        <View style={styles.bubbleActions}>
                          <TouchableOpacity
                            style={[styles.btn, styles.btnOk]}
                            disabled={busy}
                            onPress={() => onConsent(t.id, 'accept')}>
                            <Text style={styles.btnOkText}>Принять</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.btn, styles.btnFail]}
                            disabled={busy}
                            onPress={() => onConsent(t.id, 'decline')}>
                            <Text style={styles.btnFailText}>Не актуально</Text>
                          </TouchableOpacity>
                        </View>
                        {busy ? <ActivityIndicator style={{marginTop: 8}} /> : null}
                      </View>
                    </View>
                  );
                })}
              </>
            ) : null}

            {disputes.length > 0 ? (
              <>
                <Text style={styles.section}>Не отмеченные вчера</Text>
                <Text style={styles.hint}>
                  В полночь закрылись как провал. Если сделал — отметь.
                </Text>
                {disputes.map(bubble => {
                  const t = bubble.task;
                  const meta = getCategoryMeta(t.category ?? 'reading');
                  const busy = busyId === t.id;
                  const canPartial = Boolean(t.can_partial || t.goal_value);
                  return (
                    <View key={`d-${t.id}`} style={styles.bubble}>
                      <View style={[styles.rail, {backgroundColor: meta.color}]} />
                      <View style={styles.bubbleBody}>
                        <Text style={styles.bubbleTitle}>{t.title}</Text>
                        <Text style={styles.bubbleMeta}>
                          Ставка {t.bid_amount} · {bubble.prompt}
                        </Text>
                        <View style={styles.bubbleActions}>
                          <TouchableOpacity
                            style={[styles.btn, styles.btnOk]}
                            disabled={busy}
                            onPress={() => onDispute(t.id, 'success')}>
                            <Text style={styles.btnOkText}>Сделал</Text>
                          </TouchableOpacity>
                          {canPartial ? (
                            <TouchableOpacity
                              style={[styles.btn, styles.btnPartial]}
                              disabled={busy}
                              onPress={() => onDispute(t.id, 'partial_80')}>
                              <Text style={styles.btnPartialText}>~80%</Text>
                            </TouchableOpacity>
                          ) : null}
                          <TouchableOpacity
                            style={[styles.btn, styles.btnFail]}
                            disabled={busy}
                            onPress={() => onDispute(t.id, 'confirm_fail')}>
                            <Text style={styles.btnFailText}>Провал</Text>
                          </TouchableOpacity>
                        </View>
                        {busy ? <ActivityIndicator style={{marginTop: 8}} /> : null}
                      </View>
                    </View>
                  );
                })}
              </>
            ) : null}

            {!hasWork ? (
              <Text style={styles.emptyBubbles}>Все задачи вчера закрыты вовремя.</Text>
            ) : null}
          </ScrollView>

          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            disabled={hasWork && busyId != null}>
            <Text style={styles.closeText}>
              {hasWork ? 'Решу позже' : 'К сегодняшнему дню'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
  },
  kicker: {fontSize: 12, fontWeight: '700', color: '#94a3b8', letterSpacing: 1},
  title: {fontSize: 22, fontWeight: '800', color: '#0f172a', marginTop: 4},
  sub: {fontSize: 14, color: '#64748b', marginTop: 6},
  statsRow: {flexDirection: 'row', gap: 10, marginTop: 16},
  statBox: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statLabel: {fontSize: 12, color: '#64748b', fontWeight: '600'},
  statValue: {fontSize: 20, fontWeight: '800', marginTop: 4},
  section: {marginTop: 18, fontSize: 16, fontWeight: '800', color: '#0f172a'},
  hint: {fontSize: 13, color: '#64748b', marginTop: 4, marginBottom: 8},
  list: {maxHeight: 360},
  bubble: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  rail: {width: 6},
  bubbleBody: {flex: 1, padding: 12},
  bubbleTitle: {fontSize: 16, fontWeight: '800', color: '#0f172a'},
  bubbleMeta: {fontSize: 13, color: '#64748b', marginTop: 4},
  bubbleActions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
  btn: {
    flexGrow: 1,
    minWidth: '28%',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  btnOk: {backgroundColor: '#ecfdf5', borderColor: '#6ee7b7'},
  btnOkText: {color: '#059669', fontWeight: '800'},
  btnPartial: {backgroundColor: '#fffbeb', borderColor: '#fcd34d'},
  btnPartialText: {color: '#b45309', fontWeight: '800'},
  btnFail: {backgroundColor: '#fef2f2', borderColor: '#fca5a5'},
  btnFailText: {color: '#dc2626', fontWeight: '700', fontSize: 12},
  emptyBubbles: {marginTop: 20, fontSize: 14, color: '#64748b'},
  closeBtn: {
    marginTop: 16,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
  },
  closeText: {color: '#fff', fontWeight: '800', fontSize: 15},
});

export default MorningSummaryModal;
