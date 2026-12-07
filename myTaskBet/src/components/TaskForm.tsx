import * as React from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Text,
  TouchableOpacity,
  Alert,
  useWindowDimensions,
  Image,
  Switch,
} from 'react-native';
import {Difficulty, CreateTaskInput} from '../utils/TaskService';
import {TaskCategory} from '../types/categories';
import {DIFFICULTY_OPTIONS, difficultyDisplay} from '../constants/difficulty';
import {PERIOD_LIST, PERIOD_LABELS, TaskPeriod} from '../constants/period';
import {
  buildMeasureSteps,
  clampMeasureValue,
  formatMeasureDescription,
  getMeasurability,
  nearestStepId,
} from '../constants/measurability';
import {
  DIFFICULTY_DIAL_COLOR,
  measurabilitySegmentColor,
  PERIOD_DIAL_COLOR,
} from '../constants/dialColors';
import ArcSectorPicker, {ARC_CAPTION_H, ARC_TITLE_H} from './ArcSectorPicker';
import MeasurabilityEditModal from './MeasurabilityEditModal';
import SoftCatRail from './SoftCatRail';
import {Icons} from '../assets/icons';

type TaskFormProps = {
  onSubmit: (taskData: CreateTaskInput) => void;
  softSplit?: boolean;
};

const PERIOD_ARC = PERIOD_LIST.map(p => ({
  id: p,
  label: PERIOD_LABELS[p],
  shortLabel: p === 'daily' ? 'День' : p === 'weekly' ? 'Нед' : 'Мес',
}));

const DIFF_ARC = DIFFICULTY_OPTIONS.map(o => ({
  id: o.id,
  label: difficultyDisplay(o.id),
  shortLabel: String(o.id === 'easy' ? 20 : o.id === 'medium' ? 50 : 100),
}));

const DIAL_COUNT = 3;
const DIAL_GAPS = 8;

function useTripleDialSize(shellPad: number, railW: number) {
  const {width} = useWindowDimensions();
  const body = width - 16 * 2 - shellPad * 2 - railW - DIAL_GAPS * (DIAL_COUNT - 1);
  return Math.min(112, Math.max(78, Math.floor(body / DIAL_COUNT)));
}

function applyCategoryMeasureDefaults(c: TaskCategory) {
  const p = getMeasurability(c);
  return {
    min: p.defaultMin,
    max: p.defaultMax,
    unit: p.defaultUnitLabel,
    value: p.defaultValue,
  };
}

function TaskForm({onSubmit, softSplit = true}: TaskFormProps) {
  const dialSize = useTripleDialSize(10, softSplit ? 56 : 6);
  const [category, setCategory] = React.useState<TaskCategory>('sports');
  const [title, setTitle] = React.useState('');
  const initialM = applyCategoryMeasureDefaults('sports');
  const [measureMin, setMeasureMin] = React.useState(initialM.min);
  const [measureMax, setMeasureMax] = React.useState(initialM.max);
  const [measureUnit, setMeasureUnit] = React.useState(initialM.unit);
  const [measureAmount, setMeasureAmount] = React.useState(initialM.value);
  const [difficulty, setDifficulty] = React.useState<Difficulty>('easy');
  const [period, setPeriod] = React.useState<TaskPeriod>('daily');
  const [isRecurring, setIsRecurring] = React.useState(false);
  const [remindAt, setRemindAt] = React.useState(''); // HH:MM optional
  const [measureEditOpen, setMeasureEditOpen] = React.useState(false);
  const [draftMin, setDraftMin] = React.useState(String(initialM.min));
  const [draftMax, setDraftMax] = React.useState(String(initialM.max));
  const [draftVal, setDraftVal] = React.useState(String(initialM.value));
  const [draftUnit, setDraftUnit] = React.useState(initialM.unit);

  const measureProfile = getMeasurability(category);
  const measureSteps = React.useMemo(
    () => buildMeasureSteps(measureMin, measureMax),
    [measureMin, measureMax],
  );
  const measureArc = measureSteps.map(s => ({
    id: s.id,
    label: s.label,
    shortLabel: s.shortLabel,
  }));
  const measureArcValue = nearestStepId(measureSteps, measureAmount);

  const selectCategory = (c: TaskCategory) => {
    setCategory(c);
    const d = applyCategoryMeasureDefaults(c);
    setMeasureMin(d.min);
    setMeasureMax(d.max);
    setMeasureUnit(d.unit);
    setMeasureAmount(d.value);
    if (c === 'reading') {
      setPeriod('daily');
      setDifficulty('easy');
    }
    if (c === 'sports') {
      setPeriod('daily');
      setDifficulty('medium');
    }
    if (c === 'dev') {
      setPeriod('daily');
      setDifficulty('easy');
    }
    if (c === 'diet') {
      setPeriod('daily');
      setDifficulty('easy');
    }
    if (c === 'learning') {
      setPeriod('daily');
      setDifficulty('medium');
    }
  };

  const onMeasureArcPress = (stepId: string) => {
    const step = measureSteps.find(s => s.id === stepId);
    if (step) setMeasureAmount(step.value);
  };

  const openMeasureEdit = () => {
    setDraftMin(String(measureMin));
    setDraftMax(String(measureMax));
    setDraftVal(String(measureAmount));
    setDraftUnit(measureUnit);
    setMeasureEditOpen(true);
  };

  const saveMeasureEdit = () => {
    const minN = parseInt(draftMin.replace(/[^\d]/g, ''), 10);
    const maxN = parseInt(draftMax.replace(/[^\d]/g, ''), 10);
    const valN = parseInt(draftVal.replace(/[^\d]/g, ''), 10);
    if (!Number.isFinite(minN) || !Number.isFinite(maxN)) {
      Alert.alert('Измеримость', 'Укажи корректные мин. и макс.');
      return;
    }
    const lo = Math.min(minN, maxN);
    const hi = Math.max(minN, maxN);
    if (hi - lo < 1) {
      Alert.alert('Измеримость', 'Макс. должен быть больше мин.');
      return;
    }
    setMeasureMin(lo);
    setMeasureMax(hi);
    setMeasureUnit(draftUnit.trim() || measureProfile.defaultUnitLabel);
    setMeasureAmount(clampMeasureValue(Number.isFinite(valN) ? valN : measureAmount, lo, hi));
    setMeasureEditOpen(false);
  };

  const handleSubmit = () => {
    if (!title.trim()) {
      Alert.alert('Задача', 'Укажи название');
      return;
    }
    const amount = clampMeasureValue(measureAmount, measureMin, measureMax);
    const description = formatMeasureDescription(amount, measureUnit, category, period);
    const time = remindAt.trim();
    if (time && !/^\d{1,2}:\d{2}$/.test(time)) {
      Alert.alert('Время', 'Формат напоминания: ЧЧ:ММ, например 10:30');
      return;
    }
    onSubmit({
      title: title.trim(),
      description,
      category,
      difficulty,
      period,
      goal_value: amount,
      measure_unit: measureUnit,
      is_recurring: isRecurring,
      remind_at: time || undefined,
    });
  };

  const dialBlockH = ARC_TITLE_H + Math.round(dialSize * 0.54) + ARC_CAPTION_H;

  const dials = (
    <View style={[styles.dialRow, {minHeight: dialBlockH}]}>
      <View style={styles.dialCol}>
        <ArcSectorPicker
          title="Период"
          options={PERIOD_ARC}
          value={period}
          onChange={setPeriod}
          accent={PERIOD_DIAL_COLOR[period]}
          colorForOption={id => PERIOD_DIAL_COLOR[id as TaskPeriod]}
          fillMode="cumulative"
          size={dialSize}
        />
      </View>
      <View style={styles.dialCol}>
        <ArcSectorPicker
          title="Ставка"
          options={DIFF_ARC}
          value={difficulty}
          onChange={setDifficulty}
          accent={DIFFICULTY_DIAL_COLOR[difficulty]}
          colorForOption={id => DIFFICULTY_DIAL_COLOR[id as Difficulty]}
          fillMode="cumulative"
          size={dialSize}
        />
      </View>
      <View style={styles.dialCol}>
        <ArcSectorPicker
          title={measureProfile.dialTitle}
          options={measureArc}
          value={measureArcValue}
          onChange={onMeasureArcPress}
          accent={measurabilitySegmentColor(0)}
          colorForOption={id => {
            const idx = measureArc.findIndex(o => o.id === id);
            return measurabilitySegmentColor(idx >= 0 ? idx : 0);
          }}
          fillMode="continuous"
          continuousScale="percentOfMax"
          colorForDecileIndex={i => measurabilitySegmentColor(Math.min(i, 4))}
          continuousValue={measureAmount}
          continuousMin={measureMin}
          continuousMax={measureMax}
          captionText={String(measureAmount)}
          showCaptionEdit
          onCaptionEditPress={openMeasureEdit}
          size={dialSize}
        />
      </View>
    </View>
  );

  const formBody = (
    <View style={styles.body}>
      <TextInput
        style={styles.titleInput}
        value={title}
        onChangeText={setTitle}
        placeholder={
          category === 'diet'
            ? 'Напр. 3 ореха + 3 финика'
            : category === 'learning'
              ? 'Напр. английский, курс, лекция…'
              : 'Название задачи'
        }
        placeholderTextColor="#94a3b8"
      />
      <TextInput
        style={styles.timeInput}
        value={remindAt}
        onChangeText={setRemindAt}
        placeholder="Напоминание ЧЧ:ММ (необяз.)"
        placeholderTextColor="#94a3b8"
        keyboardType="numbers-and-punctuation"
      />
      <View style={styles.dialsCard}>{dials}</View>
      <View style={styles.ctaRow}>
        <View style={styles.repeatBox}>
          <Text style={styles.repeatLabel}>Повтор каждый период</Text>
          <Switch
            value={isRecurring}
            onValueChange={setIsRecurring}
            trackColor={{false: '#cbd5e1', true: '#7dd3fc'}}
            thumbColor={isRecurring ? '#0ea5e9' : '#fff'}
          />
        </View>
        <TouchableOpacity
          style={styles.checkBtn}
          onPress={handleSubmit}
          accessibilityLabel="Создать задачу">
          <Image source={Icons.act.check} style={styles.checkImg} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={softSplit ? styles.splitRoot : styles.container}>
      {softSplit ? (
        <View style={styles.splitRow}>
          <SoftCatRail
            selected={category}
            hideAll
            onSelect={c => {
              if (c !== 'all') selectCategory(c);
            }}
          />
          {formBody}
        </View>
      ) : (
        formBody
      )}

      <MeasurabilityEditModal
        visible={measureEditOpen}
        min={draftMin}
        max={draftMax}
        value={draftVal}
        unit={draftUnit}
        onChangeMin={setDraftMin}
        onChangeMax={setDraftMax}
        onChangeValue={setDraftVal}
        onChangeUnit={setDraftUnit}
        onCancel={() => setMeasureEditOpen(false)}
        onSave={saveMeasureEdit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {padding: 16, paddingBottom: 32},
  splitRoot: {flex: 1},
  splitRow: {flex: 1, flexDirection: 'row', minHeight: 420},
  body: {flex: 1, padding: 10, minWidth: 0},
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
    marginBottom: 8,
  },
  timeInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 10,
  },
  dialsCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d4deef',
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  dialRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: DIAL_GAPS,
  },
  dialCol: {flex: 1, alignItems: 'center'},
  ctaRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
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
    minWidth: 0,
  },
  repeatLabel: {flex: 1, fontSize: 11, fontWeight: '600', color: '#1e293b'},
  checkBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    overflow: 'hidden',
  },
  checkImg: {width: 40, height: 40, borderRadius: 12},
});

export default TaskForm;
