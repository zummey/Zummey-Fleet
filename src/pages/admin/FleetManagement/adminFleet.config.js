// src/pages/admin/FleetManagement/adminFleet.config.js
//
// Single source of truth for the Admin Fleet Management UI:
// list page (columns, row actions, page size), status badges,
// detail tabs, and performance metric cards.

import { Eye, ClipboardCheck, CircleCheck, CircleX } from "lucide-react";
import { FORMATTERS } from "../Dashboard/adminDashboard.config";

// ---- List page --------------------------------------------------------------

export const FLEET_PAGE_SIZE = 20;
export const FLEET_FILTERS = [{
  id: "approvalStatus",
  param: "is_approved",
  options: [
    { value: "", label: "All approval statuses" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
  ],
}];

// Which dashboard stat tab feeds the summary cards at the top of the list page
export const FLEET_SUMMARY_TAB_ID = "fleet";

export const FLEET_OWNER_COLUMNS = [
  { key: "companyName", label: "Company Name" },
  { key: "contactPerson", label: "Contact Person" },
  { key: "ridersCount", label: "No. of Riders" },
  { key: "vehiclesCount", label: "No. of Vehicles" },
  { key: "approvalStatus", label: "Approval Status" },
];

// `id` is what AdminFleetManagement switches on when an action is clicked
export const FLEET_ROW_ACTIONS = [
  { id: "view", label: "View Details", icon: Eye },
  { id: "review", label: "Review Fleet", icon: ClipboardCheck },
];

// ---- Details page -----------------------------------------------------------

export const DETAIL_TAB_QUERY_PARAM = "tab";

export const FLEET_DETAIL_TABS = [
  { id: "cac", label: "CAC Details" },
  { id: "riders", label: "Fleet Riders" },
  { id: "vehicles", label: "Fleet Vehicles" },
  { id: "performance", label: "Performance Metrics" },
];

export const DEFAULT_DETAIL_TAB = FLEET_DETAIL_TABS[0].id;

export const getDetailTabById = (id) =>
  FLEET_DETAIL_TABS.find((t) => t.id === id) ?? FLEET_DETAIL_TABS[0];

export const FLEET_RIDER_COLUMNS = ["Rider", "Phone Number", "Assigned Vehicle", "Status"];

export const FLEET_VEHICLE_COLUMNS = [
  "Bike ID",
  "Bike Name",
  "Manufacturer",
  "License No.",
  "GPS Tracker SN",
  "Status",
];

// Performance tab is still being designed — add cards here as the design grows
export const PERFORMANCE_METRICS = [
  { key: "completedOrders", label: "Completed Orders", format: FORMATTERS.number },
  { key: "averageRating", label: "Average Rating", format: (v) => Number(v ?? 0).toFixed(1) },
  { key: "onTimeRate", label: "On-time Rating", format: (v) => `${v ?? 0}%` },
  { key: "revenue", label: "Revenue", format: FORMATTERS.currency },
];

// ---- Review page --------------------------------------------------------------

// Order here is the button order on the page
export const REVIEW_DECISIONS = [
  {
    id: "approve",
    label: "Approve",
    icon: CircleCheck,
    buttonClass: "bg-green-500 text-white hover:bg-green-600 disabled:bg-green-200",
    confirmClass: "bg-green-500 text-white hover:bg-green-600",
    title: "Approve this fleet?",
    description: "Confirm approval of this fleet application.",
    requiresNote: false,
    successMessage: "Fleet approved",
  },
  {
    id: "reject",
    label: "Reject",
    icon: CircleX,
    buttonClass: "border border-red-400 bg-white text-red-500 hover:bg-red-50",
    confirmClass: "bg-red-500 text-white hover:bg-red-600",
    title: "Reject this fleet?",
    description: "Tell the fleet owner why their application was rejected.",
    requiresNote: true,
    notePlaceholder: "Reason for rejection",
    successMessage: "Fleet rejected",
  },
];

// ---- Shared formatting (re-exported so existing fleet imports keep working) ----

export { formatLongDate, formatShortDate, formatFileSize, formatDateTime } from "../components/formatters";
