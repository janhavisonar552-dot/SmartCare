import { firestore } from './firebase';
import { GrowthLog } from '../src/types';

export async function getGrowthLogsForPatient(
  patientId: string
): Promise<GrowthLog[]> {
  const snapshot = await firestore
    .collection('growthLogs')
    .where('patientId', '==', patientId)
    .get();

  return snapshot.docs
    .map(doc => ({ id: doc.id, ...doc.data() } as GrowthLog))
    .sort(
      (a, b) =>
        new Date(a.recordedDate).getTime() -
        new Date(b.recordedDate).getTime()
    );
}

export async function getGrowthLog(
  logId: string
): Promise<GrowthLog | null> {
  const doc = await firestore
    .collection('growthLogs')
    .doc(logId)
    .get();

  if (!doc.exists) {
    return null;
  }

  return {
    id: doc.id,
    ...doc.data()
  } as GrowthLog;
}

export async function createGrowthLog(
  log: GrowthLog
): Promise<GrowthLog> {
  await firestore
    .collection('growthLogs')
    .doc(log.id)
    .set(log);

  return log;
}

export async function updateGrowthLog(
  logId: string,
  updates: Partial<GrowthLog>
): Promise<GrowthLog | null> {
  const ref = firestore
    .collection('growthLogs')
    .doc(logId);

  const existing = await ref.get();

  if (!existing.exists) {
    return null;
  }

  await ref.set(updates, { merge: true });

  const updated = await ref.get();

  return {
    id: updated.id,
    ...updated.data()
  } as GrowthLog;
}

export async function deleteGrowthLog(
  logId: string
): Promise<void> {
  await firestore
    .collection('growthLogs')
    .doc(logId)
    .delete();
}