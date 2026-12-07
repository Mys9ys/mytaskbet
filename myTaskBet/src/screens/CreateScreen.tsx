import * as React from 'react';
import {View, StyleSheet, ActivityIndicator, ScrollView} from 'react-native';
import SoftHeader from '../components/SoftHeader';
import SoftConfirmModal, {SoftConfirmTone} from '../components/SoftConfirmModal';
import TaskForm from '../components/TaskForm';
import TaskService, {CreateTaskInput} from '../utils/TaskService';
import {useAuth} from '../context/AuthContext';
import {Icons} from '../assets/icons';

type Notice = {
  title: string;
  message: string;
  tone: SoftConfirmTone;
  goToday?: boolean;
};

function CreateScreen({navigation}: any) {
  const {refreshUser} = useAuth();
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<Notice | null>(null);

  const handleSave = async (taskData: CreateTaskInput) => {
    setBusy(true);
    try {
      await TaskService.create(taskData);
      await refreshUser();
      setNotice({
        title: 'Готово',
        message: 'Задача создана',
        tone: 'ok',
        goToday: true,
      });
    } catch (e: any) {
      setNotice({
        title: 'Создание',
        message: e?.response?.data?.detail ?? 'Не удалось создать',
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  const closeNotice = () => {
    const go = notice?.goToday;
    setNotice(null);
    if (go) {
      navigation.navigate('Today');
    }
  };

  return (
    <View style={styles.root}>
      <SoftHeader title="Создать" onProfilePress={() => navigation.navigate('Profile')} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollPad}
        keyboardShouldPersistTaps="handled">
        <TaskForm onSubmit={handleSave} softSplit />
        {busy ? <ActivityIndicator style={{margin: 16}} /> : null}
      </ScrollView>
      <SoftConfirmModal
        visible={notice != null}
        title={notice?.title ?? ''}
        message={notice?.message ?? ''}
        confirmLabel="Ок"
        singleAction
        tone={notice?.tone ?? 'ok'}
        icon={notice?.tone === 'danger' ? Icons.act.fail : Icons.act.check}
        onCancel={closeNotice}
        onConfirm={closeNotice}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#eef2f9'},
  scroll: {flex: 1},
  scrollPad: {flexGrow: 1, paddingBottom: 24},
});

export default CreateScreen;
