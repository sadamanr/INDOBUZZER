/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification Matrix)
 * Covers all 12 adversarial payloads defined in security_spec.md against firestore.rules.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: AdversarialCase[] = [
  { id: 1, name: 'Unauthenticated access', path: 'users/uid1/orders/ord_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email creating profile', path: 'users/uid1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-tenant list orders', path: 'users/uid1/orders', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Identity spoofing on order create', path: 'users/uid1/orders/ord_23501', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow admin field injection', path: 'users/uid1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Ghost field mutation on order update', path: 'users/uid1/orders/ord_23501', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Resource poisoning via oversized ID', path: 'users/uid1/orders/' + 'a'.repeat(200), operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'String boundary violation on link', path: 'users/uid1/orders/ord_23501', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client-forged createdAt timestamp', path: 'users/uid1/orders/ord_23501', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Terminal status reversal after Completed', path: 'users/uid1/orders/ord_23501', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphaned subcollection write without parent user', path: 'users/uid1/orders/ord_23501', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Invalid status enum injection', path: 'users/uid1/orders/ord_23501', operation: 'update', expected: 'PERMISSION_DENIED' },
];
