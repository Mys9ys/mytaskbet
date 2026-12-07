import * as React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Image} from 'react-native';
import {CATEGORY_LIST, TaskCategory} from '../types/categories';
import {Icons} from '../assets/icons';

type Props = {
  selected: TaskCategory | 'all';
  onSelect: (c: TaskCategory | 'all') => void;
  /** When true, hide «Все» (create/edit form). */
  hideAll?: boolean;
};

function SoftCatRail({selected, onSelect, hideAll = false}: Props) {
  return (
    <View style={styles.rail}>
      <Text style={styles.label}>КАТ.</Text>
      {!hideAll ? (
        <TouchableOpacity
          style={[styles.chip, selected === 'all' && styles.chipOn]}
          onPress={() => onSelect('all')}
          accessibilityLabel="Все категории">
          <Text style={[styles.allText, selected === 'all' && styles.allTextOn]}>Все</Text>
        </TouchableOpacity>
      ) : null}
      {CATEGORY_LIST.map(c => {
        const on = selected === c;
        return (
          <TouchableOpacity
            key={c}
            style={[styles.frame, on && styles.frameOn]}
            onPress={() => onSelect(c)}
            accessibilityLabel={c}>
            <Image source={Icons.cat[c]} style={styles.icon} resizeMode="cover" />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    width: 56,
    backgroundColor: '#fff',
    borderRightWidth: 1,
    borderRightColor: '#d4deef',
    paddingVertical: 8,
    alignItems: 'center',
    gap: 10,
  },
  label: {fontSize: 9, fontWeight: '800', color: '#64748b', letterSpacing: 0.3},
  chip: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#eef2f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: {backgroundColor: '#0ea5e9'},
  allText: {fontSize: 11, fontWeight: '800', color: '#334155'},
  allTextOn: {color: '#fff'},
  frame: {
    width: 42,
    height: 42,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  frameOn: {borderColor: '#0ea5e9'},
  icon: {width: 42, height: 42},
});

export default SoftCatRail;
