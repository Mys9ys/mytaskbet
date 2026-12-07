import React, {useEffect, useState} from 'react';
import {Alert, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import api from '../services/api';
import {API_ORIGIN} from '../config';
import OAuthProviderIcon, {OAuthProviderId} from './OAuthProviderIcon';

function parseQuery(url: string): Record<string, string> {
  const i = url.indexOf('?');
  if (i < 0) {
    return {};
  }
  const out: Record<string, string> = {};
  for (const part of url.slice(i + 1).split('&')) {
    const [k, v] = part.split('=');
    if (k) {
      out[decodeURIComponent(k)] = decodeURIComponent(v ?? '');
    }
  }
  return out;
}

const PROVIDERS: OAuthProviderId[] = ['vk', 'google', 'yandex'];

type Props = {
  onToken: (token: string) => Promise<void>;
  disabled?: boolean;
};

export default function SocialAuthButtons({onToken, disabled}: Props) {
  const [configured, setConfigured] = useState<OAuthProviderId[]>([]);

  useEffect(() => {
    api
      .get<{providers: OAuthProviderId[]}>('/auth/oauth/providers')
      .then(r => setConfigured(r.data.providers ?? []))
      .catch(() => setConfigured([]));
  }, []);

  const startOAuth = async (provider: OAuthProviderId) => {
    if (!configured.includes(provider)) {
      if (provider === 'vk') {
        Alert.alert(
          'ВК',
          'Нужны ключи приложения VK в backend/.env (VK_CLIENT_ID и VK_CLIENT_SECRET). Инструкция: docs/VK-OAUTH.md',
        );
      } else {
        Alert.alert('Скоро', `Ключи ${provider} добавим в backend/.env по аналогии с ВК.`);
      }
      return;
    }
    const startUrl = `${API_ORIGIN}/api/auth/oauth/${provider}/start`;
    try {
      if (await InAppBrowser.isAvailable()) {
        const result = await InAppBrowser.openAuth(startUrl, 'mytaskbet://auth', {
          showTitle: false,
          enableUrlBarHiding: true,
          enableDefaultShare: false,
          ephemeralWebSession: false,
        });
        if (result.type === 'success' && result.url) {
          const params = parseQuery(result.url);
          if (params.error) {
            Alert.alert('OAuth', params.error);
            return;
          }
          if (params.token) {
            await onToken(params.token);
          }
        }
      } else {
        Alert.alert('OAuth', 'Пересоберите приложение (InAppBrowser).');
      }
    } catch (e: any) {
      Alert.alert('OAuth', e?.message ?? 'Не удалось открыть вход');
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.or}>или</Text>
      <View style={styles.row}>
        {PROVIDERS.map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.iconBtn, !configured.includes(p) && styles.iconMuted]}
            disabled={disabled}
            accessibilityLabel={p}
            onPress={() => startOAuth(p)}>
            <OAuthProviderIcon provider={p} size={52} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {marginTop: 8},
  or: {textAlign: 'center', color: '#666', marginVertical: 12},
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  iconBtn: {
    padding: 4,
    borderRadius: 28,
    marginHorizontal: 14,
  },
  iconMuted: {opacity: 0.45},
});
