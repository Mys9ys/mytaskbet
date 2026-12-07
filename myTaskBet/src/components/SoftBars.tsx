import * as React from 'react';
import {View, Text, StyleSheet} from 'react-native';

type Series = {name: string; data: number[]; color: string};

type BarChartProps = {
  categories: string[];
  series: Series[];
  height?: number;
  horizontal?: boolean;
};

/** Lightweight sketch charts — no chart lib. */
export function SoftBarChart({
  categories,
  series,
  height = 160,
  horizontal = false,
}: BarChartProps) {
  const max = Math.max(
    1,
    ...series.flatMap(s => s.data.map(v => Math.abs(v))),
  );

  if (horizontal) {
    return (
      <View style={{gap: 8}}>
        {categories.map((cat, i) => {
              const v = series[0]?.data[i] ?? 0;
          const pct = Math.round((Math.abs(v) / max) * 100);
          return (
            <View key={cat} style={styles.hRow}>
              <Text style={styles.hLabel} numberOfLines={1}>
                {cat}
              </Text>
              <View style={styles.hTrack}>
                <View
                  style={[
                    styles.hFill,
                    {width: `${pct}%` as any, backgroundColor: series[0]?.color ?? '#0ea5e9'},
                  ]}
                />
              </View>
              <Text style={styles.hVal}>{v}</Text>
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={[styles.vWrap, {height}]}>
      <View style={styles.vBars}>
        {categories.map((cat, i) => (
          <View key={cat} style={styles.vCol}>
            <View style={styles.vStack}>
              {series.map(s => {
                const v = s.data[i] ?? 0;
                const h = Math.max(4, Math.round((Math.abs(v) / max) * (height - 36)));
                return (
                  <View
                    key={s.name}
                    style={{
                      width: series.length > 1 ? 8 : 14,
                      height: h,
                      borderRadius: 4,
                      backgroundColor: s.color,
                      marginHorizontal: 1,
                    }}
                  />
                );
              })}
            </View>
            <Text style={styles.vLabel}>{cat}</Text>
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        {series.map(s => (
          <View key={s.name} style={styles.legItem}>
            <View style={[styles.legDot, {backgroundColor: s.color}]} />
            <Text style={styles.legText}>{s.name}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

type DonutProps = {
  slices: {label: string; value: number; color: string}[];
};

export function SoftDonut({slices}: DonutProps) {
  const total = Math.max(1, slices.reduce((a, s) => a + s.value, 0));
  return (
    <View style={styles.donutWrap}>
      <View style={styles.donutRing}>
        <View style={styles.donutHole}>
          <Text style={styles.donutTotal}>{total}</Text>
          <Text style={styles.donutSub}>всего</Text>
        </View>
      </View>
      <View style={styles.donutLegend}>
        {slices.map(s => (
          <View key={s.label} style={styles.legItem}>
            <View style={[styles.legDot, {backgroundColor: s.color}]} />
            <Text style={styles.legText}>
              {s.label} · {Math.round((s.value / total) * 100)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  hLabel: {width: 56, fontSize: 11, fontWeight: '700', color: '#334155'},
  hTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  hFill: {height: 10, borderRadius: 5},
  hVal: {width: 40, textAlign: 'right', fontSize: 11, fontWeight: '700', color: '#64748b'},
  vWrap: {width: '100%'},
  vBars: {flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between'},
  vCol: {flex: 1, alignItems: 'center', justifyContent: 'flex-end'},
  vStack: {flexDirection: 'row', alignItems: 'flex-end', height: '100%', paddingBottom: 4},
  vLabel: {fontSize: 10, color: '#64748b', fontWeight: '600', marginTop: 2},
  legend: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8},
  legItem: {flexDirection: 'row', alignItems: 'center', gap: 5},
  legDot: {width: 8, height: 8, borderRadius: 4},
  legText: {fontSize: 11, color: '#64748b', fontWeight: '600'},
  donutWrap: {alignItems: 'center', gap: 12},
  donutRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 18,
    borderColor: '#0ea5e9',
    borderTopColor: '#16a34a',
    borderRightColor: '#dc2626',
    borderBottomColor: '#94a3b8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutHole: {alignItems: 'center'},
  donutTotal: {fontSize: 22, fontWeight: '800', color: '#0f172a'},
  donutSub: {fontSize: 11, color: '#64748b', fontWeight: '600'},
  donutLegend: {gap: 6, alignSelf: 'stretch'},
});
