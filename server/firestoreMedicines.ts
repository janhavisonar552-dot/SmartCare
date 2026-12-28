import { firestore } from './firebase';
import { MedicineItem, MedicineLog } from '../src/types';

export async function getMedicinesForPatient(
  patientId: string
): Promise<MedicineItem[]> {
  const snapshot = await firestore
    .collection('medicines')
    .where('patientId', '==', patientId)
    .get();

  return snapshot.docs.map(
    doc => ({ id: doc.id, ...doc.data() } as MedicineItem)
  );
}

export async function getMedicine(
  medicineId: string
): Promise<MedicineItem | null> {
  const doc = await firestore
    .collection('medicines')
    .doc(medicineId)
    .get();

  if (!doc.exists) {
    return null;
  }

  return {
    id: doc.id,
    ...doc.data()
  } as MedicineItem;
}

export async function createMedicine(
  medicine: MedicineItem
): Promise<MedicineItem> {
  await firestore
    .collection('medicines')
    .doc(medicine.id)
    .set(medicine);

  return medicine;
}

export async function updateMedicine(
  medicineId: string,
  updates: Partial<MedicineItem>
): Promise<MedicineItem | null> {
  const ref = firestore
    .collection('medicines')
    .doc(medicineId);

  const existing = await ref.get();

  if (!existing.exists) {
    return null;
  }

  await ref.set(updates, { merge: true });

  const updated = await ref.get();

  return {
    id: updated.id,
    ...updated.data()
  } as MedicineItem;
}

export async function deleteMedicine(
  medicineId: string
): Promise<void> {
  const medicineRef = firestore
    .collection('medicines')
    .doc(medicineId);

  const logsSnapshot = await firestore
    .collection('medicineLogs')
    .where('medicineId', '==', medicineId)
    .get();

  let batch = firestore.batch();
  let operations = 0;

  batch.delete(medicineRef);
  operations++;

  for (const log of logsSnapshot.docs) {
    batch.delete(log.ref);
    operations++;

    if (operations === 400) {
      await batch.commit();
      batch = firestore.batch();
      operations = 0;
    }
  }

  if (operations > 0) {
    await batch.commit();
  }
}

export async function getMedicineLogsForPatient(
  patientId: string,
  date?: string
): Promise<MedicineLog[]> {
  let query = firestore
    .collection('medicineLogs')
    .where('patientId', '==', patientId);

  if (date) {
    query = query.where('date', '==', date);
  }

  const snapshot = await query.get();

  return snapshot.docs.map(
    doc => ({ id: doc.id, ...doc.data() } as MedicineLog)
  );
}

export async function createMedicineLog(
  log: MedicineLog
): Promise<MedicineLog> {
  await firestore
    .collection('medicineLogs')
    .doc(log.id)
    .set(log);

  return log;
}

export async function updateMedicineLog(
  logId: string,
  updates: Partial<MedicineLog>
): Promise<MedicineLog | null> {
  const ref = firestore
    .collection('medicineLogs')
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
  } as MedicineLog;
}

export async function getMedicineLog(
  logId: string
): Promise<MedicineLog | null> {
  const doc = await firestore
    .collection('medicineLogs')
    .doc(logId)
    .get();

  if (!doc.exists) {
    return null;
  }

  return {
    id: doc.id,
    ...doc.data()
  } as MedicineLog;
}
