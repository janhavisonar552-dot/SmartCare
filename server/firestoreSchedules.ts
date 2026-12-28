import { firestore } from './firebase';
import {
  PatientProfile,
  VaccinationScheduleItem,
  VaccineRule
} from '../src/types';

import { getPatient } from './firestorePatients';

export function calculateScheduleForPatient(
  patient: PatientProfile,
  vaccineRules: VaccineRule[]
): VaccinationScheduleItem[] {
  const generated: VaccinationScheduleItem[] = [];

  const dob = new Date(patient.dob);
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  for (const rule of vaccineRules) {
    // Calculate expected date = DOB + recommendedAgeWeeks
    const expectedDateObj = new Date(dob);

    expectedDateObj.setDate(
      expectedDateObj.getDate() +
        Math.round(rule.recommendedAgeWeeks * 7)
    );

    const expectedDateStr = expectedDateObj
      .toISOString()
      .split('T')[0];

    let status:
      | 'COMPLETED'
      | 'DUE'
      | 'UPCOMING'
      | 'MISSED' = 'UPCOMING';

    let completedDate: string | undefined = undefined;
    let administeredCenter: string | undefined = undefined;
    let administeredDoctor: string | undefined = undefined;
    let batchNumber: string | undefined = undefined;

    const isPastExpected = expectedDateStr < todayStr;

    const isDueSoon =
      Math.abs(
        (expectedDateObj.getTime() - today.getTime()) /
          (1000 * 3600 * 24)
      ) <= 7;

    // Realistic completed seeds for Aarav
    if (patient.id === 'patient-aarav-1') {
      if (
        rule.vaccineCode === 'BCG' ||
        rule.vaccineCode === 'OPV-0' ||
        rule.vaccineCode === 'HepB-0'
      ) {
        status = 'COMPLETED';
        completedDate = '2026-02-15';
        administeredCenter =
          'District Sub-District Hospital, Pune';
        administeredDoctor = 'Dr. Meena Deshmukh';
        batchNumber = 'SII-BCG-9022';
      } else if (
        rule.vaccineCode === 'Penta-1' ||
        rule.vaccineCode === 'OPV-1' ||
        rule.vaccineCode === 'Rota-1' ||
        rule.vaccineCode === 'fIPV-1' ||
        rule.vaccineCode === 'PCV-1'
      ) {
        status = 'COMPLETED';
        completedDate = '2026-03-30';
        administeredCenter = 'PHC Kothrud, Pune';
        administeredDoctor = 'Staff Nurse Sunita G.';
        batchNumber = 'PENTA-PUN-7741';
      } else {
        if (isPastExpected) {
          status = 'MISSED';
        } else if (isDueSoon) {
          status = 'DUE';
        } else {
          status = 'UPCOMING';
        }
      }
    } else if (patient.id === 'patient-ananya-1') {
      // 5-year-old child: early infant & toddler
      // vaccines completed, due for 5-Year DPT-B2
      if (rule.vaccineCode === 'DPT-B2') {
        status = 'DUE';
      } else if (rule.recommendedAgeWeeks < 260) {
        status = 'COMPLETED';
        completedDate = expectedDateStr;
        administeredCenter = 'PHC Bandra West, Mumbai';
        administeredDoctor = 'Dr. A. Verma';
        batchNumber = 'DPT-MUM-8812';
      } else {
        status = 'UPCOMING';
      }
    } else {
      // Default rule for new patient
      if (isPastExpected) {
        status = 'MISSED';
      } else if (isDueSoon) {
        status = 'DUE';
      } else {
        status = 'UPCOMING';
      }
    }

    const item: VaccinationScheduleItem = {
      id: `sched-${patient.id}-${rule.id}`,
      patientId: patient.id,
      vaccineRuleId: rule.id,
      vaccineName: rule.vaccineName,
      vaccineCode: rule.vaccineCode,
      doseNumber: rule.doseNumber,
      diseaseTarget: rule.diseaseTarget,
      recommendedAgeText: rule.recommendedAgeText,
      expectedDate: expectedDateStr,
      status,
      completedDate,
      administeredCenter,
      administeredDoctor,
      batchNumber,
      isNationalSchedule: rule.isNationalSchedule,
      catchUpGuidance: rule.catchUpRules
    };

    generated.push(item);
  }

  return generated;
}

export async function generateAndSaveSchedulesForPatient(
  patientId: string
): Promise<VaccinationScheduleItem[]> {
  const patient = await getPatient(patientId);

  if (!patient) {
    return [];
  }

  const rulesSnapshot = await firestore
    .collection('vaccineRules')
    .get();

  const vaccineRules = rulesSnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as VaccineRule[];

  const schedules = calculateScheduleForPatient(
    patient,
    vaccineRules
  );

  const batch = firestore.batch();

  for (const schedule of schedules) {
    const ref = firestore
      .collection('schedules')
      .doc(schedule.id);

    batch.set(ref, schedule, { merge: true });
  }

  if (schedules.length > 0) {
    await batch.commit();
  }

  return schedules;
}

export async function getSchedulesForPatient(
  patientId: string
): Promise<VaccinationScheduleItem[]> {
  const snapshot = await firestore
    .collection('schedules')
    .where('patientId', '==', patientId)
    .get();

  return snapshot.docs
    .map(doc => ({
      id: doc.id,
      ...doc.data()
    }) as VaccinationScheduleItem)
    .sort(
      (a, b) =>
        new Date(a.expectedDate).getTime() -
        new Date(b.expectedDate).getTime()
    );
}

export async function getSchedule(
  scheduleId: string
): Promise<VaccinationScheduleItem | null> {
  const doc = await firestore
    .collection('schedules')
    .doc(scheduleId)
    .get();

  if (!doc.exists) {
    return null;
  }

  return {
    id: doc.id,
    ...doc.data()
  } as VaccinationScheduleItem;
}

export async function updateSchedule(
  scheduleId: string,
  updates: Partial<VaccinationScheduleItem>
): Promise<VaccinationScheduleItem | null> {
  const ref = firestore
    .collection('schedules')
    .doc(scheduleId);

  const existing = await ref.get();

  if (!existing.exists) {
    return null;
  }

  await ref.set(updates, {
    merge: true
  });

  const updated = await ref.get();

  return {
    id: updated.id,
    ...updated.data()
  } as VaccinationScheduleItem;
}