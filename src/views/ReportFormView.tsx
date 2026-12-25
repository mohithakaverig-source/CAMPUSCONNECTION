import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CAMPUS_BUILDINGS,
  DROPOFF_DESKS,
  FIELD_LIMITS,
  ITEM_CATEGORIES,
  getSmartMatches,
} from '../data/seedData';
import { formatFirebaseUserMessage } from '../firebase/errors';
import type { ReportFormPayload } from '../hooks/useCampusStore';
import type {
  CampusBuilding,
  DropoffDesk,
  ItemCategory,
  ItemStatus,
  ItemType,
  LostFoundItem,
  RouteView,
  StudentUser,
} from '../types/campus';

interface ReportFormViewProps {
  mode: 'lost' | 'found' | 'edit';
  editingItem?: LostFoundItem;
  loadingItems?: boolean;
  currentUser: StudentUser | null;
  allItems: LostFoundItem[];
  onSubmitReport: (payload: ReportFormPayload) => Promise<LostFoundItem>;
  onSelectItem: (itemId: string) => void;
  onNavigate: (view: RouteView) => void;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<boolean>;
}

function getLocalIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function ReportFormView({
  mode,
  editingItem,
  loadingItems = false,
  currentUser,
  allItems,
  onSubmitReport,
  onSelectItem,
  onNavigate,
  onResendVerification,
  onRefreshVerification,
}: ReportFormViewProps) {
  const isEdit = mode === 'edit' && Boolean(editingItem);
  const initialItemType: ItemType = isEdit
    ? editingItem!.itemType
    : mode === 'found'
      ? 'found'
      : 'lost';
  const today = getLocalIsoDate();

  const [itemName, setItemName] = useState(editingItem?.itemName ?? '');
  const [category, setCategory] = useState<ItemCategory>(
    editingItem?.category ?? 'Electronics & Laptops',
  );
  const [itemType, setItemType] = useState<ItemType>(initialItemType);
  const [status, setStatus] = useState<ItemStatus>(
    editingItem?.status ?? 'active',
  );
  const [building, setBuilding] = useState<CampusBuilding>(
    editingItem?.building ?? 'Science Library',
  );
  const [locationDetail, setLocationDetail] = useState(
    editingItem?.locationDetail ?? '',
  );
  const [reportDate, setReportDate] = useState(editingItem?.reportDate ?? today);
  const [brandOrColor, setBrandOrColor] = useState(editingItem?.brandOrColor ?? '');
  const [summary, setSummary] = useState(editingItem?.summary ?? '');
  const [description, setDescription] = useState(editingItem?.description ?? '');
  const [dropoffDesk, setDropoffDesk] = useState<DropoffDesk>(
    editingItem?.dropoffDesk ?? 'Student Union · Main Lobby',
  );
  const [verificationQuestion, setVerificationQuestion] = useState(
    editingItem?.verificationQuestion ?? '',
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | undefined>(
    editingItem?.imageUrl || undefined,
  );
  const [keepExistingStoragePath, setKeepExistingStoragePath] = useState<
    string | undefined
  >(editingItem?.imageStoragePath);

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedItem, setSubmittedItem] = useState<LostFoundItem | null>(null);

  if (!currentUser) {
    return (
      <section className="max-w-xl mx-auto px-gutter-md sm:px-page-margin py-section text-center">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[24px] p-10 shadow-sm flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-light-secondary-container text-light-secondary inline-flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-[24px] font-bold text-light-primary">
            Sign in required
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            Sign in with your university account to publish, edit, or manage CampusConnect reports.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="mt-2 px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
          >
            Go to Sign In
          </button>
        </div>
      </section>
    );
  }

  if (mode === 'edit' && !editingItem) {
    if (loadingItems) {
      return (
        <section className="max-w-xl mx-auto px-gutter-md sm:px-page-margin py-section flex items-center justify-center gap-2 text-light-on-surface-variant font-body text-[14px]">
          <Loader2 className="w-5 h-5 animate-spin text-light-secondary" aria-hidden="true" />
          <span>Loading report details...</span>
        </section>
      );
    }
    return (
      <section className="max-w-xl mx-auto px-gutter-md sm:px-page-margin py-section text-center">
        <h1 className="font-headline text-[24px] font-bold text-light-primary">
          Report not found
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant mt-2">
          This report may have been deleted or the link may be invalid.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="mt-5 px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold cursor-pointer"
        >
          Back to Student Portal
        </button>
      </section>
    );
  }

  if (isEdit && editingItem && editingItem.userId !== currentUser.uid) {
    return (
      <section className="max-w-xl mx-auto px-gutter-md sm:px-page-margin py-section text-center">
        <h1 className="font-headline text-[24px] font-bold text-light-primary">
          Cannot edit this report
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant mt-2">
          You can only edit lost or found reports that you created.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="mt-5 px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold cursor-pointer"
        >
          Back to Student Portal
        </button>
      </section>
    );
  }

  if (isEdit && editingItem && editingItem.status === 'returned') {
    return (
      <section className="max-w-xl mx-auto px-gutter-md sm:px-page-margin py-section text-center">
        <h1 className="font-headline text-[24px] font-bold text-light-primary">
          Report already returned
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant mt-2">
          Returned reports are locked for record accuracy and can no longer be edited.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="mt-5 px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold cursor-pointer"
        >
          Back to Student Portal
        </button>
      </section>
    );
  }

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)
    ) {
      setErrorMsg('Please select a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > FIELD_LIMITS.maxImageBytes) {
      setErrorMsg('Please select an image smaller than 4 MB.');
      return;
    }
    setPhotoFile(file);
    setKeepExistingStoragePath(undefined);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
        setErrorMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setImagePreview(undefined);
    setKeepExistingStoragePath(undefined);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser.emailVerified) {
      setErrorMsg('Please verify your email address before submitting a report.');
      return;
    }
    if (itemName.trim().length < FIELD_LIMITS.itemNameMin) {
      setErrorMsg(
        `Item name must be at least ${FIELD_LIMITS.itemNameMin} characters.`,
      );
      return;
    }
    if (locationDetail.trim().length < FIELD_LIMITS.locationMin) {
      setErrorMsg('Please enter the specific room, floor, or campus area.');
      return;
    }
    const finalDescription = description.trim() || summary.trim();
    if (finalDescription.length < FIELD_LIMITS.descriptionMin) {
      setErrorMsg('Please provide a description (at least 5 characters).');
      return;
    }
    if (!/^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.test(reportDate)) {
      setErrorMsg('Please select a valid report date (YYYY-MM-DD).');
      return;
    }
    const finalSummary = (summary.trim() || finalDescription).slice(
      0,
      FIELD_LIMITS.summaryMax,
    );
    const finalQuestion =
      verificationQuestion.trim() ||
      'Describe a unique mark, sticker, or detail visible on the item.';

    setErrorMsg('');
    setSubmitting(true);
    try {
      const saved = await onSubmitReport({
        itemName: itemName.trim(),
        category,
        itemType,
        status: isEdit ? status : 'active',
        building,
        locationDetail: locationDetail.trim(),
        reportDate,
        brandOrColor: brandOrColor.trim() || undefined,
        summary: finalSummary,
        description: finalDescription,
        dropoffDesk: itemType === 'lost' ? undefined : dropoffDesk,
        verificationQuestion: finalQuestion,
        photoFile,
        existingImageUrl: photoFile ? undefined : imagePreview,
        existingImageStoragePath: photoFile ? undefined : keepExistingStoragePath,
      });
      setSubmittedItem(saved);
    } catch (error) {
      setErrorMsg(formatFirebaseUserMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedItem) {
    const matches = getSmartMatches(submittedItem, allItems);
    return (
      <section className="max-w-3xl mx-auto px-gutter-md sm:px-page-margin py-section">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[24px] p-8 shadow-sm flex flex-col gap-6">
          <div className="flex items-start gap-4">
            <span className="w-12 h-12 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <span className="font-mono text-[12px] font-medium text-light-secondary">
                Case {submittedItem.caseCode}
              </span>
              <h1 className="font-headline text-[26px] font-bold text-light-primary mt-0.5">
                {isEdit
                  ? 'Report Updated'
                  : submittedItem.itemType === 'lost'
                    ? 'Lost Item Report Published'
                    : 'Found Item Logged'}
              </h1>
              <p className="font-body text-[14px] text-light-on-surface-variant mt-1">
                {submittedItem.itemName} at {submittedItem.location} is saved in Cloud Firestore.
              </p>
            </div>
          </div>

          {matches.length > 0 && (
            <div className="bg-light-tertiary-container border border-light-outline-variant rounded-[16px] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-light-on-tertiary-container">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <h2 className="font-title text-[15px] font-semibold">
                  Possible campus matches found
                </h2>
              </div>
              <div className="flex flex-col gap-2">
                {matches.map(({ item, score, reasons }) => (
                  <button
                    key={item.itemId}
                    type="button"
                    onClick={() => onSelectItem(item.itemId)}
                    className="w-full text-left bg-light-surface-container-lowest border border-light-outline-variant rounded-[12px] p-3.5 hover:border-light-secondary transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-[14px] font-semibold text-light-primary truncate">
                        {item.itemName}
                      </p>
                      <p className="font-body text-[12px] text-light-on-surface-variant truncate">
                        {item.location} · {reasons[0]}
                      </p>
                    </div>
                    <span className="font-label text-[12px] font-semibold text-light-secondary shrink-0 tabular-nums">
                      {score}% match
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onSelectItem(submittedItem.itemId)}
              className="px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container transition-colors cursor-pointer"
            >
              View Report Details
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-6 py-2.5 rounded-full border border-light-outline-variant text-light-primary font-label text-[14px] font-semibold hover:bg-light-surface-container-low transition-colors cursor-pointer"
            >
              Open Student Portal
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-4xl mx-auto px-gutter-md sm:px-page-margin py-section">
      <button
        type="button"
        onClick={() => onNavigate(isEdit ? 'dashboard' : 'home')}
        className="inline-flex items-center gap-1.5 font-label text-[13px] font-semibold text-light-secondary hover:text-light-primary mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        {isEdit ? 'Back to Student Portal' : 'Back to Home'}
      </button>

      <div className="flex flex-col gap-1 mb-gutter-xl">
        <span className="font-label text-[12px] font-semibold text-light-secondary">
          {isEdit
            ? `Editing ${editingItem!.caseCode}`
            : itemType === 'lost'
              ? 'Missing Belonging'
              : 'Found on Campus'}
        </span>
        <h1 className="font-headline text-[28px] md:text-[34px] font-bold tracking-[-0.5px] text-light-primary">
          {isEdit
            ? 'Edit Your Report'
            : itemType === 'lost'
              ? 'Report a Lost Item'
              : 'Report a Found Item'}
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant max-w-2xl">
          Reports are saved directly to Cloud Firestore. Photos are uploaded securely to Firebase Storage.
        </p>
      </div>

      {!currentUser.emailVerified && (
        <div className="mb-6 rounded-[16px] bg-warning-container border border-warning/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="font-body text-[13px] text-on-warning-container">
            Verify <strong>{currentUser.email}</strong> via the link sent to your inbox before submitting reports.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void onResendVerification()}
              className="px-3.5 py-1.5 rounded-full border border-warning/40 text-on-warning-container font-label text-[12px] font-semibold cursor-pointer"
            >
              Resend Email
            </button>
            <button
              type="button"
              onClick={() => void onRefreshVerification()}
              className="px-3.5 py-1.5 rounded-full bg-warning text-on-warning font-label text-[12px] font-semibold cursor-pointer"
            >
              I Verified
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[20px] p-6 sm:p-8 shadow-sm flex flex-col gap-6"
      >
        {errorMsg && (
          <div
            role="alert"
            className="rounded-[12px] bg-light-error-container text-light-on-error-container px-4 py-3 font-body text-[13px]"
          >
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              Item name *
            </span>
            <input
              type="text"
              required
              minLength={FIELD_LIMITS.itemNameMin}
              maxLength={FIELD_LIMITS.itemNameMax}
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder={
                itemType === 'lost'
                  ? 'e.g., Silver MacBook Air 13"'
                  : 'e.g., Blue Insulated Water Bottle'
              }
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-secondary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              Category
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ItemCategory)}
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
            >
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              Report type
            </span>
            <select
              value={itemType}
              onChange={(e) => setItemType(e.target.value as ItemType)}
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
            >
              <option value="lost">Lost Item</option>
              <option value="found">Found Item</option>
            </select>
          </label>

          {isEdit && (
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[13px] font-semibold text-light-primary">
                Status
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ItemStatus)}
                className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
              >
                <option value="active">Active</option>
                <option value="claimed">Claimed</option>
                <option value="returned">Returned</option>
              </select>
            </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              Campus building
            </span>
            <select
              value={building}
              onChange={(e) => setBuilding(e.target.value as CampusBuilding)}
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
            >
              {CAMPUS_BUILDINGS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              Specific room or area *
            </span>
            <input
              type="text"
              required
              minLength={FIELD_LIMITS.locationMin}
              maxLength={FIELD_LIMITS.locationDetailMax}
              value={locationDetail}
              onChange={(e) => setLocationDetail(e.target.value)}
              placeholder="e.g., 2nd Floor Quiet Zone"
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-secondary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              {itemType === 'lost' ? 'Date last seen' : 'Date found'}
            </span>
            <input
              type="date"
              value={reportDate}
              max={today}
              onChange={(e) => setReportDate(e.target.value)}
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              Brand / primary color
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.brandOrColorMax}
              value={brandOrColor}
              onChange={(e) => setBrandOrColor(e.target.value)}
              placeholder="e.g., Hydro Flask / Matte Navy"
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-secondary focus:outline-none"
            />
          </label>
        </div>

        {itemType === 'found' && (
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[13px] font-semibold text-light-primary">
              Current drop-off desk or custody
            </span>
            <select
              value={dropoffDesk}
              onChange={(e) => setDropoffDesk(e.target.value as DropoffDesk)}
              className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:border-light-secondary focus:outline-none"
            >
              {DROPOFF_DESKS.map((desk) => (
                <option key={desk} value={desk}>
                  {desk}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-[13px] font-semibold text-light-primary">
            Short public summary
          </span>
          <input
            type="text"
            maxLength={FIELD_LIMITS.summaryMax}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="One sentence shown on search cards (avoid posting serial numbers)."
            className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-secondary focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-[13px] font-semibold text-light-primary">
            Detailed description *
          </span>
          <textarea
            rows={3}
            required
            minLength={FIELD_LIMITS.descriptionMin}
            maxLength={FIELD_LIMITS.descriptionMax}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Include condition, approximate time, and nearby landmarks."
            className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-secondary focus:outline-none resize-y"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-[13px] font-semibold text-light-primary">
            Ownership verification question
          </span>
          <input
            type="text"
            maxLength={FIELD_LIMITS.verificationQuestionMax}
            value={verificationQuestion}
            onChange={(e) => setVerificationQuestion(e.target.value)}
            placeholder="e.g., What sticker or initials are inside the sleeve?"
            className="px-3.5 py-2.5 rounded-[10px] border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-secondary focus:outline-none"
          />
        </label>

        {/* Photo Upload to Firebase Storage */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-[13px] font-semibold text-light-primary">
            Photo (uploaded to Firebase Storage, optional)
          </span>
          {imagePreview ? (
            <div className="relative w-full max-w-sm">
              <img
                src={imagePreview}
                alt="Uploaded item preview"
                className="w-full h-48 object-cover rounded-[12px] border border-light-outline-variant"
              />
              <button
                type="button"
                onClick={handleRemovePhoto}
                aria-label="Remove photo"
                className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-light-primary/90 text-light-on-primary inline-flex items-center justify-center hover:bg-light-primary cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <label className="border border-dashed border-light-outline-variant hover:border-light-secondary rounded-[12px] bg-light-surface p-6 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors">
              <ImagePlus className="w-6 h-6 text-light-secondary" aria-hidden="true" />
              <span className="font-label text-[13px] font-semibold text-light-primary">
                Upload a photo from your device
              </span>
              <span className="font-body text-[12px] text-light-on-surface-variant">
                JPG, PNG, WebP, or GIF up to 4 MB
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handlePhotoChange}
                className="sr-only"
              />
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-light-surface-container">
          <button
            type="button"
            onClick={() => onNavigate(isEdit ? 'dashboard' : 'search')}
            disabled={submitting}
            className="px-5 py-2.5 rounded-full border border-light-outline-variant text-light-primary font-label text-[14px] font-semibold hover:bg-light-surface-container-low transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !currentUser.emailVerified}
            className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold shadow-sm hover:bg-light-primary-container disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>
              {submitting
                ? photoFile
                  ? 'Uploading & saving...'
                  : 'Saving...'
                : isEdit
                  ? 'Save Changes'
                  : itemType === 'lost'
                    ? 'Submit Lost Report'
                    : 'Submit Found Report'}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
