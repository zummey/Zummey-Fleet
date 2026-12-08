import React from "react";
import { REVIEW_DECISIONS } from "../adminFleet.config";

const logoInitials = (name = "") =>
  name
    .split(" ")
    .filter((w) => /^[A-Za-z]/.test(w))
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const DetailRow = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 border-t border-gray-100 py-4">
    <span className="text-xs text-gray-400">{label}</span>
    <span className="text-right text-sm font-medium text-[#343C6A]">{value ?? "—"}</span>
  </div>
);

const VerificationPanel = ({ fleet, onDecision, disabled, canReview }) => {
  return (
    <section className="flex flex-col rounded-2xl bg-white p-5">
      <h4 className="mb-4 text-base font-semibold text-[#343C6A]">Verification Details</h4>

      {/* Company logo */}
      <div className="flex items-center gap-4 pb-4">
        {fleet.logo?.url ? (
          <img src={fleet.logo.url} alt={`${fleet.companyName} logo`} className="h-14 w-16 rounded-md object-cover" />
        ) : (
          <span className="flex h-14 w-16 items-center justify-center rounded-md bg-blue-300 text-lg font-bold text-blue-700">
            {logoInitials(fleet.companyName)}
          </span>
        )}
        <div>
          <p className="text-sm font-medium text-[#343C6A]">Company Logo</p>
          <p className="text-xs text-gray-400">{fleet.logo?.name ?? "Not uploaded"}</p>
        </div>
      </div>

      <DetailRow label="Registration Number" value={fleet.cac?.registrationNumber} />
      <DetailRow label="Business Address" value={fleet.businessAddress} />

      {canReview && (
        <div className="mt-auto flex flex-wrap gap-3 pt-6">
          {REVIEW_DECISIONS.map((decision) => (
            <button
              key={decision.id}
              type="button"
              onClick={() => onDecision(decision)}
              disabled={disabled}
              className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed ${decision.buttonClass}`}
            >
              {decision.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export default VerificationPanel;
