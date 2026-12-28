import { firestore } from './firebase';
import { PatientProfile } from '../src/types';

export async function getPatientsForUser(
  userId: string
): Promise<PatientProfile[]> {
  const snapshot = await firestore
    .collection('patients')
    .where('userId', '==', userId)
    .get();

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as PatientProfile[];
}


export async function getPatient(
  patientId: string
): Promise<PatientProfile | null> {
  const doc = await firestore
    .collection('patients')
    .doc(patientId)
    .get();

  if (!doc.exists) {
    return null;
  }

  return {
    id: doc.id,
    ...doc.data()
  } as PatientProfile;
}


export async function createPatient(
  patient: PatientProfile
): Promise<PatientProfile> {
  await firestore
    .collection('patients')
    .doc(patient.id)
    .set(patient);

  return patient;
}


export async function updatePatient(
  patientId: string,
  updates: Partial<PatientProfile>
): Promise<PatientProfile | null> {
  const ref = firestore
    .collection('patients')
    .doc(patientId);

  const existing = await ref.get();

  if (!existing.exists) {
    return null;
  }

  await ref.set(updates, { merge: true });

  const updated = await ref.get();

  return {
    id: updated.id,
    ...updated.data()
  } as PatientProfile;
}


export async function deletePatient(
  patientId: string
): Promise<void> {
  const batch = firestore.batch();

  // Delete patient
  const patientRef = firestore
    .collection('patients')
    .doc(patientId);

  batch.delete(patientRef);

  // Delete vaccination schedules belonging to patient
  const schedules = await firestore
    .collection('schedules')
    .where('patientId', '==', patientId)
    .get();

  for (const doc of schedules.docs) {
    batch.delete(doc.ref);
  }

  // Delete medicines belonging to patient
  const medicines = await firestore
    .collection('medicines')
    .where('patientId', '==', patientId)
    .get();

  for (const doc of medicines.docs) {
    batch.delete(doc.ref);
  }

  // Delete medicine logs belonging to patient
  const medicineLogs = await firestore
    .collection('medicineLogs')
    .where('patientId', '==', patientId)
    .get();

  for (const doc of medicineLogs.docs) {
    batch.delete(doc.ref);
  }

  await batch.commit();
}