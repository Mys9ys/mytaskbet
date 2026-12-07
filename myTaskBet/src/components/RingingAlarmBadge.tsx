import * as React from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';

/** Tiny ringing alarm for the top-right corner of a task card. */
function RingingAlarmBadge({active}: {active: boolean}) {
  const swing = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (!active) {
      swing.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(swing, {
          toValue: 1,
          duration: 90,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(swing, {
          toValue: -1,
          duration: 180,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(swing, {
          toValue: 0,
          duration: 90,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.delay(280),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, swing]);

  const rotate = swing.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-18deg', '18deg'],
  });

  return (
    <View style={styles.wrap} pointerEvents="none">
      <Animated.View style={{transform: [{rotate}]}}>
        <Text style={[styles.icon, active && styles.iconActive]}>⏰</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 6,
    right: 6,
    zIndex: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fbbf24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {fontSize: 15, opacity: 0.55},
  iconActive: {opacity: 1, fontSize: 16},
});

export default RingingAlarmBadge;
