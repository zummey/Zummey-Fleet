import React from "react";
import StatusBadge from "../../components/StatusBadge";
import { formatLongDate } from "../adminFleet.config";
import CompanyLogo from "../../../../assets/avatar.png";

const Field = ({ label, value }) => (
  <div>
    <p className="text-sm text-gray-400">{label}</p>
    <p className="text-sm font-semibold text-[#343C6A]">{value ?? "—"}</p>
  </div>
);

const FleetProfileCard = ({ fleet }) => {
  return (
    <section className="rounded-2xl bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div className="flex flex-wrap items-center gap-4">
          <img src={fleet.logo?.url || CompanyLogo} alt="" className="h-14 w-14 rounded-full object-cover" />
          <div>
            <h2 className="text-xl font-semibold text-[#343C6A]">{fleet.companyName}</h2>
            <p className="text-xs text-gray-400">Fleet ID: {fleet.fleetCode}</p>
          </div>
          <StatusBadge status={fleet.approvalStatus} />
          <StatusBadge status={fleet.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 pt-5 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-gray-100">
        <div className="space-y-4 lg:pr-5">
          <Field label="Owner" value={fleet.owner} />
          <Field label="Total Riders" value={fleet.ridersCount} />
        </div>
        <div className="space-y-4 lg:px-5">
          <Field label="Phone" value={fleet.phone} />
          <Field label="Total Vehicles" value={fleet.vehiclesCount} />
        </div>
        <div className="space-y-4 lg:px-5">
          <Field label="Email" value={fleet.email} />
          <Field label="Business Address" value={fleet.businessAddress} />
        </div>
        <div className="lg:pl-5">
          <Field label="Date Joined" value={formatLongDate(fleet.dateJoined)} />
        </div>
      </div>
    </section>
  );
};

export default FleetProfileCard;
