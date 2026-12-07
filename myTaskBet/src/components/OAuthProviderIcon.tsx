import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

export type OAuthProviderId = 'vk' | 'google' | 'yandex';

type Props = {
  provider: OAuthProviderId;
  size?: number;
};

export default function OAuthProviderIcon({provider, size = 48}: Props) {
  const r = size / 2;
  if (provider === 'vk') {
    return (
      <View style={[styles.circle, {width: size, height: size, borderRadius: r, backgroundColor: '#0077FF'}]}>
        <Text style={[styles.glyph, {fontSize: size * 0.32}]}>VK</Text>
      </View>
    );
  }
  if (provider === 'google') {
    return (
      <View style={[styles.circle, styles.googleRing, {width: size, height: size, borderRadius: r}]}>
        <Text style={[styles.glyph, styles.googleG, {fontSize: size * 0.42}]}>G</Text>
      </View>
    );
  }
  return (
    <View style={[styles.circle, {width: size, height: size, borderRadius: r, backgroundColor: '#FC3F1D'}]}>
      <Text style={[styles.glyph, {fontSize: size * 0.44}]}>Я</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {alignItems: 'center', justifyContent: 'center'},
  glyph: {color: '#fff', fontWeight: '800'},
  googleRing: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dadce0',
  },
  googleG: {color: '#4285F4'},
});
