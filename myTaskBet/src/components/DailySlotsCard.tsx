import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import AuthService from '../services/AuthService';
import {useAuth} from '../context/AuthContext';

type Offer = {
  current_slots: number;
  next_slots: number;
  cost_achievement_points: number;
  have_achievement_points: number;
  can_afford: boolean;
};

type Props = {
  used: number;
};

function DailySlotsCard({used}: Props) {
  const {user, refreshUser} = useAuth();
  const [offer, setOffer] = React.useState<Offer | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [buying, setBuying] = React.useState(false);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await AuthService.getDailySlotOffer();
      setOffer(data);
    } catch (e: any) {
      setOffer(null);
      Alert.alert('Слоты', e?.response?.data?.detail ?? 'Не удалось загрузить');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load, user?.task_slots, user?.achievement_points]);

  const slots = offer?.current_slots ?? 3;
  const cost = offer?.cost_achievement_points ?? 50;
  const points = offer?.have_achievement_points ?? 0;
  const canAfford = Boolean(offer?.can_afford);
  const full = used >= slots;

  const onBuy = async () => {
    if (!canAfford || buying) return;
    setBuying(true);
    setSuccessMsg(null);
    try {
      const next = offer?.next_slots ?? slots + 1;
      await AuthService.buyDailySlot();
      await refreshUser();
      await load();
      setSuccessMsg(`Готово · теперь слотов ${next} (−${cost} очк.)`);
    } catch (e: any) {
      Alert.alert('Магазин', e?.response?.data?.detail ?? 'Не купилось');
    } finally {
      setBuying(false);
    }
  };

  const ctaAccent = full && canAfford;
  const ctaDisabled = !canAfford || buying;

  return (
    <View style={[styles.card, full && styles.cardFull]}>
      <View style={styles.head}>
        <Text style={styles.title}>Слоты дня</Text>
        <Text style={[styles.status, full && styles.statusFull]}>
          Занято {used} из {slots}
        </Text>
      </View>

      {loading && !offer ? (
        <ActivityIndicator style={{marginVertical: 12}} />
      ) : (
        <>
          <View style={styles.cells}>
            {Array.from({length: slots}).map((_, i) => {
              const filled = i < used;
              return (
                <View
                  key={i}
                  style={[styles.cell, filled ? styles.cellOn : styles.cellOff]}
                />
              );
            })}
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{`+1 слот · ${cost} очков`}</Text>
            <Text style={styles.have}>{`у тебя ${points}`}</Text>
          </View>

          {successMsg ? (
            <View style={styles.success}>
              <Text style={styles.successText}>{successMsg}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[
              styles.cta,
              ctaAccent && styles.ctaAccent,
              ctaDisabled && !ctaAccent && styles.ctaDisabled,
            ]}
            onPress={onBuy}
            disabled={ctaDisabled}
            activeOpacity={0.85}>
            {buying ? (
              <ActivityIndicator color={ctaAccent ? '#fff' : '#64748b'} />
            ) : (
              <Text
                style={[
                  styles.ctaText,
                  ctaAccent && styles.ctaTextAccent,
                  ctaDisabled && !ctaAccent && styles.ctaTextDisabled,
                ]}>
                {canAfford ? 'Купить +1 слот' : full ? 'Мало очков для +1' : 'Купить +1 слот'}
              </Text>
            )}
          </TouchableOpacity>

          {!canAfford && full ? (
            <Text style={styles.need}>{`Нужно ${cost}, сейчас ${points}`}</Text>
          ) : null}

          <Text style={styles.hint}>Или закрой задачу сегодня — слот освободится</Text>
          <Text style={styles.soon}>₽-пакеты слотов — скоро</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
    marginBottom: 10,
  },
  cardFull: {borderColor: '#fdba74'},
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  title: {fontSize: 13, fontWeight: '800', color: '#0f172a'},
  status: {fontSize: 12, fontWeight: '700', color: '#64748b'},
  statusFull: {color: '#c2410c'},
  cells: {flexDirection: 'row', gap: 6},
  cell: {flex: 1, height: 28, borderRadius: 8},
  cellOn: {backgroundColor: '#0ea5e9'},
  cellOff: {
    backgroundColor: '#eef2f9',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  priceRow: {
    marginTop: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {fontSize: 12, fontWeight: '700', color: '#1e293b'},
  have: {fontSize: 11, fontWeight: '600', color: '#64748b'},
  success: {
    backgroundColor: '#ecfdf5',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  successText: {fontSize: 12, fontWeight: '700', color: '#16a34a'},
  cta: {
    height: 40,
    borderRadius: 12,
    backgroundColor: '#eef2f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaAccent: {backgroundColor: '#0ea5e9'},
  ctaDisabled: {backgroundColor: '#e2e8f0'},
  ctaText: {fontSize: 13, fontWeight: '800', color: '#0f172a'},
  ctaTextAccent: {color: '#fff'},
  ctaTextDisabled: {color: '#64748b'},
  need: {marginTop: 6, fontSize: 11, fontWeight: '600', color: '#64748b'},
  hint: {marginTop: 10, fontSize: 11, fontWeight: '600', color: '#1e293b'},
  soon: {marginTop: 4, fontSize: 10, fontWeight: '500', color: '#94a3b8'},
});

export default DailySlotsCard;
