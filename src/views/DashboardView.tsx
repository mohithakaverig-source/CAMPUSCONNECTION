import { useState } from 'react';
import {
  BellRing,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Pencil,
  PlusCircle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { formatRelativeTime } from '../data/seedData';
import { formatFirebaseUserMessage } from '../firebase/errors';
import type {
  ClaimRequest,
  ItemStatus,
  LostFoundItem,
  MatchSuggestion,
  RouteView,
  StudentUser,
} from '../types/campus';
import { ITEM_TYPE_STYLE_MAP, STATUS_STYLE_MAP } from '../components/ItemCard';

interface DashboardViewProps {
  items: LostFoundItem[];
  claims: ClaimRequest[];
  currentUser: StudentUser | null;
  loadingItems?: boolean;
  loadingClaims: boolean;
  userAlerts: { lostItem: LostFoundItem; match: MatchSuggestion }[];
  onSelectItem: (itemId: string) => void;
  onEditItem: (itemId: string) => void;
  onUpdateItemStatus: (itemId: string, status: ItemStatus) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onDecideClaim: (claimId: string, decision: 'approved' | 'declined') => Promise<void>;
  onWithdrawClaim: (claimId: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<boolean>;
  onNavigate: (view: RouteView) => void;
}

type TabKey = 'reports' | 'claims' | 'alerts';

export function DashboardView({
  items,
  claims,
  currentUser,
  loadingItems = false,
  loadingClaims,
  userAlerts,
  onSelectItem,
  onEditItem,
  onUpdateItemStatus,
  onDeleteItem,
  onDecideClaim,
  onWithdrawClaim,
  onResendVerification,
  onRefreshVerification,
  onNavigate,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('reports');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  if (!currentUser) {
    return (
      <section className="max-w-xl mx-auto px-gutter-md sm:px-page-margin py-section text-center">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[24px] p-10 shadow-sm flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-light-secondary-container text-light-secondary inline-flex items-center justify-center">
            <ClipboardCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-[26px] font-bold text-light-primary">
            Sign in to view your portal
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            Sign in with Google or your university email to manage your lost reports, edit or delete listings, track claim requests, and receive match alerts.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="mt-2 px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
          >
            Sign In to CampusConnect
          </button>
        </div>
      </section>
    );
  }

  const myReports = items.filter((i) => i.userId === currentUser.uid);
  const myClaims = claims.filter((c) => c.requesterId === currentUser.uid);
  const incomingClaims = claims.filter((c) => c.ownerId === currentUser.uid);

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    setActionError('');
    try {
      await fn();
    } catch (error) {
      setActionError(formatFirebaseUserMessage(error));
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-section">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
        <div>
          <span className="font-label text-[12px] font-semibold text-light-secondary">
            Student Portal{currentUser.studentId ? ` · ${currentUser.studentId}` : ''}
          </span>
          <h1 className="font-headline text-[28px] md:text-[34px] font-bold tracking-[-0.5px] text-light-primary mt-0.5">
            Welcome back, {currentUser.name.split(' ')[0]}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {[currentUser.department, currentUser.year, currentUser.email]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-[13px] font-semibold hover:bg-light-surface-container-low whitespace-nowrap cursor-pointer"
          >
            Report Lost
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary-container whitespace-nowrap cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            Report Found
          </button>
        </div>
      </div>

      {!currentUser.emailVerified && (
        <div className="mb-6 rounded-[16px] bg-warning-container border border-warning/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="font-body text-[13px] text-on-warning-container">
            Email verification is required to publish, edit, or delete records in Cloud Firestore.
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

      {actionError && (
        <div
          role="alert"
          className="mb-6 rounded-[12px] bg-light-error-container text-light-on-error-container px-4 py-3 font-body text-[13px]"
        >
          {actionError}
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md mb-gutter-xl">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-5 shadow-xs">
          <p className="font-body text-[12px] text-light-on-surface-variant">
            My reports
          </p>
          <p className="font-headline text-[26px] font-bold text-light-primary mt-1 tabular-nums">
            {myReports.length}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-5 shadow-xs">
          <p className="font-body text-[12px] text-light-on-surface-variant">
            Submitted claims
          </p>
          <p className="font-headline text-[26px] font-bold text-light-secondary mt-1 tabular-nums">
            {myClaims.length}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-5 shadow-xs">
          <p className="font-body text-[12px] text-light-on-surface-variant">
            Match alerts
          </p>
          <p className="font-headline text-[26px] font-bold text-light-primary mt-1 tabular-nums">
            {userAlerts.length}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-5 shadow-xs">
          <p className="font-body text-[12px] text-light-on-surface-variant">
            Pending reviews
          </p>
          <p className="font-headline text-[26px] font-bold text-warning mt-1 tabular-nums">
            {incomingClaims.filter((c) => c.status === 'pending').length +
              myClaims.filter((c) => c.status === 'pending').length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-[16px] sm:rounded-full bg-light-surface-container-low border border-light-outline-variant w-fit mb-gutter-lg">
        {(
          [
            { key: 'reports', label: `My Reports (${myReports.length})` },
            {
              key: 'claims',
              label: `Claim Requests (${myClaims.length + incomingClaims.length})`,
            },
            { key: 'alerts', label: `Match Alerts (${userAlerts.length})` },
          ] as { key: TabKey; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-full font-label text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.key
                ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'reports' && (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] shadow-xs overflow-hidden">
          {loadingItems ? (
            <div className="flex items-center justify-center gap-2 py-10 text-light-on-surface-variant font-body text-[14px]">
              <Loader2 className="w-5 h-5 animate-spin text-light-secondary" aria-hidden="true" />
              <span>Loading your reports from Cloud Firestore...</span>
            </div>
          ) : myReports.length === 0 ? (
            <div className="p-10 text-center flex flex-col items-center gap-3">
              <p className="font-title text-[16px] font-semibold text-light-primary">
                No reports filed yet
              </p>
              <p className="font-body text-[14px] text-light-on-surface-variant">
                Submit a lost or found report to track matches, edit details, and manage handoffs here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low/60 font-label text-[12px] text-light-on-surface-variant">
                    <th className="py-3 px-4 font-semibold">Case</th>
                    <th className="py-3 px-4 font-semibold">Item</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Location</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Updated</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-surface-container font-body text-[14px]">
                  {myReports.map((item) => {
                    const typeInfo = ITEM_TYPE_STYLE_MAP[item.itemType];
                    const statusInfo = STATUS_STYLE_MAP[item.status];
                    const isBusy = busyId === item.itemId;
                    return (
                      <tr
                        key={item.itemId}
                        className="hover:bg-light-surface/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-[12px] text-light-outline whitespace-nowrap tabular-nums">
                          {item.caseCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => onSelectItem(item.itemId)}
                            className="font-semibold text-light-primary hover:text-light-secondary text-left cursor-pointer"
                          >
                            {item.itemName}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${typeInfo.badgeClass}`}
                          >
                            {typeInfo.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-light-on-surface-variant whitespace-nowrap">
                          {item.building}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full font-label text-[12px] font-semibold ${statusInfo.badgeClass}`}
                          >
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-light-outline whitespace-nowrap tabular-nums">
                          {formatRelativeTime(item.updatedAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-2">
                            {item.status !== 'returned' && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => onEditItem(item.itemId)}
                                  aria-label={`Edit ${item.itemName}`}
                                  className="p-1.5 rounded-full text-light-secondary hover:bg-light-secondary-container transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void runAction(item.itemId, () =>
                                      onUpdateItemStatus(item.itemId, 'returned'),
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-semibold hover:bg-light-secondary hover:text-light-on-secondary transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                                >
                                  {isBusy ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                  Mark Returned
                                </button>
                              </>
                            )}
                            {confirmDeleteId === item.itemId ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void runAction(item.itemId, () =>
                                      onDeleteItem(item.itemId),
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-full bg-light-error text-light-on-error font-label text-[11px] font-semibold cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded-full border border-light-outline-variant font-label text-[11px] font-semibold cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(item.itemId)}
                                aria-label={`Delete ${item.itemName}`}
                                className="p-1.5 rounded-full text-light-outline hover:text-light-error hover:bg-light-error-container/60 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'claims' && (
        <div className="flex flex-col gap-gutter-lg">
          {loadingClaims ? (
            <div className="flex items-center justify-center gap-2 py-10 text-light-on-surface-variant font-body text-[14px]">
              <Loader2 className="w-5 h-5 animate-spin text-light-secondary" aria-hidden="true" />
              <span>Loading claim requests...</span>
            </div>
          ) : (
            <>
              {/* Outgoing Claims */}
              <div className="flex flex-col gap-3">
                <h2 className="font-title text-[16px] font-semibold text-light-primary">
                  My Submitted Claims
                </h2>
                {myClaims.length === 0 ? (
                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-6 font-body text-[14px] text-light-on-surface-variant">
                    You haven&apos;t submitted any ownership claims yet.
                  </div>
                ) : (
                  myClaims.map((claim) => (
                    <div
                      key={claim.claimId}
                      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12px] text-light-outline tabular-nums">
                            {claim.itemCaseCode ?? claim.itemId}
                          </span>
                          <span className="text-light-outline">·</span>
                          <span className="font-label text-[12px] font-semibold capitalize text-light-secondary">
                            {claim.status}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectItem(claim.itemId)}
                          className="font-title text-[16px] font-semibold text-light-primary hover:text-light-secondary text-left cursor-pointer"
                        >
                          {claim.itemName ?? 'Claimed Item'}
                        </button>
                        {claim.pickupWindow && (
                          <p className="font-body text-[13px] text-light-on-surface-variant">
                            Pickup window: {claim.pickupWindow}
                          </p>
                        )}
                        {claim.deskNote && (
                          <p className="font-body text-[12px] text-light-outline">
                            {claim.deskNote}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {claim.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busyId === claim.claimId}
                            onClick={() =>
                              void runAction(claim.claimId, () =>
                                onWithdrawClaim(claim.claimId),
                              )
                            }
                            className="px-4 py-2 rounded-full border border-light-error/30 text-light-error font-label text-[12px] font-semibold hover:bg-light-error-container whitespace-nowrap cursor-pointer"
                          >
                            Withdraw
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectItem(claim.itemId)}
                          className="px-4 py-2 rounded-full border border-light-outline-variant text-light-primary font-label text-[12px] font-semibold hover:bg-light-surface-container-low whitespace-nowrap cursor-pointer"
                        >
                          View Case
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Incoming Claims to Review */}
              {incomingClaims.length > 0 && (
                <div className="flex flex-col gap-3">
                  <h2 className="font-title text-[16px] font-semibold text-light-primary">
                    Incoming Claims on Your Found Items
                  </h2>
                  {incomingClaims.map((claim) => (
                    <div
                      key={claim.claimId}
                      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-5 shadow-xs flex flex-col gap-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-title text-[15px] font-semibold text-light-primary">
                            {claim.requesterName ?? 'Student'} · {claim.itemName ?? 'Item'}
                          </p>
                          <p className="font-body text-[12px] text-light-on-surface-variant">
                            {claim.requesterEmail ?? claim.requesterId}
                            {claim.studentId ? ` · ${claim.studentId}` : ''}
                          </p>
                        </div>
                        <span className="font-label text-[12px] font-semibold capitalize text-light-secondary">
                          {claim.status}
                        </span>
                      </div>
                      <p className="font-body text-[13px] bg-light-surface rounded-[10px] p-3 border border-light-surface-container">
                        &ldquo;{claim.message}&rdquo;
                      </p>
                      {claim.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === claim.claimId}
                            onClick={() =>
                              void runAction(claim.claimId, () =>
                                onDecideClaim(claim.claimId, 'approved'),
                              )
                            }
                            className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-success text-on-success font-label text-[12px] font-semibold cursor-pointer disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Approve Pickup
                          </button>
                          <button
                            type="button"
                            disabled={busyId === claim.claimId}
                            onClick={() =>
                              void runAction(claim.claimId, () =>
                                onDecideClaim(claim.claimId, 'declined'),
                              )
                            }
                            className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full border border-light-outline-variant text-light-on-surface-variant font-label text-[12px] font-semibold hover:bg-light-error-container hover:text-light-on-error-container cursor-pointer disabled:opacity-60"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="flex flex-col gap-3">
          {userAlerts.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-8 text-center flex flex-col items-center gap-2">
              <BellRing className="w-6 h-6 text-light-outline" aria-hidden="true" />
              <p className="font-title text-[16px] font-semibold text-light-primary">
                All caught up
              </p>
              <p className="font-body text-[14px] text-light-on-surface-variant">
                We&apos;ll alert you here whenever a newly logged found item matches one of your lost reports.
              </p>
            </div>
          ) : (
            userAlerts.map(({ lostItem, match }) => (
              <div
                key={`${lostItem.itemId}-${match.item.itemId}`}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-[16px] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-full bg-light-secondary-container text-light-secondary inline-flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-label text-[12px] font-semibold text-light-secondary tabular-nums">
                      {match.score}% match for your lost {lostItem.itemName}
                    </p>
                    <h3 className="font-title text-[16px] font-semibold text-light-primary">
                      {match.item.itemName} ({match.item.caseCode})
                    </h3>
                    <p className="font-body text-[13px] text-light-on-surface-variant mt-0.5">
                      {match.item.location} · {match.reasons.join(' · ')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectItem(match.item.itemId)}
                  className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[12px] font-semibold hover:bg-light-primary-container whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Inspect Match
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
