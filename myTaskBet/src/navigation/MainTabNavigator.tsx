import * as React from 'react';
import {Image, ImageSourcePropType, StyleSheet} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import CreateScreen from '../screens/CreateScreen';
import HistoryScreen from '../screens/HistoryScreen';
import RankingsScreen from '../screens/RankingsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import {Icons} from '../assets/icons';

export type MainTabParamList = {
  Today: undefined;
  Create: undefined;
  History: undefined;
  Rank: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

function TabIcon({src, focused}: {src: ImageSourcePropType; focused: boolean}) {
  return (
    <Image
      source={src}
      style={[styles.icon, {opacity: focused ? 1 : 0.7}]}
    />
  );
}

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0ea5e9',
        tabBarInactiveTintColor: '#64748b',
        tabBarLabelStyle: {fontSize: 9, fontWeight: '700', marginBottom: 2},
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#e2e8f0',
          height: 58,
          paddingTop: 4,
          paddingBottom: 6,
        },
      }}>
      <Tab.Screen
        name="Today"
        component={HomeScreen}
        options={{
          title: 'Сегодня',
          tabBarIcon: ({focused}) => <TabIcon src={Icons.nav.home} focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Create"
        component={CreateScreen}
        options={{
          title: 'Создать',
          tabBarIcon: ({focused}) => <TabIcon src={Icons.nav.plus} focused={focused} />,
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          title: 'История',
          tabBarIcon: ({focused}) => <TabIcon src={Icons.nav.history} focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Rank"
        component={RankingsScreen}
        options={{
          title: 'Рейтинг',
          tabBarIcon: ({focused}) => <TabIcon src={Icons.nav.rank} focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Профиль',
          tabBarIcon: ({focused}) => <TabIcon src={Icons.nav.profile} focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  icon: {width: 22, height: 22, borderRadius: 6},
});

export default MainTabNavigator;
