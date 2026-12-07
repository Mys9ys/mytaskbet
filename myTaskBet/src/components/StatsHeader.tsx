import * as React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Alert} from 'react-native';
import {useAuth} from '../context/AuthContext';
import AuthService from '../services/AuthService';

type Props = {
  activeTaskCount?: number;
};

function StatsHeader({activeTaskCount = 0}: Props) {
  const {user, logout, refreshUser} = useAuth();
  if (!user) return null;

  const slots = user.task_slots || 3;
  const used = activeTaskCount;
  const full = used >= slots;

  const openExpandOptions = async () => {
    try {
      const offer = await AuthService.getDailySlotOffer();
      const lines = [
        `Сейчас слотов: ${offer.current_slots} (занято ${used}).`,
        `+1 слот = ${offer.cost_achievement_points} очков достижений.`,
        `У тебя очков: ${offer.have_achievement_points}.`,
        '',
        'Варианты:',
        '• Закрыть одну задачу сегодня (освободится слот)',
        '• Купить +1 слот за очки достижений',
        '• Позже: ₽-пакеты слотов',
      ].join('\n');

      Alert.alert('Слоты дня', lines, [
        {text: 'Понятно', style: 'cancel'},
        {
          text: offer.can_afford
            ? `Купить +1 (−${offer.cost_achievement_points} очк.)`
            : 'Мало очков',
          onPress: offer.can_afford
            ? async () => {
                try {
                  await AuthService.buyDailySlot();
                  await refreshUser();
                  Alert.alert('Готово', `Теперь слотов: ${offer.next_slots}`);
                } catch (e: any) {
                  Alert.alert('Магазин', e?.response?.data?.detail ?? 'Не купилось');
                }
              }
            : undefined,
        },
      ]);
    } catch (e: any) {
      Alert.alert('Слоты', e?.response?.data?.detail ?? 'Не удалось открыть магазин');
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.username}>{user.username}</Text>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.logout}>Выход</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.label}>Баланс</Text>
          <Text style={styles.value}>{Math.round(user.points)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.label}>Бонусы</Text>
          <Text style={styles.value}>{Math.round(user.total_earned_points)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.label}>Потери</Text>
          <Text style={styles.value}>{Math.round(user.negative_points)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.label}>Очки</Text>
          <Text style={styles.value}>{user.achievement_points}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.slotsBar, full && styles.slotsBarFull]}
        onPress={openExpandOptions}
        activeOpacity={0.8}>
        <Text style={[styles.slotsText, full && styles.slotsTextFull]}>
          Слоты дня: {used} / {slots}
          {full ? ' · занято — нажми, чтобы расширить' : ' · нажми про расширение'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, backgroundColor: '#fff'},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8},
  username: {fontSize: 18, fontWeight: '700'},
  logout: {color: '#00796b', fontSize: 14},
  stats: {flexDirection: 'row', justifyContent: 'space-between'},
  stat: {alignItems: 'center', flex: 1},
  label: {fontSize: 11, color: '#666'},
  value: {fontSize: 16, fontWeight: '600'},
  slotsBar: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  slotsBarFull: {
    backgroundColor: '#fff7ed',
    borderColor: '#fdba74',
  },
  slotsText: {fontSize: 13, fontWeight: '700', color: '#475569', textAlign: 'center'},
  slotsTextFull: {color: '#c2410c'},
});

export default StatsHeader;
