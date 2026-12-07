import * as React from 'react';
import {View, Text, TextInput, Button, StyleSheet, Alert, ScrollView} from 'react-native';
import {useAuth} from '../context/AuthContext';

/** Пока без VK/Google — только тестовый вход и опционально свой пароль */
const DEV_LOGIN = 'admin';
const DEV_PASSWORD = 'admin';

function LoginScreen(_props: {navigation?: any}) {
  const {login} = useAuth();
  const [loginId, setLoginId] = React.useState(DEV_LOGIN);
  const [password, setPassword] = React.useState(DEV_PASSWORD);
  const [busy, setBusy] = React.useState(false);

  const doLogin = async (id: string, pass: string) => {
    setBusy(true);
    try {
      await login(id.trim(), pass);
    } catch (e: any) {
      Alert.alert('Вход', e?.response?.data?.detail ?? 'Не удалось войти');
    } finally {
      setBusy(false);
    }
  };

  const onLogin = () => {
    if (!loginId.trim() || !password) {
      Alert.alert('Ошибка', 'Введите логин и пароль');
      return;
    }
    doLogin(loginId, password);
  };

  const onDevLogin = () => doLogin(DEV_LOGIN, DEV_PASSWORD);

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>myTaskBet</Text>
      <Text style={styles.hint}>Режим проектирования: тестовый аккаунт admin / admin</Text>
      <Button
        title={busy ? '...' : 'Войти как admin (тест)'}
        onPress={onDevLogin}
        disabled={busy}
      />
      <View style={styles.spacer} />
      <Text style={styles.sub}>Свой логин (если уже регистрировали):</Text>
      <TextInput
        style={styles.input}
        placeholder="Логин или email"
        autoCapitalize="none"
        value={loginId}
        onChangeText={setLoginId}
      />
      <TextInput
        style={styles.input}
        placeholder="Пароль"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <Button title={busy ? '...' : 'Войти'} onPress={onLogin} disabled={busy} />
      <Text style={styles.note}>
        Регистрация и вход через ВК/Google/Яндекс — позже, отдельной задачей.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {flexGrow: 1, padding: 24, justifyContent: 'center'},
  title: {fontSize: 28, fontWeight: '700', textAlign: 'center', marginBottom: 12},
  hint: {textAlign: 'center', color: '#555', marginBottom: 16, lineHeight: 20},
  sub: {fontSize: 13, color: '#666', marginBottom: 8},
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  spacer: {height: 12},
  note: {marginTop: 24, fontSize: 12, color: '#888', textAlign: 'center', lineHeight: 18},
});

export default LoginScreen;
