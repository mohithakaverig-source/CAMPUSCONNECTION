import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  formatRelativeTime,
  getSmartMatches,
} from '../data/seedData';
import { formatFirebaseUserMessage } from '../firebase/errors';
import type { NewClaimPayload } from '../hooks/useCampusStore';
import type {
  ClaimRequest,
  LostFoundItem,
  RouteView,
  StudentUser,
} from '../types/campus';
import { ITEM_TYPE_STYLE_MAP, STATUS_STYLE_MAP } from '../components/ItemCard';
import { ItemMedia } from '../components/ItemMedia';

interface ItemDetailsViewProps {
  item: LostFoundItem | undefined;
  loadingItems?: boolean;
  allItems: LostFoundItem[];
  claims: ClaimRequest[];
  currentUser: StudentUser | null;
  onBack: () => void;
  onSelectItem: (itemId: string) => void;
  onEditItem: (itemId: string) => void;
  onDeleteItem: (itemId: string) => Promise<void>;
  onSubmitClaim: (payload: NewClaimPayload) => Promise<ClaimRequest>;
  onNavigate: (view: RouteView) => void;
}

export function ItemDetailsView({
  item,
  loadingItems = false,
  allItems,
  claims,
  currentUser,
  onBack,
  onSelectItem,
  onEditItem,
  onDeleteItem,
  onSubmitClaim,
  onNavigate,
}: ItemDetailsViewProps) {
  const [claimOpen, setClaimOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [requesterName, setRequesterName] = useState(currentUser?.name ?? '');
  const [requesterEmail, setRequesterEmail] = useState(currentUser?.email ?? '');
  const [studentId, setStudentId] = useState(currentUser?.studentId ?? '');
  const [message, setMessage] = useState('');
  const [pickupWindow, setPickupWindow] = useState('Tomorrow, 10:00 AM – 12:00 PM');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [claimSubmitted, setClaimSubmitted] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setRequesterName((prev) => prev || currentUser.name);
    setRequesterEmail((prev) => prev || currentUser.email);
    setStudentId((prev) => prev || currentUser.studentId);
  }, [currentUser]);

  if (!item) {
    if (loadingItems) {
      return (
        <section className="max-w-3xl mx-auto px-gutter-md sm:px-page-margin py-section flex items-center justify-center gap-2 text-light-on-surface-variant font-body text-[14px]">
          <Loader2 className="w-5 h-5 animate-spin text-light-secondary" aria-hidden="true" />
          <span>Loading item details from Cloud Firestore...</span>
        </section>
      );
    }
    return (
      <section className="max-w-3xl mx-auto px-gutter-md sm:px-page-margin py-section text-center">
        <h1 className="font-headline text-[24px] font-bold text-light-primary">
          Item not found
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant mt-2">
          This listing may have been removed or returned to its owner.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('search')}
          className="mt-5 px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold cursor-pointer"
        >
          Browse All Items
        </button>
      </section>
    );
  }

  const isOwner = Boolean(currentUser && currentUser.uid === item.userId);
  const typeInfo = ITEM_TYPE_STYLE_MAP[item.itemType];
  const statusInfo = STATUS_STYLE_MAP[item.status];
  const badgeInfo = item.status === 'active' ? typeInfo : statusInfo;
  const smartMatches = getSmartMatches(item, allItems);
  const itemClaims = claims.filter((c) => c.itemId === item.itemId);
  const hasExistingPendingClaim = Boolean(
    currentUser &&
      itemClaims.some(
        (c) => c.requesterId === currentUser.uid && c.status === 'pending',
      ),
  );

  const handleClaimSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onNavigate('auth');
      return;
    }
    if (message.trim().length < FIELD_LIMITS.messageMin) {
      setClaimError('Please enter at least 5 characters explaining your ownership proof.');
      return;
    }
    setClaimError('');
    setClaimSubmitting(true);
    try {
      await onSubmitClaim({
        itemId: item.itemId,
        requesterName: requesterName.trim() || currentUser.name.trim(),
        requesterEmail: currentUser.email.trim().toLowerCase(),
        studentId: studentId.trim(),
        message: message.trim(),
        pickupWindow,
      });
      setClaimSubmitted(true);
      setClaimOpen(false);
      setMessage('');
    } catch (error) {
      setClaimError(formatFirebaseUserMessage(error));
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDeleteItem(item.itemId);
      onNavigate('dashboard');
    } catch (error) {
      setClaimError(formatFirebaseUserMessage(error));
      setDeleting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-section">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-label text-[13px] font-semibold text-light-secondary hover:text-light-primary cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to listings
        </button>

        {isOwner && (
          <div className="flex items-center gap-2">
            {item.status !== 'returned' && (
              <button
                type="button"
                onClick={() => onEditItem(item.itemId)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-[12px] font-semibold hover:bg-light-surface-container-low cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                Edit Report
              </button>
            )}
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  disabled={deleting}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-light-error text-light-on-error font-label text-[12px] font-semibold cursor-pointer"
                >
                  {deleting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 rounded-full border border-light-outline-variant font-label text-[12px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-light-error/30 text-light-error font-label text-[12px] font-semibold hover:bg-light-error-container cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[20px] p-5 sm:p-6 shadow-sm flex flex-col gap-gutter-lg">
            <div className="relative">
              <ItemMedia
                src={item.imageUrl || undefined}
                alt={item.itemName}
                category={item.category}
                className="w-full h-72 sm:h-96 object-cover rounded-[14px]"
              />
              <span
                className={`absolute top-3.5 left-3.5 px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold shadow-sm ${badgeInfo.badgeClass}`}
              >
                {badgeInfo.label}
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-[13px] font-semibold text-light-secondary">
                  {item.category} · {typeInfo.label}
                </span>
                <span className="font-mono text-[13px] text-light-outline tabular-nums">
                  {item.caseCode} · {formatRelativeTime(item.createdAt)}
                </span>
              </div>

              <h1 className="font-headline text-[28px] md:text-[32px] font-bold tracking-[-0.5px] text-light-primary">
                {item.itemName}
              </h1>

              <p className="font-body text-[15px] leading-[24px] text-light-on-surface-variant">
                {item.description}
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-light-surface-container">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-light-secondary mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="font-label text-[12px] text-light-outline">
                    Campus location
                  </dt>
                  <dd className="font-body text-[14px] font-medium text-light-on-surface">
                    {item.location}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-light-secondary mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="font-label text-[12px] text-light-outline">
                    Report date
                  </dt>
                  <dd className="font-body text-[14px] font-medium text-light-on-surface tabular-nums">
                    {item.reportDate}
                  </dd>
                </div>
              </div>

              {item.brandOrColor && (
                <div className="flex items-start gap-3">
                  <Tag className="w-4 h-4 text-light-secondary mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="font-label text-[12px] text-light-outline">
                      Brand &amp; color
                    </dt>
                    <dd className="font-body text-[14px] font-medium text-light-on-surface">
                      {item.brandOrColor}
                    </dd>
                  </div>
                </div>
              )}

              {item.dropoffDesk && (
                <div className="flex items-start gap-3">
                  <Building2 className="w-4 h-4 text-light-secondary mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="font-label text-[12px] text-light-outline">
                      Held at desk
                    </dt>
                    <dd className="font-body text-[14px] font-medium text-light-on-surface">
                      {item.dropoffDesk}
                    </dd>
                  </div>
                </div>
              )}
            </dl>
          </div>

          {/* Inline Claim Verification Form */}
          {claimOpen && (
            <form
              onSubmit={handleClaimSubmit}
              className="bg-light-surface-container-lowest border border-light-secondary rounded-[20px] p-6 shadow-sm flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-[18px] font-semibold text-light-primary">
                  Verify Ownership &amp; Submit Claim
                </h2>
                <button
                  type="button"
                  onClick={() => setClaimOpen(false)}
                  className="font-label text-[12px] font-semibold text-light-outline hover:text-light-primary cursor-pointer"
                >
                  Close
                </button>
              </div>

              {claimError && (
                <div
                  role="alert"
                  className="rounded-[10px] bg-light-error-container text-light-on-error-container px-4 py-2.5 font-body text-[13px]"
                >
                  {claimError}
                </div>
              )}

              <div className="rounded-[12px] bg-light-tertiary-container border border-light-outline-variant p-4">
                <p className="font-label text-[12px] font-semibold text-light-secondary">
                  Verification prompt
                </p>
                <p className="font-body text-[14px] text-light-primary mt-1">
                  {item.verificationQuestion}
                </p>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[13px] font-semibold text-light-primary">
                  Claim message / proof detail *
                </span>
                <textarea
                  rows={3}
                  required
                  minLength={FIELD_LIMITS.messageMin}
                  maxLength={FIELD_LIMITS.messageMax}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Provide a specific detail only the owner would know..."
                  className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-light-primary">
                    Full name *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.nameMax}
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    className="px-3 py-2 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-light-primary">
                    Verified email *
                  </span>
                  <input
                    type="email"
                    required
                    readOnly
                    maxLength={FIELD_LIMITS.emailMax}
                    value={currentUser?.email ?? requesterEmail}
                    onChange={(e) => setRequesterEmail(e.target.value)}
                    className="px-3 py-2 rounded-[10px] border border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant text-[14px] cursor-not-allowed"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-light-primary">
                    Student ID
                  </span>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.studentIdMax}
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="U-2049183"
                    className="px-3 py-2 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold text-light-primary">
                  Preferred pickup window
                </span>
                <select
                  value={pickupWindow}
                  onChange={(e) => setPickupWindow(e.target.value)}
                  className="px-3 py-2 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px]"
                >
                  <option>Today, 3:00 PM – 5:00 PM</option>
                  <option>Tomorrow, 10:00 AM – 12:00 PM</option>
                  <option>Tomorrow, 2:00 PM – 4:30 PM</option>
                  <option>Coordinate via university email</option>
                </select>
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="submit"
                  disabled={claimSubmitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
                >
                  {claimSubmitting && (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  )}
                  Submit Claim Request
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[20px] p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2 text-light-primary">
              <ShieldCheck className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
              <h2 className="font-title text-[16px] font-semibold">
                Ownership Verification
              </h2>
            </div>

            <p className="font-body text-[14px] leading-relaxed text-light-on-surface-variant">
              {isOwner
                ? 'You posted this report. Review incoming claim requests or update its status from your Student Portal.'
                : item.itemType === 'found' && item.status === 'active'
                  ? 'Think this belongs to you? Answer the private verification prompt to reserve it for pickup.'
                  : item.itemType === 'lost' && item.status === 'active'
                    ? 'Did you spot or turn in this item? Log a found report so the owner is alerted immediately.'
                    : 'This case has already progressed past active search.'}
            </p>

            {claimSubmitted && (
              <div className="rounded-[12px] bg-success-container text-on-success-container p-3.5 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <p className="font-body text-[13px]">
                  Claim submitted to Firestore. Track status inside your Student Portal.
                </p>
              </div>
            )}

            {!isOwner &&
              item.itemType === 'found' &&
              item.status === 'active' &&
              !claimOpen &&
              (hasExistingPendingClaim ? (
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="w-full py-3 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:bg-light-secondary hover:text-light-on-secondary transition-colors cursor-pointer"
                >
                  Claim Pending · View Portal
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) {
                      onNavigate('auth');
                      return;
                    }
                    setClaimOpen(true);
                  }}
                  className="w-full py-3 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container transition-colors cursor-pointer"
                >
                  {currentUser ? 'Claim This Item' : 'Sign In to Claim'}
                </button>
              ))}

            {!isOwner && item.itemType === 'lost' && item.status === 'active' && (
              <button
                type="button"
                onClick={() => onNavigate('report-found')}
                className="w-full py-3 rounded-full bg-light-secondary text-light-on-secondary font-label text-[14px] font-semibold hover:bg-light-primary transition-colors cursor-pointer"
              >
                I Found This Item
              </button>
            )}

            {isOwner && (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="w-full py-3 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container transition-colors cursor-pointer"
              >
                Manage in Student Portal
              </button>
            )}

            {itemClaims.length > 0 && (
              <div className="pt-3 border-t border-light-surface-container flex items-center gap-2 text-light-on-surface-variant font-body text-[12px]">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  {itemClaims.length} verification{' '}
                  {itemClaims.length === 1 ? 'request' : 'requests'} visible to you
                </span>
              </div>
            )}
          </div>

          {/* Smart Match Suggestions */}
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[20px] p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
              <h2 className="font-title text-[16px] font-semibold text-light-primary">
                Smart Campus Matches
              </h2>
            </div>

            {smartMatches.length === 0 ? (
              <p className="font-body text-[13px] text-light-on-surface-variant">
                No close opposite-type matches yet. Matches update automatically as new reports arrive.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {smartMatches.map(({ item: candidate, score, reasons }) => (
                  <button
                    key={candidate.itemId}
                    type="button"
                    onClick={() => onSelectItem(candidate.itemId)}
                    className="w-full text-left p-3.5 rounded-[12px] border border-light-outline-variant bg-light-surface hover:border-light-secondary transition-colors flex flex-col gap-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-light-outline tabular-nums">
                        {candidate.caseCode}
                      </span>
                      <span className="font-label text-[12px] font-semibold text-light-secondary tabular-nums">
                        {score}% match
                      </span>
                    </div>
                    <p className="font-label text-[14px] font-semibold text-light-primary">
                      {candidate.itemName}
                    </p>
                    <p className="font-body text-[12px] text-light-on-surface-variant">
                      {candidate.location} · {reasons[0]}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
