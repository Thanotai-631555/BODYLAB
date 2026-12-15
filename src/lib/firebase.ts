import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// Pass firestoreDatabaseId explicitly — never rely on (default).
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface SafeFirestoreError {
  code: string;
  operationType: OperationType;
  message: string;
}

const SAFE_ERROR_CODES = new Set([
  'permission-denied',
  'unauthenticated',
  'unavailable',
  'deadline-exceeded',
  'not-found',
  'already-exists',
  'resource-exhausted',
  'failed-precondition',
  'aborted',
  'cancelled',
  'invalid-argument',
  'internal',
  'data-loss',
  'unknown',
]);

function extractSafeErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const rawCode = String((error as { code?: unknown }).code ?? '').toLowerCase();
    const normalized = rawCode.replace(/^firestore\//, '');
    if (SAFE_ERROR_CODES.has(normalized)) {
      return normalized;
    }
  }
  return 'unknown';
}

function getSafeMessage(code: string): string {
  switch (code) {
    case 'permission-denied':
      return 'Access was denied by database security rules.';
    case 'unauthenticated':
      return 'Authentication is required for this operation.';
    case 'unavailable':
    case 'deadline-exceeded':
      return 'Database service is temporarily unavailable.';
    case 'resource-exhausted':
      return 'Database request limit has been reached.';
    case 'not-found':
      return 'Requested record was not found.';
    default:
      return 'A database operation failed.';
  }
}

function redactPath(path: string | null): string | null {
  if (!path) return null;
  if (/^users\/[^/]+\/profiles\/[^/]+$/.test(path)) return 'users/{uid}/profiles/{profileId}';
  if (/^users\/[^/]+\/profiles$/.test(path)) return 'users/{uid}/profiles';
  if (/^shared_patterns\/[^/]+$/.test(path)) return 'shared_patterns/{shareId}';
  if (/^submissions\/[^/]+$/.test(path)) return 'submissions/{submissionId}';
  if (path.startsWith('users/')) return 'users/{uid}';
  return path.split('/')[0] ?? null;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null = null
): SafeFirestoreError {
  const code = extractSafeErrorCode(error);
  const safeError: SafeFirestoreError = {
    code,
    operationType,
    message: getSafeMessage(code),
  };

  if (import.meta.env.DEV) {
    console.warn('Firestore operation failed:', {
      operationType,
      code,
      path: redactPath(path),
    });
  }

  return safeError;
}

let connectionChecked = false;

export async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
