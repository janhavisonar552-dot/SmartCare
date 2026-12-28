import { firestore } from './firebase';
import { MilestoneProgressItem } from '../src/types';

export async function getMilestoneProgressForPatient(
  patientId: string
): Promise<MilestoneProgressItem[]> {
  const snapshot = await firestore
    .collection('milestoneProgress')
    .where('patientId', '==', patientId)
    .get();

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as MilestoneProgressItem[];
}

export async function getMilestoneProgressItem(
  progressId: string
): Promise<MilestoneProgressItem | null> {
  const doc = await firestore
    .collection('milestoneProgress')
    .doc(progressId)
    .get();

  if (!doc.exists) {
    return null;
  }

  return {
    id: doc.id,
    ...doc.data()
  } as MilestoneProgressItem;
}

export async function getMilestoneProgressByMilestone(
  patientId: string,
  milestoneId: string
): Promise<MilestoneProgressItem | null> {
  const snapshot = await firestore
    .collection('milestoneProgress')
    .where('patientId', '==', patientId)
    .where('milestoneId', '==', milestoneId)
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  const doc = snapshot.docs[0];

  return {
    id: doc.id,
    ...doc.data()
  } as MilestoneProgressItem;
}

export async function createMilestoneProgress(
  progress: MilestoneProgressItem
): Promise<MilestoneProgressItem> {
  await firestore
    .collection('milestoneProgress')
    .doc(progress.id)
    .set(progress);

  return progress;
}

export async function updateMilestoneProgress(
  progressId: string,
  updates: Partial<MilestoneProgressItem>
): Promise<MilestoneProgressItem | null> {
  const ref = firestore
    .collection('milestoneProgress')
    .doc(progressId);

  const existing = await ref.get();

  if (!existing.exists) {
    return null;
  }

  await ref.set(updates, { merge: true });

  const updated = await ref.get();

  return {
    id: updated.id,
    ...updated.data()
  } as MilestoneProgressItem;
}