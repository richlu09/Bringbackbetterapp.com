import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { calendar, parseEventDate, reminderDate, upcomingEvents, website } from './events.mjs';

const savedKey = 'bbb.saved-events.v1';
const channel = 'event-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function Button({ label, onPress, disabled, selected }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled, ...(selected === undefined ? {} : { selected }) }}
    disabled={disabled} onPress={onPress}
    style={[styles.button, selected && styles.selected, disabled && styles.disabled]}>
    <Text style={[styles.buttonText, selected && styles.selectedText]}>{label}</Text>
  </Pressable>;
}

function Calendar() {
  const [events, setEvents] = useState([]);
  const [saved, setSaved] = useState(null);
  const [tab, setTab] = useState('Upcoming');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  const writing = useRef(false);

  async function refresh() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 12000);
    setLoading(true);
    setError('');
    try {
      const response = await fetch(calendar, { signal: controller.signal });
      if (!response.ok) throw new Error('Calendar unavailable');
      const next = upcomingEvents(await response.json());
      if (request.current === controller) setEvents(next);
    } catch {
      if (request.current === controller) setError('Could not refresh the calendar. Try again.');
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) setLoading(false);
    }
  }

  async function readSaved() {
    try {
      const value = await AsyncStorage.getItem(savedKey);
      setSaved(value ? JSON.parse(value) : []);
    } catch {
      setNotice('Could not open saved events. Try reloading them.');
    }
  }

  useEffect(() => {
    refresh();
    readSaved();
    return () => {
      const active = request.current;
      request.current = null;
      active?.abort();
    };
  }, []);

  async function run(action) {
    if (writing.current || saved === null) return;
    writing.current = true;
    setBusy(true);
    setNotice('');
    try {
      await action();
    } catch {
      setNotice('Could not complete that action. Please try again.');
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  async function save(next) {
    await AsyncStorage.setItem(savedKey, JSON.stringify(next));
    setSaved(next);
  }

  function toggle(event, existing) {
    run(async () => {
      if (existing) {
        await Notifications.cancelScheduledNotificationAsync('event-' + event.id);
        await save(saved.filter(item => item.event.id !== event.id));
        setNotice('Event removed from Saved.');
      } else {
        await save([...saved, { event }]);
        setNotice('Event added to Saved.');
      }
    });
  }

  function remind(event) {
    run(async () => {
      const date = reminderDate(event);
      if (!date) {
        setNotice('The 9 a.m. reminder time has passed.');
        return;
      }
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(channel, {
          name: 'Event reminders',
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }
      const current = await Notifications.getPermissionsAsync();
      const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
      if (!permission.granted && permission.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) {
        setNotice('Allow notifications in your phone settings to set a reminder.');
        return;
      }
      const id = 'event-' + event.id;
      await Notifications.cancelScheduledNotificationAsync(id);
      await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: { title: event.name, body: 'Today at ' + event.venue },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: channel },
      });
      setNotice('Reminder scheduled for 9 a.m. on the event day.');
    });
  }

  async function openListings() {
    try {
      await Linking.openURL(website + '/events');
    } catch {
      setNotice('Could not open the website.');
    }
  }

  const items = tab === 'Saved' ? (saved ?? []).map(item => item.event) : events;
  return <SafeAreaView style={styles.screen}>
    <StatusBar barStyle="dark-content" />
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.brand}>BRING BACK BETTER</Text>
      <Text accessibilityRole="header" style={styles.title}>Community events</Text>
      <Text style={styles.subtitle}>Find something to do in Middle Georgia.</Text>
      <View style={styles.row}>
        {['Upcoming', 'Saved'].map(name => <Button key={name} label={name} selected={tab === name} onPress={() => setTab(name)} />)}
        <Button label="Refresh" disabled={loading} onPress={refresh} />
      </View>
      {loading && <ActivityIndicator accessibilityLabel="Loading calendar" color="#102e60" />}
      {!!error && <Text accessibilityLiveRegion="polite" style={styles.subtitle}>{error}</Text>}
      {!!notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}
      {saved === null && <Button label="Load saved events" onPress={readSaved} />}
      {!loading && !items.length && (tab === 'Saved' ? saved !== null : !error) &&
        <Text style={styles.subtitle}>{tab === 'Saved' ? 'Your saved events will appear here.' : 'No upcoming community submissions have been published yet.'}</Text>}
      {items.map(event => {
        const existing = saved?.find(item => item.event.id === event.id);
        return <View key={event.id} style={styles.card}>
          <Text accessibilityRole="header" style={styles.eventName}>{event.name}</Text>
          <Text style={styles.subtitle}>{parseEventDate(event.date)?.toLocaleDateString(undefined, { dateStyle: 'long' })} · {event.venue}</Text>
          <Text style={styles.body}>{event.description}</Text>
          <View style={styles.row}>
            <Button label={existing ? 'Remove from Saved' : 'Save event'} disabled={busy || saved === null} onPress={() => toggle(event, existing)} />
            {existing && reminderDate(event) && <Button label="Remind me at 9 a.m." disabled={busy} onPress={() => remind(event)} />}
          </View>
        </View>;
      })}
      <Button label="More Middle Georgia listings" onPress={openListings} />
    </ScrollView>
  </SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider><Calendar /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f4f7fc' },
  content: { padding: 20, paddingBottom: 32, gap: 16, width: '100%', maxWidth: 680, alignSelf: 'center' },
  brand: { color: '#9e2133', fontSize: 13, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: '#102e60', fontSize: 34, fontWeight: '800' },
  subtitle: { color: '#42536d', fontSize: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: '#a4b6cf', borderRadius: 10, backgroundColor: 'white', minHeight: 48, justifyContent: 'center' },
  buttonText: { color: '#102e60', fontSize: 15, fontWeight: '700' },
  selected: { backgroundColor: '#102e60', borderColor: '#102e60' },
  selectedText: { color: 'white' },
  disabled: { opacity: 0.55 },
  notice: { color: '#102e60', backgroundColor: '#e2ebfc', padding: 12, borderRadius: 8, fontSize: 16 },
  card: { backgroundColor: 'white', padding: 16, gap: 10, borderRadius: 14, borderWidth: 1, borderColor: '#d4deed' },
  eventName: { color: '#102e60', fontSize: 21, fontWeight: '800' },
  body: { color: '#1c2940', fontSize: 16, lineHeight: 24 },
});
