import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  type AvailabilityState,
  type Conversation,
  type ItemCondition,
  type Listing,
  type ListingCategory,
  normalizePickupSpot,
  type ReportReason,
  type StudentProfile,
  VALIDATION_LIMITS,
} from '../types';

export interface ListingInput {
  title: string;
  description: string;
  price: number;
  category: ListingCategory;
  condition: ItemCondition;
  availability: AvailabilityState;
  photos: string[];
  pickupSpot: string;
}

export async function uploadListingPhotos(
  files: File[],
  idToken: string,
): Promise<string[]> {
  if (files.length === 0) return [];
  if (files.length > VALIDATION_LIMITS.PHOTOS_MAX) {
    throw new Error(`You can upload up to ${VALIDATION_LIMITS.PHOTOS_MAX} photos per listing.`);
  }

  const formData = new FormData();
  for (const file of files) {
    formData.append('photos', file);
  }

  const res = await fetch('/api/uploads', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    body: formData,
  });

  const data = (await res.json().catch(() => ({}))) as { urls?: string[]; error?: string };
  if (!res.ok || !Array.isArray(data.urls)) {
    throw new Error(data.error || 'Failed to upload photos. Please try again.');
  }
  return data.urls;
}

function sanitizeListingInput(input: ListingInput): ListingInput {
  const title = input.title.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX);
  const description = input.description.trim().slice(0, VALIDATION_LIMITS.DESCRIPTION_MAX);
  const price = Math.round(Number(input.price));
  const photos = input.photos
    .map((u) => u.trim())
    .filter((u) => u.length > 0 && u.length <= 500)
    .slice(0, VALIDATION_LIMITS.PHOTOS_MAX);

  if (title.length < VALIDATION_LIMITS.TITLE_MIN) {
    throw new Error('Title must be at least 3 characters long.');
  }
  if (description.length < VALIDATION_LIMITS.DESCRIPTION_MIN) {
    throw new Error('Description must be at least 10 characters long.');
  }
  if (!Number.isFinite(price) || price < VALIDATION_LIMITS.PRICE_MIN || price > VALIDATION_LIMITS.PRICE_MAX) {
    throw new Error('Price must be between ₹0 and ₹5,00,000.');
  }
  if (photos.length < VALIDATION_LIMITS.PHOTOS_MIN) {
    throw new Error('Please upload at least 1 photo of your item.');
  }

  const pickupSpot = input.pickupSpot.trim().slice(0, VALIDATION_LIMITS.PICKUP_LABEL_MAX);
  if (pickupSpot.length < VALIDATION_LIMITS.PICKUP_LABEL_MIN) {
    throw new Error('Please enter a campus pickup location (e.g. MH-5, AB-1, Rock Plaza).');
  }

  return {
    ...input,
    title,
    description,
    price,
    photos,
    pickupSpot,
  };
}

export async function fetchAllListings(): Promise<Listing[]> {
  const path = 'listings';
  try {
    const q = query(
      collection(db, path),
      where('campusScope', '==', 'vitap'),
      limit(100),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data() as Omit<Listing, 'id'>;
      return {
        id: d.id,
        ...data,
        pickupSpot: normalizePickupSpot(data.pickupSpot),
      };
    });
    return items.sort((a, b) => {
      const aSec = a.createdAt?.seconds ?? 0;
      const bSec = b.createdAt?.seconds ?? 0;
      return bSec - aSec;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchListingById(listingId: string): Promise<Listing | null> {
  const path = `listings/${listingId}`;
  try {
    const snap = await getDoc(doc(db, 'listings', listingId));
    if (!snap.exists()) return null;
    const data = snap.data() as Omit<Listing, 'id'>;
    return {
      id: snap.id,
      ...data,
      pickupSpot: normalizePickupSpot(data.pickupSpot),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createListing(
  input: ListingInput,
  sellerProfile: StudentProfile,
): Promise<string> {
  const clean = sanitizeListingInput(input);
  const path = 'listings';
  try {
    const ref = await addDoc(collection(db, path), {
      title: clean.title,
      description: clean.description,
      price: clean.price,
      category: clean.category,
      condition: clean.condition,
      availability: clean.availability,
      photos: clean.photos,
      pickupSpot: clean.pickupSpot,
      sellerId: sellerProfile.uid,
      sellerName: sellerProfile.displayName,
      sellerHostel: sellerProfile.hostelBlock,
      sellerBatch: sellerProfile.batchYear,
      campusScope: 'vitap',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateListing(
  listingId: string,
  input: ListingInput,
  sellerProfile: StudentProfile,
): Promise<void> {
  const clean = sanitizeListingInput(input);
  const path = `listings/${listingId}`;
  try {
    await updateDoc(doc(db, 'listings', listingId), {
      title: clean.title,
      description: clean.description,
      price: clean.price,
      category: clean.category,
      condition: clean.condition,
      availability: clean.availability,
      photos: clean.photos,
      pickupSpot: clean.pickupSpot,
      sellerName: sellerProfile.displayName,
      sellerHostel: sellerProfile.hostelBlock,
      sellerBatch: sellerProfile.batchYear,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateListingAvailability(
  listingId: string,
  availability: AvailabilityState,
): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await updateDoc(doc(db, 'listings', listingId), {
      availability,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListing(listingId: string): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await deleteDoc(doc(db, 'listings', listingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function startOrOpenConversation(
  listing: Listing,
  buyerProfile: StudentProfile,
): Promise<Conversation> {
  if (listing.sellerId === buyerProfile.uid) {
    throw new Error('You cannot start a buyer conversation on your own listing.');
  }

  const conversationId = `${listing.id}__${buyerProfile.uid}`;
  const path = `conversations/${conversationId}`;
  const convRef = doc(db, 'conversations', conversationId);

  try {
    const existingSnap = await getDoc(convRef);
    if (existingSnap.exists()) {
      return {
        id: existingSnap.id,
        ...(existingSnap.data() as Omit<Conversation, 'id'>),
      };
    }

    await setDoc(convRef, {
      listingId: listing.id,
      listingTitle: listing.title.slice(0, VALIDATION_LIMITS.TITLE_MAX),
      listingPrice: listing.price,
      listingPhoto: (listing.photos[0] || '').slice(0, 500),
      listingAvailability: listing.availability,
      sellerId: listing.sellerId,
      sellerName: listing.sellerName,
      sellerHostel: listing.sellerHostel,
      buyerId: buyerProfile.uid,
      buyerName: buyerProfile.displayName,
      buyerHostel: buyerProfile.hostelBlock,
      participantIds: [buyerProfile.uid, listing.sellerId],
      lastMessageText: '',
      lastMessageSenderId: '',
      lastMessageAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });

    const createdSnap = await getDoc(convRef);
    return {
      id: createdSnap.id,
      ...(createdSnap.data() as Omit<Conversation, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendPrivateMessage(
  conversationId: string,
  senderId: string,
  rawText: string,
): Promise<void> {
  const text = rawText.trim().slice(0, VALIDATION_LIMITS.MESSAGE_MAX);
  if (text.length < VALIDATION_LIMITS.MESSAGE_MIN) {
    throw new Error('Message cannot be empty.');
  }

  const messagesPath = `conversations/${conversationId}/messages`;
  try {
    const batch = writeBatch(db);
    const newMsgRef = doc(collection(db, 'conversations', conversationId, 'messages'));
    batch.set(newMsgRef, {
      senderId,
      text,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'conversations', conversationId), {
      lastMessageText: text.slice(0, 1000),
      lastMessageSenderId: senderId,
      lastMessageAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, messagesPath);
  }
}

/**
 * Only the listing owner (sellerId) can delete a conversation.
 * Deletes all messages in the subcollection and the conversation document
 * so the conversation is permanently removed for both participants.
 */
export async function deleteConversationAsOwner(conversationId: string): Promise<void> {
  const convPath = `conversations/${conversationId}`;
  try {
    const messagesQuery = query(
      collection(db, 'conversations', conversationId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(450),
    );
    const msgSnap = await getDocs(messagesQuery);
    const batch = writeBatch(db);
    msgSnap.docs.forEach((msgDoc) => {
      batch.delete(msgDoc.ref);
    });
    batch.delete(doc(db, 'conversations', conversationId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, convPath);
  }
}

export async function submitSafetyReport(input: {
  reporterId: string;
  targetType: 'listing' | 'user';
  targetId: string;
  targetLabel: string;
  reason: ReportReason;
  details: string;
}): Promise<void> {
  const path = 'reports';
  try {
    await addDoc(collection(db, path), {
      reporterId: input.reporterId,
      targetType: input.targetType,
      targetId: input.targetId,
      targetLabel: input.targetLabel.trim().slice(0, 120),
      reason: input.reason,
      details: input.details.trim().slice(0, VALIDATION_LIMITS.REPORT_DETAILS_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
