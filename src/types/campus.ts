export type ItemType = 'lost' | 'found';

export type ItemStatus = 'active' | 'claimed' | 'returned';

export type ItemCategory =
  | 'Electronics & Laptops'
  | 'Water Bottles'
  | 'Keys & Campus IDs'
  | 'Audio & Headphones'
  | 'Bags & Backpacks'
  | 'Apparel & Accessories'
  | 'Books & Notebooks'
  | 'Eyewear & Watches';

export type CampusBuilding =
  | 'Science Library'
  | 'Student Union'
  | 'Recreation Center'
  | 'Engineering Hall'
  | 'Humanities Annex'
  | 'Commons Dining Hall'
  | 'North Quad Dorms'
  | 'Performing Arts Center';

export type DropoffDesk =
  | 'Student Union · Main Lobby'
  | 'Science Library · 1st Floor'
  | 'Science Library · 2nd Floor Circulation'
  | 'Campus Safety · North Gate'
  | 'Recreation Center · Front Desk'
  | 'Still with finder (campus handoff)';

export type RouteView =
  | 'home'
  | 'search'
  | 'report-lost'
  | 'report-found'
  | 'edit-item'
  | 'item-details'
  | 'dashboard'
  | 'auth';

/** Matches /items/{itemId} exact schema */
export interface LostFoundItem {
  itemId: string;
  userId: string;
  itemName: string;
  category: ItemCategory;
  description: string;
  location: string;
  reportDate: string; // YYYY-MM-DD
  itemType: ItemType;
  imageUrl: string;
  status: ItemStatus;
  createdAt: string; // Derived ISO string from Firestore Timestamp
  updatedAt: string;
  caseCode: string;
  reporterName: string;
  building: CampusBuilding;
  locationDetail: string;
  summary: string;
  imageStoragePath?: string;
  dropoffDesk?: DropoffDesk;
  verificationQuestion: string;
  brandOrColor?: string;
}

/** Matches /claims/{claimId} exact schema */
export interface ClaimRequest {
  claimId: string;
  itemId: string;
  ownerId: string;
  requesterId: string;
  message: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
  updatedAt: string;
  itemCaseCode?: string;
  itemName?: string;
  requesterName?: string;
  requesterEmail?: string;
  studentId?: string;
  pickupWindow?: string;
  deskNote?: string;
}

/** Matches /users/{userId} exact schema */
export interface StudentUser {
  uid: string;
  name: string;
  email: string;
  createdAt?: string;
  emailVerified: boolean;
  studentId: string;
  department: string;
  year: string;
}

export interface MatchSuggestion {
  item: LostFoundItem;
  score: number;
  reasons: string[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning';
}
