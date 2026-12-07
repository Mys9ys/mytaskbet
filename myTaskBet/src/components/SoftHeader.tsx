import * as React from 'react';
import {View, Text, StyleSheet, Image, TouchableOpacity} from 'react-native';
import {useAuth} from '../context/AuthContext';
import {Icons} from '../assets/icons';

type Props = {
  title: string;
  onProfilePress?: () => void;
};

function SoftHeader({title, onProfilePress}: Props) {
  const {user} = useAuth();
  const balance = user ? Math.round(user.points) : 0;

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.right}>
        <View style={styles.balancePill}>
          <Text style={styles.balanceText}>{balance}</Text>
        </View>
        <TouchableOpacity
          onPress={onProfilePress}
          disabled={!onProfilePress}
          style={styles.avatar}
          accessibilityLabel="Профиль">
          <Image source={Icons.nav.profile} style={styles.avatarImg} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {fontSize: 18, fontWeight: '700', color: '#1e293b'},
  right: {flexDirection: 'row', alignItems: 'center', gap: 8},
  balancePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: '#eef2f9',
  },
  balanceText: {fontSize: 12, fontWeight: '700', color: '#334155'},
  avatar: {width: 32, height: 32, borderRadius: 16, overflow: 'hidden'},
  avatarImg: {width: 32, height: 32},
});

export default SoftHeader;
