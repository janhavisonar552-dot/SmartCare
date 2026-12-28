import { firestore } from './firebase';
import { NotificationLog, NotificationPreferences } from '../src/types';

export async function getNotificationPreferences(
  userId: string
): Promise<NotificationPreferences> {
  const doc = await firestore
    .collection('notificationPreferences')
    .doc(userId)
    .get();

  if (doc.exists) {
    return {
      ...doc.data(),
      userId
    } as NotificationPreferences;
  }

  return {
    userId,
    smsEnabled: true,
    whatsappEnabled: true,
    emailEnabled: true,
    voiceEnabled: false,
    inAppEnabled: true,
    reminderIntervalsDays: [10, 7, 5, 1],
    preferredLanguage: 'en'
  };
}

export async function saveNotificationPreferences(
  userId: string,
  updates: Partial<NotificationPreferences>
): Promise<NotificationPreferences> {
  const ref = firestore
    .collection('notificationPreferences')
    .doc(userId);

  await ref.set(
    {
      ...updates,
      userId
    },
    { merge: true }
  );

  const updated = await ref.get();

  return {
    ...updated.data(),
    userId
  } as NotificationPreferences;
}

export async function getNotificationLogs(
  userId: string
): Promise<NotificationLog[]> {
  const snapshot = await firestore
    .collection('notificationLogs')
    .where('userId', '==', userId)
    .get();

  return snapshot.docs
    .map(
      doc =>
        ({
          id: doc.id,
          ...doc.data()
        } as NotificationLog)
    )
    .sort(
      (a, b) =>
        new Date(b.scheduledFor).getTime() -
        new Date(a.scheduledFor).getTime()
    );
}

export async function createNotificationLog(
  log: NotificationLog
): Promise<NotificationLog> {
  await firestore
    .collection('notificationLogs')
    .doc(log.id)
    .set(log);

  return log;
}
