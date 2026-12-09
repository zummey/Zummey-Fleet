import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import FleetProfileCard from "../details/FleetProfileCard";
import ProfileSkeleton from "../../components/ProfileSkeleton";
import ErrorBox from "../../components/ErrorBox";
import DocumentPreview from "./DocumentPreview";
import VerificationPanel from "./VerificationPanel";
import ReviewDecisionModal from "./ReviewDecisionModal";
import { REVIEW_DECISIONS, formatDateTime } from "../adminFleet.config";
import { useAdminAbility } from "../../../../auth/useAdminAbility";
import { useFleetDetails } from "../../../../api/admin.queries";
import { useSubmitFleetReview } from "../../../../api/admin.mutations";

const BANNER_STYLES = {
  approve: "border-green-200 bg-green-50 text-green-700",
  reject: "border-red-200 bg-red-50 text-red-600",
};

const FleetReview = () => {
  const { fleetId } = useParams();
  const fleet = useFleetDetails(fleetId);
  const review = useSubmitFleetReview();

  const canEdit = useAdminAbility().can("edit", "fleets");
  const [activeDecision, setActiveDecision] = useState(null);

  const openDecision = (decision) => {
    review.reset(); // clear any error from a previous attempt
    setActiveDecision(decision);
  };

  const closeDecision = () => setActiveDecision(null);

  const confirmDecision = (note) => {
    review.mutate(
      { fleetId, decision: activeDecision.id, note },
      { onSuccess: closeDecision }
    );
  };

  const completedReview = review.isSuccess ? review.variables : null;
  const lastReview = fleet.data?.lastReview ?? completedReview;
  const canReview = canEdit && fleet.data?.approvalStatus === "pending" && !completedReview;
  const lastDecision = REVIEW_DECISIONS.find((d) => d.id === lastReview?.decision);

  return (
    <div className="mb-6 space-y-6 font-poppins">
      <Link
        to="/fleet-management"
        className="inline-flex items-center gap-1 text-xl font-semibold text-[#343C6A] hover:text-[#EB4827]"
      >
        <ChevronLeft size={20} />
        Fleet Management
      </Link>

      {fleet.isLoading ? (
        <ProfileSkeleton />
      ) : fleet.isError ? (
        <ErrorBox title="Error loading fleet" error={fleet.error} onRetry={fleet.refetch} isRetrying={fleet.isFetching} />
      ) : (
        <>
          <FleetProfileCard fleet={fleet.data} />

          {lastDecision && (
            <div
              role="status"
              className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm motion-safe:animate-fade-in-up ${BANNER_STYLES[lastDecision.id]}`}
            >
              <div>
                <p className="font-semibold">{lastDecision.successMessage}</p>
                {lastReview.note && <p className="mt-1 whitespace-pre-line opacity-90">{lastReview.note}</p>}
              </div>
              <div className="flex items-center gap-4 text-xs opacity-80">
                {lastReview.reviewedAt && <span>{formatDateTime(lastReview.reviewedAt)}</span>}
                <Link to={`/fleet-management/${fleetId}`} className="font-medium underline-offset-2 hover:underline">
                  View fleet details
                </Link>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <DocumentPreview document={fleet.data.cac?.document} />
            <VerificationPanel
              fleet={fleet.data}
              canReview={canReview}
              onDecision={openDecision}
              disabled={review.isPending}
            />
          </div>
        </>
      )}

      {activeDecision && (
        <ReviewDecisionModal
          key={activeDecision.id}
          decision={activeDecision}
          isSubmitting={review.isPending}
          error={review.error}
          onConfirm={confirmDecision}
          onClose={closeDecision}
        />
      )}
    </div>
  );
};

export default FleetReview;
