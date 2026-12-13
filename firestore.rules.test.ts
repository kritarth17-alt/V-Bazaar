/**
 * Payload-First Security Test Specification for VIT-AP Campus Marketplace.
 * Documents the 12 adversarial ("Dirty Dozen") test cases verified against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: {
    uid: string;
    email: string;
    emailVerified: boolean;
  };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_SECURITY_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Non-VIT-AP domain listing read',
    actor: { uid: 'u_ext', email: 'outsider@gmail.com', emailVerified: true },
    operation: 'list',
    path: '/listings',
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isVitapVerified() exact @vitapstudent.ac.in regex',
  },
  {
    id: 2,
    name: 'Unverified VIT-AP email access attempt',
    actor: { uid: 'u_unv', email: 'ananya@vitapstudent.ac.in', emailVerified: false },
    operation: 'get',
    path: '/listings/item_1',
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Cross-user PII read on /accounts/{uid}',
    actor: { uid: 'u_b', email: 'b@vitapstudent.ac.in', emailVerified: true },
    operation: 'get',
    path: '/accounts/u_a',
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'uid == request.auth.uid on /accounts/{uid}',
  },
  {
    id: 4,
    name: 'Blanket list scrape on /profiles',
    actor: { uid: 'u_a', email: 'a@vitapstudent.ac.in', emailVerified: true },
    operation: 'list',
    path: '/profiles',
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list: if false on /profiles/{uid}',
  },
  {
    id: 5,
    name: 'Shadow field injection on listing create',
    actor: { uid: 'u_a', email: 'a@vitapstudent.ac.in', emailVerified: true },
    operation: 'create',
    path: '/listings/item_shadow',
    payload: { title: 'Casio FX-991EX', isFeatured: true },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'data.keys().hasOnly(...) strict allowlist in isValidListingData',
  },
  {
    id: 6,
    name: 'Seller identity spoofing on listing create',
    actor: { uid: 'u_b', email: 'b@vitapstudent.ac.in', emailVerified: true },
    operation: 'create',
    path: '/listings/item_spoof',
    payload: { sellerId: 'u_a', title: 'Spoofed Item' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'data.sellerId == request.auth.uid',
  },
  {
    id: 7,
    name: 'Non-owner editing another student listing',
    actor: { uid: 'u_b', email: 'b@vitapstudent.ac.in', emailVerified: true },
    operation: 'update',
    path: '/listings/item_owned_by_a',
    payload: { availability: 'sold' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().sellerId == request.auth.uid',
  },
  {
    id: 8,
    name: 'Value poisoning on listing price/title update',
    actor: { uid: 'u_a', email: 'a@vitapstudent.ac.in', emailVerified: true },
    operation: 'update',
    path: '/listings/item_owned_by_a',
    payload: { price: -999 },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidListingData(incoming()) price >= 0 && price <= 500000',
  },
  {
    id: 9,
    name: 'Third-party student eavesdropping private conversation messages',
    actor: { uid: 'u_c', email: 'c@vitapstudent.ac.in', emailVerified: true },
    operation: 'list',
    path: '/conversations/item_1__u_a/messages',
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'Master Gate isConversationParticipant(conversationId)',
  },
  {
    id: 10,
    name: 'Buyer attempting to delete listing owner conversation',
    actor: { uid: 'u_a', email: 'a@vitapstudent.ac.in', emailVerified: true },
    operation: 'delete',
    path: '/conversations/item_1__u_a',
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().sellerId == request.auth.uid on delete',
  },
  {
    id: 11,
    name: 'Participant attempting to alter historical chat message',
    actor: { uid: 'u_a', email: 'a@vitapstudent.ac.in', emailVerified: true },
    operation: 'update',
    path: '/conversations/item_1__u_a/messages/msg_1',
    payload: { text: 'Edited history' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow update: if false on /messages/{messageId}',
  },
  {
    id: 12,
    name: 'Reading or listing safety reports submitted by others',
    actor: { uid: 'u_a', email: 'a@vitapstudent.ac.in', emailVerified: true },
    operation: 'list',
    path: '/reports',
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow get, list, update, delete: if false on /reports/{reportId}',
  },
];
