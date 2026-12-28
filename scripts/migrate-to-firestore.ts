import { firestore } from '../server/firebase';
import { db } from '../server/db';

type RecordData = Record<string, any>;

function cleanData(value: any): any {
  if (value === undefined) {
    return undefined;
  }

  if (value instanceof Date) {
    return value;
  }

  if (Array.isArray(value)) {
    return value
      .map(cleanData)
      .filter((item) => item !== undefined);
  }

  if (value !== null && typeof value === 'object') {
    const result: RecordData = {};

    for (const [key, item] of Object.entries(value)) {
      const cleaned = cleanData(item);

      if (cleaned !== undefined) {
        result[key] = cleaned;
      }
    }

    return result;
  }

  return value;
}

async function migrateCollection(
  collectionName: string,
  records: any[]
): Promise<number> {
  if (!records || records.length === 0) {
    console.log(`⚪ ${collectionName}: no records`);
    return 0;
  }

  let migrated = 0;

  for (let i = 0; i < records.length; i += 400) {
    const chunk = records.slice(i, i + 400);
    const batch = firestore.batch();

    for (const record of chunk) {
      const cleaned = cleanData(record) as RecordData;

      const documentId =
        cleaned.id ||
        `${collectionName}-${Date.now()}-${migrated}`;

      const ref = firestore
        .collection(collectionName)
        .doc(String(documentId));

      batch.set(ref, cleaned, { merge: true });

      migrated++;
    }

    await batch.commit();
  }

  console.log(`✅ ${collectionName}: ${migrated} records`);
  return migrated;
}

async function migratePreferences(): Promise<number> {
  const entries = Object.entries(db.preferences || {});

  if (entries.length === 0) {
    console.log('⚪ notificationPreferences: no records');
    return 0;
  }

  let migrated = 0;

  for (let i = 0; i < entries.length; i += 400) {
    const chunk = entries.slice(i, i + 400);
    const batch = firestore.batch();

    for (const [userId, preferences] of chunk) {
      const ref = firestore
        .collection('notificationPreferences')
        .doc(String(userId));

      batch.set(
        ref,
        cleanData({
          userId,
          ...preferences,
        }),
        { merge: true }
      );

      migrated++;
    }

    await batch.commit();
  }

  console.log(`✅ notificationPreferences: ${migrated} records`);
  return migrated;
}

async function main() {
  console.log('');
  console.log('==============================================');
  console.log(' SmartCare Firestore Data Migration');
  console.log('==============================================');
  console.log('');
  console.log('Firebase project: smartcare-6971a');
  console.log('Firestore database: (default)');
  console.log('');

  const results = {
    users: await migrateCollection('users', db.users),
    patients: await migrateCollection('patients', db.patients),
    vaccineRules: await migrateCollection('vaccineRules', db.vaccineRules),
    schedules: await migrateCollection('schedules', db.scheduleItems),
    medicines: await migrateCollection('medicines', db.medicines),
    medicineLogs: await migrateCollection('medicineLogs', db.medicineLogs),
    notificationLogs: await migrateCollection(
      'notificationLogs',
      db.notificationLogs
    ),
    centers: await migrateCollection('centers', db.centers),
    areaRequirements: await migrateCollection(
      'areaRequirements',
      db.areaRequirements
    ),
    knowledgeDocs: await migrateCollection(
      'knowledgeDocs',
      db.knowledgeDocs
    ),
    growthLogs: await migrateCollection(
      'growthLogs',
      db.growthLogs
    ),
    milestoneProgress: await migrateCollection(
      'milestoneProgress',
      db.milestoneProgress
    ),
    notificationPreferences: await migratePreferences(),
  };

  await firestore
    .collection('_system')
    .doc('migration')
    .set({
      completed: true,
      project: 'smartcare-6971a',
      database: '(default)',
      migratedAt: new Date().toISOString(),
      counts: results,
    });

  console.log('');
  console.log('==============================================');
  console.log(' MIGRATION COMPLETED SUCCESSFULLY');
  console.log('==============================================');
  console.log('');
  console.log(results);
  console.log('');
  console.log(
    'Open Firebase Console → Firestore Database → Data'
  );
  console.log('');
}

main().catch((error) => {
  console.error('');
  console.error('❌ FIRESTORE MIGRATION FAILED');
  console.error('');
  console.error(error);
  process.exit(1);
});
