import { SUBCOLLECTION_HISTORY } from '../constants';
import type { HistoryEntry } from '../types';
import { getDb, handleFirestoreError, OperationType } from './firebase';

export interface EditWithHistoryInput<T extends Record<string, unknown>> {
  collectionPath: string;
  id: string;
  ownerId: string;
  editorUid: string;
  before: T;
  changes: Partial<T>;
  revisionFrom?: number;
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  return false;
}

/**
 * Atomically updates only changed fields on the target document and writes
 * an immutable history entry containing `before`, `after`, and `changedFields`.
 * Uses writeBatch so edits also succeed offline.
 */
export async function editWithHistory<T extends Record<string, unknown>>(
  input: EditWithHistoryInput<T>,
): Promise<boolean> {
  const { collectionPath, id, ownerId, editorUid, before, changes, revisionFrom } = input;

  const { collection, deleteField, doc, increment, serverTimestamp, writeBatch } = await import(
    'firebase/firestore'
  );
  const db = await getDb();

  const changedFields: string[] = [];
  const updatePayload: Record<string, unknown> = {};
  const beforeSubset: Record<string, unknown> = {};
  const afterSubset: Record<string, unknown> = {};

  for (const [key, nextValue] of Object.entries(changes)) {
    if (nextValue === undefined) continue;
    const prevValue = before[key];
    if (!valuesEqual(prevValue, nextValue)) {
      changedFields.push(key);
      updatePayload[key] = nextValue === null ? deleteField() : nextValue;
      beforeSubset[key] = prevValue ?? null;
      afterSubset[key] = nextValue;
    }
  }

  if (changedFields.length === 0) {
    return false;
  }

  const targetRef = doc(db, collectionPath, id);
  const historyCollectionRef = collection(db, collectionPath, id, SUBCOLLECTION_HISTORY);
  const historyRef = doc(historyCollectionRef);

  const batch = writeBatch(db);

  const docUpdate: Record<string, unknown> = {
    ...updatePayload,
    updatedAt: serverTimestamp(),
  };

  if (typeof revisionFrom === 'number') {
    docUpdate.revision = increment(1);
  }

  batch.update(targetRef, docUpdate);
  batch.set(historyRef, {
    ownerId,
    editorUid,
    editedAt: serverTimestamp(),
    revisionFrom: revisionFrom ?? 0,
    before: beforeSubset,
    after: afterSubset,
    changedFields,
  });

  try {
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${collectionPath}/${id}`);
  }
}

export async function fetchHistory(
  collectionPath: string,
  docId: string,
  ownerId: string,
): Promise<HistoryEntry[]> {
  const historyPath = `${collectionPath}/${docId}/${SUBCOLLECTION_HISTORY}`;
  try {
    const { collection, getDocs, limit, query, Timestamp, where } = await import(
      'firebase/firestore'
    );
    const db = await getDb();

    const q = query(
      collection(db, historyPath),
      where('ownerId', '==', ownerId),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data({ serverTimestamps: 'estimate' });
        const editedAtRaw = data.editedAt;
        const editedAt =
          editedAtRaw instanceof Timestamp
            ? editedAtRaw.toDate()
            : editedAtRaw instanceof Date
              ? editedAtRaw
              : new Date();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? ownerId),
          editorUid: String(data.editorUid ?? ''),
          editedAt,
          revisionFrom: typeof data.revisionFrom === 'number' ? data.revisionFrom : 0,
          before: (data.before as Record<string, unknown>) ?? {},
          after: (data.after as Record<string, unknown>) ?? {},
          changedFields: Array.isArray(data.changedFields)
            ? data.changedFields.map((f) => String(f))
            : [],
        };
      })
      .sort((a, b) => b.editedAt.getTime() - a.editedAt.getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, historyPath);
  }
}
