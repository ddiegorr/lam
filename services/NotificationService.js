// services/NotificationService.js - VERSIONE CORRETTA CON DEBUG

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configurazione handler notifiche
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class NotificationService {
  constructor() {
    this.isInitialized = false;
    this.permissionGranted = false;
  }

  async init() {
    try {
      console.log('🔔 Initializing Notifications...');

      // Richiedi permessi
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      console.log('📱 Existing permission status:', existingStatus);

      if (existingStatus !== 'granted') {
        console.log('🔐 Requesting notification permissions...');
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
        console.log('📱 New permission status:', status);
      }

      if (finalStatus !== 'granted') {
        console.log('❌ Notification permission denied');
        this.permissionGranted = false;
        return false;
      }

      this.permissionGranted = true;
      console.log('✅ Notification permission granted');

      // Configura canale Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#5865F2',
          sound: 'default',
        });
        console.log('📱 Android notification channel configured');
      }

      this.isInitialized = true;
      console.log('✅ Notifications initialized successfully');
      
      // Invia notifica di test
      await this.sendTestNotification();
      
      return true;
    } catch (error) {
      console.error('❌ Notifications init error:', error);
      this.isInitialized = false;
      this.permissionGranted = false;
      return false;
    }
  }

  async sendTestNotification() {
    if (!this.permissionGranted) {
      console.log('⚠️ Cannot send test notification: permission not granted');
      return;
    }

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🎉 Notifiche Attive!',
          body: 'Travel Companion ti terrà aggiornato sui tuoi viaggi',
          data: { type: 'test' },
          sound: true,
        },
        trigger: null, // Invia subito
      });
      console.log('✅ Test notification sent');
    } catch (error) {
      console.error('❌ Error sending test notification:', error);
    }
  }

  async sendGeofenceNotification(geofenceName, eventType) {
    if (!this.isInitialized || !this.permissionGranted) {
      console.log('⚠️ Notifications not available');
      return;
    }

    try {
      const title = eventType === 'enter' ? '📍 Area Raggiunta' : '👋 Area Lasciata';
      const body = `Hai ${eventType === 'enter' ? 'raggiunto' : 'lasciato'} ${geofenceName}`;

      console.log(`🔔 Sending geofence notification: ${title} - ${body}`);

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: { 
            type: 'geofence', 
            name: geofenceName, 
            event: eventType 
          },
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null,
      });

      console.log('✅ Geofence notification sent');
    } catch (error) {
      console.error('❌ Error sending geofence notification:', error);
    }
  }

  async sendJourneyStartedNotification(tripName = 'viaggio') {
    if (!this.isInitialized || !this.permissionGranted) {
      console.log('⚠️ Notifications not available');
      return;
    }

    try {
      console.log('🔔 Sending journey started notification');

      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🚀 Viaggio Iniziato!',
          body: `Il tracciamento di "${tripName}" è iniziato. Buon viaggio!`,
          data: { type: 'journey_started', tripName },
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null,
      });

      console.log('✅ Journey started notification sent');
    } catch (error) {
      console.error('❌ Error sending journey notification:', error);
    }
  }

  async sendJourneyCompletedNotification(journeyData) {
    if (!this.isInitialized || !this.permissionGranted) {
      console.log('⚠️ Notifications not available');
      return;
    }

    try {
      const distance = journeyData.totalDistance 
        ? `${(journeyData.totalDistance / 1000).toFixed(1)} km`
        : 'distanza sconosciuta';

      console.log('🔔 Sending journey completed notification');

      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🎉 Viaggio Completato!',
          body: `Hai percorso ${distance}`,
          data: { type: 'journey_completed', journeyId: journeyData.id },
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null,
      });

      console.log('✅ Journey completed notification sent');
    } catch (error) {
      console.error('❌ Error sending journey completed notification:', error);
    }
  }

  async sendPhotoAddedNotification() {
    if (!this.isInitialized || !this.permissionGranted) {
      console.log('⚠️ Notifications not available');
      return;
    }

    try {
      console.log('🔔 Sending photo added notification');

      await Notifications.scheduleNotificationAsync({
        content: {
          title: '📸 Foto Salvata',
          body: 'La tua foto è stata aggiunta al viaggio!',
          data: { type: 'photo_added' },
          sound: true,
        },
        trigger: null,
      });

      console.log('✅ Photo added notification sent');
    } catch (error) {
      console.error('❌ Error sending photo notification:', error);
    }
  }

  async sendNoteAddedNotification() {
    if (!this.isInitialized || !this.permissionGranted) {
      console.log('⚠️ Notifications not available');
      return;
    }

    try {
      console.log('🔔 Sending note added notification');

      await Notifications.scheduleNotificationAsync({
        content: {
          title: '📝 Nota Salvata',
          body: 'La tua nota è stata aggiunta al viaggio!',
          data: { type: 'note_added' },
          sound: true,
        },
        trigger: null,
      });

      console.log('✅ Note added notification sent');
    } catch (error) {
      console.error('❌ Error sending note notification:', error);
    }
  }

  getStatus() {
    return {
      isInitialized: this.isInitialized,
      permissionGranted: this.permissionGranted,
    };
  }
}

export default new NotificationService();