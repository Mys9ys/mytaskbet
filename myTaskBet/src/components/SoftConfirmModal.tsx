import * as React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ImageSourcePropType,
  Pressable,
} from 'react-native';

export type SoftConfirmTone = 'ok' | 'danger' | 'neutral';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  cancelLabel?: string;
  confirmLabel?: string;
  /** Hide cancel — single OK button (notices like «Готово»). */
  singleAction?: boolean;
  tone?: SoftConfirmTone;
  icon?: ImageSourcePropType;
  onCancel: () => void;
  onConfirm: () => void;
};

function SoftConfirmModal({
  visible,
  title,
  message,
  cancelLabel = 'Отмена',
  confirmLabel = 'Да',
  singleAction = false,
  tone = 'ok',
  icon,
  onCancel,
  onConfirm,
}: Props) {
  const confirmBg =
    tone === 'danger' ? '#dc2626' : tone === 'ok' ? '#0ea5e9' : '#334155';
  const dismiss = singleAction ? onConfirm : onCancel;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <Pressable style={styles.backdrop} onPress={dismiss}>
        <Pressable style={styles.card} onPress={e => e.stopPropagation()}>
          <View style={styles.head}>
            {icon ? <Image source={icon} style={styles.icon} /> : null}
            <Text style={styles.title}>{title}</Text>
          </View>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            {!singleAction ? (
              <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} activeOpacity={0.85}>
                <Text style={styles.cancelText}>{cancelLabel}</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={[styles.confirmBtn, {backgroundColor: confirmBg}]}
              onPress={onConfirm}
              activeOpacity={0.85}>
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#d4deef',
    padding: 16,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  icon: {width: 28, height: 28, borderRadius: 8},
  title: {flex: 1, fontSize: 17, fontWeight: '800', color: '#0f172a'},
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: '#475569',
    fontWeight: '500',
    marginBottom: 16,
  },
  actions: {flexDirection: 'row', gap: 8},
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#eef2f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {fontSize: 14, fontWeight: '700', color: '#64748b'},
  confirmBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {fontSize: 14, fontWeight: '800', color: '#fff'},
});

export default SoftConfirmModal;
