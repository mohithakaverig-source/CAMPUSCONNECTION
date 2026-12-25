import type {
  CampusBuilding,
  DropoffDesk,
  ItemCategory,
  LostFoundItem,
  MatchSuggestion,
} from '../types/campus';

export const HERO_STUDENT_IMAGE =
  '/src/assets/images/hero_campus_student_1798134548816.jpg';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Electronics & Laptops',
  'Water Bottles',
  'Keys & Campus IDs',
  'Audio & Headphones',
  'Bags & Backpacks',
  'Apparel & Accessories',
  'Books & Notebooks',
  'Eyewear & Watches',
];

export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  'Science Library',
  'Student Union',
  'Recreation Center',
  'Engineering Hall',
  'Humanities Annex',
  'Commons Dining Hall',
  'North Quad Dorms',
  'Performing Arts Center',
];

export const DROPOFF_DESKS: DropoffDesk[] = [
  'Student Union · Main Lobby',
  'Science Library · 1st Floor',
  'Science Library · 2nd Floor Circulation',
  'Campus Safety · North Gate',
  'Recreation Center · Front Desk',
  'Still with finder (campus handoff)',
];

// Blueprint-synced field limits (aligned with firebase-blueprint.json & firestore.rules)
export const FIELD_LIMITS = {
  nameMax: 80,
  emailMax: 120,
  studentIdMax: 32,
  departmentMax: 80,
  yearMax: 32,
  itemNameMin: 2,
  itemNameMax: 120,
  locationMin: 2,
  locationMax: 200,
  locationDetailMax: 120,
  summaryMax: 160,
  descriptionMin: 5,
  descriptionMax: 1500,
  verificationQuestionMax: 300,
  messageMin: 5,
  messageMax: 1000,
  brandOrColorMax: 80,
  pickupWindowMax: 120,
  deskNoteMax: 300,
  maxImageBytes: 4 * 1024 * 1024,
} as const;

export function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return 'Just now';
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

export function getSmartMatches(
  target: LostFoundItem,
  allItems: LostFoundItem[],
): MatchSuggestion[] {
  const oppositeType = target.itemType === 'lost' ? 'found' : 'lost';

  const targetTokens = new Set(
    `${target.itemName} ${target.description} ${target.brandOrColor ?? ''} ${target.location}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2),
  );

  const suggestions: MatchSuggestion[] = [];

  for (const candidate of allItems) {
    if (
      candidate.itemId === target.itemId ||
      candidate.itemType !== oppositeType ||
      candidate.status === 'returned'
    ) {
      continue;
    }

    let score = 0;
    const reasons: string[] = [];

    if (candidate.category === target.category) {
      score += 45;
      reasons.push(`Same category (${candidate.category})`);
    }
    if (candidate.building === target.building) {
      score += 30;
      reasons.push(`Same building (${candidate.building})`);
    }

    const candidateTokens = `${candidate.itemName} ${candidate.description} ${candidate.brandOrColor ?? ''} ${candidate.location}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2);

    const overlap = Array.from(
      new Set(candidateTokens.filter((t) => targetTokens.has(t))),
    );
    if (overlap.length > 0) {
      score += Math.min(20, overlap.length * 8);
      reasons.push(`Matching keywords: ${overlap.slice(0, 3).join(', ')}`);
    }

    const dayDiff =
      Math.abs(
        new Date(target.reportDate).getTime() -
          new Date(candidate.reportDate).getTime(),
      ) /
      (1000 * 60 * 60 * 24);
    if (dayDiff <= 1) {
      score += 5;
      reasons.push('Reported within 24 hours');
    }

    if (score >= 45) {
      suggestions.push({
        item: candidate,
        score: Math.min(99, score),
        reasons,
      });
    }
  }

  return suggestions.sort((a, b) => b.score - a.score).slice(0, 3);
}
