import { firestore } from './firebase';

export async function getCollection<T = any>(
  collectionName: string
): Promise<T[]> {
  const snapshot = await firestore.collection(collectionName).get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as T[];
}

export async function getDocument<T = any>(
  collectionName: string,
  documentId: string
): Promise<T | null> {
  const snapshot = await firestore
    .collection(collectionName)
    .doc(documentId)
    .get();

  if (!snapshot.exists) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as T;
}

export async function setDocument(
  collectionName: string,
  documentId: string,
  data: Record<string, any>
): Promise<void> {
  await firestore
    .collection(collectionName)
    .doc(documentId)
    .set(data, { merge: true });
}

export async function deleteDocument(
  collectionName: string,
  documentId: string
): Promise<void> {
  await firestore
    .collection(collectionName)
    .doc(documentId)
    .delete();
}
