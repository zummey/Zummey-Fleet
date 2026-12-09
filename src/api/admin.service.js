import {
  approveAdminRider,
  fetchAdminCustomer,
  fetchAdminRider,
  fetchAdminRiderVerificationStatus,
  listAdminCustomers,
  listAdminRiders,
  reactivateAdminCustomer,
  reactivateAdminRider,
  rejectAdminRider,
  suspendAdminCustomer,
  suspendAdminRider,
} from "./adminUsers.service";
import { listAdminDeliveries } from "./adminDeliveries.service";

import api from "./axios";

const DASHBOARD_ENDPOINTS = {
  customers: "customers",
  riders: "riders",
  orders: "deliveries",
};

const DASHBOARD_FIELDS = {
  customers: {
    totalCustomers: "total_customers",
    activeCustomers: "active",
    suspendedCustomers: "suspended",
  },
  riders: {
    totalRiders: "total_riders",
    pendingApplications: "pending_applications",
    approvedRiders: "approved",
    rejectedRiders: "rejected",
    suspendedRiders: "suspended",
  },
  orders: {
    totalDeliveries: "total_deliveries",
    pendingOrders: "pending",
    activeOrders: "active",
    completedOrders: "completed",
    failedOrders: "failed",
    cancelledOrders: "cancelled",
  },
};

const MOCK_ADMIN_STATS = {
  fleet: {
    totalFleetOwners: { value: 96, caption: "+5 new this month" },
    activeFleets: { value: 61, caption: "of 96 total" },
    totalVehicles: { value: 47, caption: "27 active • 15 inactive" },
  },
  financial: {
    totalRevenue: { value: 48_200_000, caption: "+9.3% vs last week" },
    settlements: { value: 31_620_000, caption: "142 pending" },
    payouts: { value: 14_900_000, caption: "18% vs last week" },
  },
  operational: {
    complaints: { value: 2, caption: "-2 this week" },
    incidents: { value: 4, caption: "2 unresolved" },
    supportTickets: { value: 312, caption: "18 awaiting reply" },
  },
};

export const getAdminDashboardStats = async (tab, { signal } = {}) => {
  const endpoint = DASHBOARD_ENDPOINTS[tab];
  if (!endpoint) return MOCK_ADMIN_STATS[tab];

  const { data } = await api.get(`/administrations/v1/dashboard/${endpoint}/`, { signal });
  const details = data?.responseDetails;
  if (data?.responseCode !== "00" || !details) {
    throw new Error(data?.responseMessage || "Could not load dashboard statistics.");
  }

  return Object.fromEntries(
    Object.entries(DASHBOARD_FIELDS[tab]).map(([key, field]) => {
      const value = details[field];
      if (!Number.isFinite(value)) {
        throw new Error("The dashboard API returned an invalid count.");
      }
      return [key, { value }];
    }),
  );
};

// ---------------------------------------------------------------------------
// Fleet management (admin)
const delay = (data, ms = 500) => new Promise((resolve) => setTimeout(() => resolve(data), ms));

const COMPANIES = [
  ["Swift Parcel Ltd", "Godwin Ise"],
  ["Edo Express Logistics", "Osaro Igbinosa"],
  ["RapidRide Couriers", "Amaka Obi"],
  ["Benin Dispatch Co.", "Efosa Omoregie"],
  ["GreenLane Movers", "Tunde Bakare"],
  ["Prime Route Ltd", "Ngozi Eze"],
];
const ADMIN_FLEETS = "/administrations/v1/fleets/";
const fleetPath = (id) => `${ADMIN_FLEETS}${encodeURIComponent(id)}/`;

const fleetResponse = ({ data }) => {
  if (data?.responseCode !== "00") {
    throw new Error(data?.responseMessage || "The fleet request failed.");
  }
  return data.responseDetails;
};

const normalizeFleet = (fleet) => ({
  id: String(fleet.fleet_id),
  fleetCode: String(fleet.fleet_id),
  companyName: fleet.name || fleet.owner?.company_name || "Unnamed fleet",
  contactPerson: fleet.owner?.full_name,
  owner: fleet.owner?.full_name,
  phone: fleet.contact_phone,
  email: fleet.contact_email,
  businessAddress: fleet.address,
  dateJoined: fleet.created_at,
  ridersCount: fleet.total_riders,
  vehiclesCount: fleet.total_vehicles,
  status: fleet.status,
  approvalStatus: fleet.is_approved,
  logo: fleet.logo_url ? { name: "Company logo", url: fleet.logo_url } : null,
});

const fleetPage = (response, pageSize, normalize) => {
  const { count, results } = fleetResponse(response);
  return {
    count,
    results: results.map(normalize),
    totalPages: Math.max(1, Math.ceil(count / pageSize)),
  };
};

export const getFleetOwners = async ({ page, pageSize, search, approvalStatus, signal }) =>
  fleetPage(await api.get(ADMIN_FLEETS, {
    params: { page, page_size: pageSize, search: search || undefined, is_approved: approvalStatus || undefined },
    signal,
  }), pageSize, normalizeFleet);

export const getFleetDetails = async (id, { signal } = {}) => {
  const fleet = fleetResponse(await api.get(fleetPath(id), { signal }));
  return {
    ...normalizeFleet(fleet),
    lastReview: fleet.reviewed_at ? {
      decision: { approved: "approve", rejected: "reject" }[fleet.is_approved],
      note: fleet.rejection_reason,
      reviewedAt: fleet.reviewed_at,
    } : null,
    vehicles: (fleet.vehicles ?? []).map((vehicle) => ({
      id: String(vehicle.vehicle_id),
      identifier: vehicle.identifier,
      name: vehicle.vehicle_type,
      manufacturer: vehicle.vehicle_make,
      licenseNo: vehicle.vehicle_licence_serial,
      gpsTrackerSn: vehicle.gps_tracker_serial,
      status: vehicle.status,
      imageUrl: vehicle.vehicle_pic_url,
    })),
  };
};

export const submitFleetReview = async ({ fleetId, decision, note }) => {
  const path = fleetPath(fleetId);
  if (decision === "approve") return fleetResponse(await api.post(`${path}approve/`));
  if (decision === "reject") {
    const reason = note?.trim();
    if (!reason) throw new Error("Enter a reason for rejecting the fleet.");
    return fleetResponse(await api.post(`${path}reject/`, { reason }));
  }
  throw new Error("Unsupported fleet review decision.");
};

const normalizeFleetRider = (rider) => ({
  id: String(rider.rider_id),
  name: [rider.first_name, rider.last_name].filter(Boolean).join(" ") || "Unnamed rider",
  phone: rider.phone_number,
  assignedVehicle: rider.assigned_vehicle?.identifier,
  status: rider.approval_status?.toLowerCase(),
});

export const getFleetRiders = async (id, { page, pageSize, search, signal }) =>
  fleetPage(await api.get(`${fleetPath(id)}riders/`, {
    params: { page, page_size: pageSize, search: search || undefined },
    signal,
  }), pageSize, normalizeFleetRider);

export const getFleetPerformance = () =>
  delay({ completedOrders: 96, averageRating: 4.7, onTimeRate: 96, revenue: 208_000 });

// ---------------------------------------------------------------------------
// User management: customers (admin)
const FIRST_NAMES = ["Uche", "Amina", "Tolu", "Chidi", "Efe", "Kemi", "Osas", "Ngozi", "Ibrahim", "Zainab"];
const LAST_NAMES = ["Kalu", "Bello", "Adeyemi", "Okafor", "Omoregie", "Eze", "Igbinedion", "Usman"];
const normalizeCustomer = (customer) => ({
  id: String(customer.customer_id),
  code: `ZUM-${customer.customer_id}`,
  name: customer.full_name || "Unnamed customer",
  phone: customer.phone_number,
  email: customer.email,
  status: customer.is_active ? "active" : "suspended",
  dateJoined: customer.date_joined,
  profilePictureUrl: customer.profile_picture_url,
  addresses: customer.addresses ?? [],
});

const normalizeAdminPage = ({ responseDetails }, normalize, pageSize) => ({
  results: responseDetails.results.map(normalize),
  count: responseDetails.count,
  totalPages: Math.max(1, Math.ceil(responseDetails.count / pageSize)),
  hasNextPage: Boolean(responseDetails.next),
});

const exportAdminPages = async (loadPage, filters) => {
  const rows = [];
  let page = 1;
  let result;
  do {
    result = await loadPage({ ...filters, page });
    rows.push(...result.results);
    page += 1;
  } while (result.hasNextPage);
  return rows;
};

export const getCustomers = async ({ page = 1, pageSize = 10, search, status = "all", minOrders } = {}) => {
  if (minOrders) throw new Error("Customer order-count filters are still awaiting backend support.");
  const isActive = status === "all" ? undefined : status === "active";
  const loadPage = async ({ page, pageSize }) =>
    normalizeAdminPage(await listAdminCustomers({ page, pageSize, isActive }), normalizeCustomer, pageSize);

  const term = search?.trim();
  if (!term) return loadPage({ page, pageSize });

  // The customer endpoint has no documented search parameter. Match before paginating.
  const customers = await exportAdminPages(loadPage, { pageSize: 20 });
  const matches = customers.filter((customer) =>
    matchesSearch(customer, ["name", "id", "code", "phone", "email"], term)
  );
  return {
    ...paginate(customers, matches, page, pageSize),
    hasNextPage: page * pageSize < matches.length,
  };
};

export const exportCustomers = (filters) => exportAdminPages(getCustomers, filters);

const matchesSearch = (row, keys, search = "") => {
  const term = search.trim().toLowerCase();
  return !term || keys.some((k) => String(row[k] ?? "").toLowerCase().includes(term));
};

const paginate = (all, matches, page = 1, pageSize = 10) => ({
  results: matches.slice((page - 1) * pageSize, page * pageSize),
  count: matches.length,
  total: all.length,
  totalPages: Math.max(1, Math.ceil(matches.length / pageSize)),
});

export const getCustomerDetails = async (id) =>
  normalizeCustomer((await fetchAdminCustomer(id)).responseDetails);

const customerHistoryUnavailable = async () => {
  throw new Error("Customer history is still awaiting backend support.");
};

export const getCustomerOrders = customerHistoryUnavailable;
export const getCustomerPayments = customerHistoryUnavailable;
export const getCustomerComplaints = customerHistoryUnavailable;
export const exportCustomerHistory = customerHistoryUnavailable;

export const updateCustomerStatus = ({ customerId, status }) =>
  status === "suspended" ? suspendAdminCustomer(customerId) : reactivateAdminCustomer(customerId);

export const deleteCustomer = async () => {
  throw new Error("Customer deletion is still awaiting backend support.");
};

// ---------------------------------------------------------------------------
// Finance & Reports (admin)
// TODO: Replace mocks with real endpoints once the backend is ready, e.g.
//   getFinanceOverview -> api.get("/admin/finance/overview/")
//   getRevenueSeries   -> api.get("/admin/finance/revenue/", { params: { range } })   range: 7d | 30d | 12m
//   getTransactions    -> api.get("/admin/finance/transactions/", { params: { page, page_size, search, type, status } })
//   getPayouts         -> api.get("/admin/finance/payouts/", { params: { page, page_size } })
//   updatePayout       -> api.post(`/admin/finance/payouts/${id}/${action}/`, { reason, note })   action: approve | hold | release
//   getRefunds         -> api.get("/admin/finance/refunds/", { params: { page, page_size } })
//   reviewRefund       -> api.post(`/admin/finance/refunds/${id}/${decision}/`, { reason, message }) decision: approve | reject
// List responses: { results, count, totalPages }
// ---------------------------------------------------------------------------

const PEOPLE = ["Uche Kalu", "Emeka Nwankwo", "Peter Ojo", "Aisha Bello", "Joy John", "Ibrahim Musa", "Tolu Adeyemi", "Efe Omoregie"];
const TRANSACTION_TYPES = ["order_payment", "order_payment", "withdrawal", "rider_payout", "order_payment", "fleet_settlement", "refund"];
const TRANSACTION_STATUSES = ["completed", "completed", "completed", "processing", "completed", "failed", "completed"];
const BANKS = ["Zenith Bank", "GTBank", "Access Bank", "First Bank", "UBA"];

const PAYMENT_METHODS = ["Card", "Card", "Transfer", "Wallet"];

const daysAgo = (n, hour = 12) => {
  const date = new Date(2026, 9, 9, hour);
  date.setDate(date.getDate() - n);
  return date.toISOString();
};

const hoursAgo = (n) => {
  const d = new Date(2026, 9, 26, 10, 30);
  d.setMinutes(d.getMinutes() - n * 97);
  return d.toISOString();
};

const REFERENCE_PREFIX = {
  order_payment: "ORD",
  refund: "RFD",
  rider_payout: "PYT",
  fleet_settlement: "STL",
  withdrawal: "WDR",
};
const METHOD_FOR_TYPE = {
  order_payment: "Card",
  refund: "Card",
  rider_payout: "Bank transfer",
  fleet_settlement: "Bank transfer",
  withdrawal: "Bank transfer",
};

const MOCK_TRANSACTIONS = Array.from({ length: 78 }, (_, i) => {
  const type = TRANSACTION_TYPES[i % TRANSACTION_TYPES.length];
  const isSmall = type === "order_payment" || type === "refund";
  return {
    id: `TXN-${70114 - i}`,
    type,
    status: TRANSACTION_STATUSES[(i * 3) % TRANSACTION_STATUSES.length],
    amount: isSmall ? 2500 + ((i * 37) % 16) * 250 : 20000 + ((i * 53) % 30) * 5000,
    date: hoursAgo(i),
    reference: `${REFERENCE_PREFIX[type]}-${48201 - i * 7}`,
    party: type === "fleet_settlement" ? COMPANIES[i % COMPANIES.length][0] : PEOPLE[i % PEOPLE.length],
    method: type === "order_payment" ? PAYMENT_METHODS[i % PAYMENT_METHODS.length] : METHOD_FOR_TYPE[type],
  };
});

const filterTransactions = ({ search = "", type = "all", status = "any" } = {}) =>
  MOCK_TRANSACTIONS.filter(
    (t) =>
      (type === "all" || t.type === type) &&
      (status === "any" || t.status === status) &&
      matchesSearch(t, ["id", "reference", "party", "method"], search)
  );

const listResponse = (matches, page = 1, pageSize = 10) => ({
  results: matches.slice((page - 1) * pageSize, page * pageSize),
  count: matches.length,
  totalPages: Math.max(1, Math.ceil(matches.length / pageSize)),
});

export const getTransactions = ({ page, pageSize, search, type, status } = {}) =>
  delay(listResponse(filterTransactions({ search, type, status }), page, pageSize));

// Every transaction matching the given search/filters (none = all), for export
export const exportTransactions = (filters) => delay(filterTransactions(filters), 400);

// Releasing a payout or approving a refund records a transaction, like the backend would
const recordTransaction = ({ type, amount, reference, party, method }) => {
  const latest = Math.max(...MOCK_TRANSACTIONS.map((t) => Number(t.id.split("-")[1])));
  MOCK_TRANSACTIONS.unshift({
    id: `TXN-${latest + 1}`,
    type,
    status: "completed",
    amount,
    date: new Date().toISOString(),
    reference,
    party,
    method,
  });
};

export const getFinanceOverview = () =>
  delay({
    revenue: { value: 4_820_000, caption: "+8.6% vs yesterday" },
    riderPayouts: { value: 1_490_000, caption: "+8.6% vs yesterday" },
    fleetSettlements: { value: 3_162_000, caption: "+6.1% this month" },
    refunds: { value: 86_500, caption: "2% vs last week" },
  });

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONTHLY_REVENUE = [540_000, 330_000, 590_000, 450_000, 220_000, 280_000, 320_000, 720_000, 480_000, 610_000, 680_000, 630_000];

// Points: [{ label, amount }]
export const getRevenueSeries = (range = "12m") => {
  if (range === "12m") return delay(MONTHS.map((label, i) => ({ label, amount: MONTHLY_REVENUE[i] })));

  const days = range === "7d" ? 7 : 30;
  const end = new Date(2026, 9, 26);
  return delay(
    Array.from({ length: days }, (_, i) => {
      const d = new Date(end);
      d.setDate(end.getDate() - (days - 1 - i));
      return {
        label:
          days === 7
            ? d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()
            : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        amount: 8_000 + ((i * 7919 + days * 31) % 23) * 1_100,
      };
    })
  );
};

// Payouts. status: pending_approval -> approved -> released, with on_hold possible before release
const PAYOUT_STATUSES = ["pending_approval", "approved", "on_hold", "released"];

const MOCK_PAYOUTS = Array.from({ length: 26 }, (_, i) => {
  const isFleet = i % 5 === 4;
  const status = PAYOUT_STATUSES[i % PAYOUT_STATUSES.length];
  return {
    id: `PYT-${5120 + i}`,
    recipientType: isFleet ? "fleet" : "rider",
    recipient: {
      name: isFleet ? COMPANIES[i % COMPANIES.length][0] : PEOPLE[i % PEOPLE.length],
      code: isFleet ? `ZFL-${230 + i}` : `ZUM-${10102 + i}`,
    },
    deliveries: 40 + ((i * 17) % 60),
    amount: 30_000 + ((i * 41) % 40) * 450,
    status,
    bank: { name: BANKS[i % BANKS.length], last4: String(1096 + i * 37).slice(-4) },
    paidAt: status === "released" ? daysAgo(i % 9) : null,
    hold: status === "on_hold" ? { reason: "bank_verification", note: "" } : null,
  };
});

// Which statuses each action may be applied from (rejects stale actions, e.g. two admins at once)
const PAYOUT_TRANSITIONS = {
  approve: { from: ["pending_approval"], to: "approved" },
  hold: { from: ["pending_approval", "approved"], to: "on_hold" },
  release: { from: ["approved", "on_hold"], to: "released" },
};

export const getPayouts = ({ page, pageSize } = {}) => delay(listResponse(MOCK_PAYOUTS, page, pageSize));

export const updatePayout = ({ payoutId, action, reason, note = "" }) => {
  const payout = MOCK_PAYOUTS.find((p) => p.id === payoutId);
  const transition = PAYOUT_TRANSITIONS[action];
  if (!payout) return Promise.reject(new Error("Payout not found"));
  if (!transition) return Promise.reject(new Error(`Unknown payout action "${action}"`));
  if (!transition.from.includes(payout.status)) {
    return Promise.reject(new Error("This payout has already been updated. Refresh to see its latest status."));
  }

  payout.status = transition.to;
  if (action === "hold") payout.hold = { reason, note, heldAt: new Date().toISOString() };
  if (action === "release") {
    payout.paidAt = new Date().toISOString();
    payout.hold = null;
    recordTransaction({
      type: payout.recipientType === "fleet" ? "fleet_settlement" : "rider_payout",
      amount: payout.amount,
      reference: payout.id,
      party: payout.recipient.name,
      method: "Bank transfer",
    });
  }
  return delay({ id: payout.id, status: payout.status }, 600);
};

// Refunds. status: pending_approval -> approved | rejected
const REFUND_REASONS = ["Failed Delivery", "Damaged Item", "Late Delivery", "Wrong Item", "Failed Delivery"];
const REFUND_STATUSES = ["pending_approval", "approved", "rejected", "pending_approval"];

const MOCK_REFUNDS = Array.from({ length: 22 }, (_, i) => {
  const status = REFUND_STATUSES[i % REFUND_STATUSES.length];
  return {
    id: `RFD-${3301 + i}`,
    orderId: `ORD-${48205 - i * 3}`,
    requestedAt: daysAgo(5 + i),
    customer: PEOPLE[(i + 4) % PEOPLE.length],
    reason: REFUND_REASONS[i % REFUND_REASONS.length],
    amount: 3_000 + ((i * 29) % 12) * 250,
    method: PAYMENT_METHODS[i % PAYMENT_METHODS.length],
    status,
    decidedAt: status === "pending_approval" ? null : daysAgo(4 + i),
    decision: null,
  };
});

export const getRefunds = ({ page, pageSize } = {}) => delay(listResponse(MOCK_REFUNDS, page, pageSize));

export const reviewRefund = ({ refundId, decision, reason, message = "" }) => {
  const refund = MOCK_REFUNDS.find((r) => r.id === refundId);
  if (!refund) return Promise.reject(new Error("Refund not found"));
  if (!["approve", "reject"].includes(decision)) return Promise.reject(new Error(`Unknown decision "${decision}"`));
  if (refund.status !== "pending_approval") {
    return Promise.reject(new Error("This refund has already been reviewed. Refresh to see its latest status."));
  }

  refund.status = decision === "approve" ? "approved" : "rejected";
  refund.decidedAt = new Date().toISOString();
  refund.decision = { reason, message };
  if (decision === "approve") {
    recordTransaction({
      type: "refund",
      amount: refund.amount,
      reference: refund.id,
      party: refund.customer,
      method: refund.method,
    });
  }
  return delay({ id: refund.id, status: refund.status }, 600);
};
// ---------------------------------------------------------------------------
// User management: riders (admin)

const normalizeAdminRider = (rider) => {
  const approvalStatus = rider.approval_status.toLowerCase();
  const fleet = rider.fleet?.name ?? rider.fleet?.business_name ??
    (typeof rider.fleet === "string" ? rider.fleet : null);
  const firstName = rider.first_name ?? "";
  const lastName = rider.last_name ?? "";
  return {
    id: String(rider.rider_id),
    code: `ZRD-${rider.rider_id}`,
    firstName,
    lastName,
    name: [firstName, lastName].filter(Boolean).join(" ") || "Unnamed rider",
    phone: rider.phone_number,
    email: rider.email,
    dateJoined: rider.created_at,
    profile_picture_url: rider.profile_picture_url,
    approvalStatus,
    status: rider.is_active ? (approvalStatus === "approved" ? "active" : approvalStatus) : "suspended",
    riderType: rider.fleet ? "Fleet Rider" : "Independent",
    fleet,
    fleetName: fleet,
    address: [rider.city, rider.state].filter(Boolean).join(", "),
  };
};

export const getAdminRiders = async ({
  page = 1,
  pageSize = 10,
  search,
  status = "all",
  riderType = "all",
  minDeliveries,
} = {}) => {
  if (riderType !== "all" || minDeliveries || ["online", "offline"].includes(status)) {
    throw new Error("Rider type, delivery count and online status filters are still awaiting backend support.");
  }
  const approvalStatus = { pending: "pending", active: "approved", approved: "approved", rejected: "rejected" }[status];
  const isActive = status === "suspended" ? false : status === "active" ? true : undefined;
  const response = await listAdminRiders({ page, pageSize, search, approvalStatus, isActive });
  return normalizeAdminPage(response, normalizeAdminRider, pageSize);
};

export const exportAdminRiders = (filters) => exportAdminPages(getAdminRiders, filters);

export const getRiderDetails = async (id) => {
  const [{ responseDetails: rider }, { responseDetails: verification }] = await Promise.all([
    fetchAdminRider(id),
    fetchAdminRiderVerificationStatus(id),
  ]);
  return {
    ...normalizeAdminRider(rider),
    verification,
    documents: rider.documents.map((document) => ({
      id: document.document,
      title: document.original_filename || document.document.replaceAll("_", " "),
      category: document.document.includes("license") ? "license" : "identity",
      uploadedAt: document.uploaded_at,
      isImage: /\.(png|jpe?g|webp|gif|bmp)$/i.test(document.original_filename ?? ""),
      url: document.url,
      status: document.upload_status?.toLowerCase() ?? (verification.documents_submitted?.[document.document] ? "submitted" : "missing"),
    })),
  };
};

export const submitRiderReview = async ({ riderId, decision, note, reason }) => {
  if (decision === "approve") return approveAdminRider(riderId);
  if (decision === "reject") return rejectAdminRider(riderId, [reason, note].filter(Boolean).join("\n"));
  throw new Error("Requesting more rider information is still awaiting backend support.");
};

// ---------------------------------------------------------------------------
// Rider details sub-resources: profile extras, deliveries, performance, incidents
// ---------------------------------------------------------------------------

const DELIVERY_PLACES = ["Ring Road", "New Benin", "Ugbowo", "Sapele Road", "Airport Road", "Uselu", "Ekenwan Road"];
const DELIVERY_STATUSES = ["delivered", "delivered", "delivered", "in_transit", "cancelled", "delivered"];

const riderDeliveryHistory = (riderId) => {
  const seed = Number(riderId) || 8010;
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(2026, 5, 1);
    d.setDate(d.getDate() + i * 2);
    return {
      id: `GHS${String(seed * 3 + i * 11).padStart(5, "0")}HG`,
      pickup: DELIVERY_PLACES[(seed + i) % DELIVERY_PLACES.length],
      destination: DELIVERY_PLACES[(seed + i * 3 + 1) % DELIVERY_PLACES.length],
      amount: `${(2500 + ((seed + i * 37) % 12) * 250).toLocaleString()}`,
      status: DELIVERY_STATUSES[(seed + i) % DELIVERY_STATUSES.length],
      date: d.toISOString().slice(0, 10),
    };
  });
};

export const getRiderDeliveries = async (riderId, { page = 1, pageSize = 10, search = "" } = {}) => {
  const all = riderDeliveryHistory(riderId);
  const term = search.trim().toLowerCase();
  const matches = term
    ? all.filter((r) =>
        [r.id, r.pickup, r.destination, r.status].some((v) =>
          String(v ?? "").toLowerCase().includes(term)
        )
      )
    : all;
  const start = (page - 1) * pageSize;
  return delay({
    results: matches.slice(start, start + pageSize),
    count: matches.length,
    total: all.length,
    totalPages: Math.max(1, Math.ceil(matches.length / pageSize)),
  });
};

export const getRiderPerformance = async (riderId) => {
  const seed = Number(riderId) || 8010;
  return delay({
    averageRating: Number((4.2 + (seed % 8) * 0.1).toFixed(1)),
    completedDeliveries: 80 + (seed % 40),
    cancellationRate: 88 + (seed % 10),
    avgDeliveryTime: 20 + (seed % 15),
  });
};

const INCIDENT_TITLES = ["Customer Complaint", "Late Delivery", "Package Damage", "Misconduct"];
const INCIDENT_STATUSES = [
  { status: "under_review", statusLabel: "Under Review" },
  { status: "resolved", statusLabel: "Resolved" },
  { status: "open", statusLabel: "Open" },
];

const riderIncidentHistory = (riderId) => {
  const seed = Number(riderId) || 8010;
  const count = 2 + (seed % 4);
  return Array.from({ length: count }, (_, i) => {
    const st = INCIDENT_STATUSES[(seed + i) % INCIDENT_STATUSES.length];
    const d = new Date(2026, 9, 6);
    d.setDate(d.getDate() - i * 5);
    return {
      id: String(3100 + seed + i),
      incidentId: `INC-${3100 + (seed % 100) + i}`,
      title: INCIDENT_TITLES[(seed + i) % INCIDENT_TITLES.length],
      description: "Customer Reported a rude interaction at drop-off",
      category: "Conduct",
      severity: i === 0 ? "Moderate" : "Low",
      ...st,
      date: d.toISOString().slice(0, 10),
      riderName: `Emeka Nwankwo (RDR-2041)`,
      dateReported: "Oct 6, 2026",
      reportedBy: "Customer",
      relatedDelivery: `DLV-${88150 + i}`,
      actionTaken:
        "Rider contacted by support. Awaiting a written statement within 48 hours.",
      resolutionNotes:
        "Decision on a formal warning is pending the rider statement.",
      timeline: [
        {
          label: "Incident reported by customer",
          timestamp: "Oct 6, 2026 - 09:14",
          state: "done",
        },
        {
          label: "Support review started",
          timestamp: "Oct 6, 2025 - 11:40",
          state: "done",
        },
        {
          label: "Awaiting rider statement",
          timestamp: "In progress",
          state: "in_progress",
        },
      ],
      attachments: [
        { name: "Customer complaint.pdf", url: "#" },
        { name: "Call recording.mp3", url: "#" },
      ],
    };
  });
};

export const getRiderIncidents = async (riderId, { page = 1, pageSize = 10 } = {}) => {
  const all = riderIncidentHistory(riderId);
  const start = (page - 1) * pageSize;
  const underReview = all.filter((r) => r.status === "under_review").length;
  return delay({
    results: all.slice(start, start + pageSize),
    count: all.length,
    total: all.length,
    totalPages: Math.max(1, Math.ceil(all.length / pageSize)),
    summary: {
      total: all.length,
      underReview,
      major: 92,
      mostRecent: "Oct 6, 2026",
    },
  });
};

export const updateRiderStatus = ({ riderId, actionId }) => {
  const update = { approve: approveAdminRider, suspend: suspendAdminRider, reactivate: reactivateAdminRider }[actionId];
  return update(riderId);
};

// ---------------------------------------------------------------------------
// Dispatch management (admin)
// TODO: Replace mocks with real endpoints once the backend is ready, e.g.
//   getDispatchOverview     -> api.get("/admin/dispatch/overview/")
//   getUnassignedOrders     -> api.get("/admin/dispatch/orders/", { params: { page, page_size } })
//   getAvailableRiders      -> api.get("/admin/dispatch/riders/available/", { params: { limit } })
//   getFleetAvailability    -> api.get("/admin/dispatch/fleets/availability/")
//   getDispatchOrder        -> api.get(`/admin/dispatch/orders/${orderId}/`)
//   getDispatchSuggestions  -> api.get(`/admin/dispatch/orders/${orderId}/suggestions/`, { params: { kind } })
//   searchDispatchCandidates-> api.get(`/admin/dispatch/orders/${orderId}/candidates/`, { params: { kind, search } })
//   assignOrder             -> api.post(`/admin/dispatch/orders/${orderId}/assign/`, payload)
// Candidates: { id, kind: "rider" | "fleet", name, subtitle, fleet?, distanceKm, etaMinutes, rating, freeRiders? }
// ---------------------------------------------------------------------------

const DISPATCH_FLEETS = [
  { id: "fl-1", name: "Swift Dispatch", freeRiders: 9, totalRiders: 24 },
  { id: "fl-2", name: "Lagos Express", freeRiders: 6, totalRiders: 18 },
  { id: "fl-3", name: "Island Couriers", freeRiders: 3, totalRiders: 15 },
  { id: "fl-4", name: "Metro Riders", freeRiders: 4, totalRiders: 15 },
  { id: "fl-5", name: "Quick Move", freeRiders: 0, totalRiders: 12 },
];

const DISPATCH_RIDERS = [
  ["Emeka Nwankwo", "fl-1", 4.9],
  ["Amara Okafor", "fl-2", 4.8],
  ["Tunde Balogun", "fl-3", 4.7],
  ["Chidi Eze", "fl-4", 4.6],
  ["Bisi Adebayo", "fl-5", 4.5],
  ["John Israel", null, 4.4],
  ["Salem Mike", "fl-1", 4.8],
  ["Emeka John", "fl-1", 4.6],
  ["Ngozi Usman", "fl-2", 4.7],
  ["Ibrahim Bello", null, 4.3],
  ["Kemi Adeyemi", "fl-4", 4.9],
  ["Osas Igbinedion", "fl-3", 4.5],
].map(([name, fleetId, rating], i) => ({
  id: `rd-${i + 1}`,
  name,
  fleetId,
  fleet: DISPATCH_FLEETS.find((f) => f.id === fleetId)?.name ?? "Independent",
  rating,
}));

const PACKAGES = ["Documents", "Food", "Electronics", "Parcel", "Clothing"];
const DISPATCH_ADDRESSES = [
  ["88 Sapele Road", "35 Ikpoba Slope", 6.2],
  ["12 Airport Road", "4 Uselu Market Rd", 4.8],
  ["7 Ring Road", "21 Ugbowo Lagos Rd", 5.5],
  ["40 Ekenwan Road", "9 New Benin Rd", 3.9],
  ["3 Akpakpava St", "18 Siluko Rd", 2.7],
];

let MOCK_UNASSIGNED = Array.from({ length: 8 }, (_, i) => {
  const [pickup, dropoff, distanceKm] = DISPATCH_ADDRESSES[i % DISPATCH_ADDRESSES.length];
  return {
    id: `ORD-${48211 + i}`,
    customer: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i + 3) % LAST_NAMES.length]}`,
    pickup,
    dropoff,
    distanceKm,
    package: PACKAGES[i % PACKAGES.length],
    priority: i % 3 === 0 ? "urgent" : "pending",
  };
});

const findUnassigned = (orderId) => MOCK_UNASSIGNED.find((o) => o.id === orderId);

// Deterministic per-order ranking so each order always shows the same suggestions
const riderCandidatesFor = (order) => {
  const seed = Number(order.id.replace(/\D/g, "")) || 0;
  return DISPATCH_RIDERS.filter((r) => DISPATCH_FLEETS.find((f) => f.id === r.fleetId)?.freeRiders !== 0)
    .map((rider, i) => {
      const distanceKm = Number((1.4 + ((i * 7 + seed) % 12) * 0.35).toFixed(1));
      return {
        id: rider.id,
        kind: "rider",
        name: rider.name,
        fleet: rider.fleet,
        rating: rider.rating,
        distanceKm,
        etaMinutes: Math.round(30 + distanceKm * 3 + order.distanceKm),
      };
    })
    .sort((a, b) => a.etaMinutes - b.etaMinutes);
};

const fleetCandidatesFor = (order) =>
  DISPATCH_FLEETS.filter((f) => f.freeRiders > 0)
    .map((fleet, i) => {
      const distanceKm = Number((1.8 + i * 0.6).toFixed(1));
      return {
        id: fleet.id,
        kind: "fleet",
        name: fleet.name,
        freeRiders: fleet.freeRiders,
        rating: Number((4.8 - i * 0.1).toFixed(1)),
        distanceKm,
        etaMinutes: Math.round(34 + distanceKm * 3 + order.distanceKm),
      };
    })
    .sort((a, b) => a.etaMinutes - b.etaMinutes);

const candidatesFor = (order, kind) => (kind === "fleet" ? fleetCandidatesFor(order) : riderCandidatesFor(order));

const withOrder = (orderId, fn) => {
  const order = findUnassigned(orderId);
  return order ? fn(order) : Promise.reject(new Error(`Order ${orderId} is not waiting for dispatch`));
};

export const getDispatchOverview = () => {
  const totalRiders = DISPATCH_FLEETS.reduce((sum, f) => sum + f.totalRiders, 0) + 2; // + independents
  const freeRiders = DISPATCH_RIDERS.length;
  const fleetsWithFree = DISPATCH_FLEETS.filter((f) => f.freeRiders > 0).length;
  return delay({
    unassignedOrders: { value: MOCK_UNASSIGNED.length },
    availableRiders: { value: freeRiders, caption: `of ${totalRiders}` },
    fleetAvailability: {
      value: Math.round((fleetsWithFree / DISPATCH_FLEETS.length) * 100),
      caption: `${fleetsWithFree} of ${DISPATCH_FLEETS.length} fleets have free riders`,
    },
  });
};

export const getUnassignedOrders = ({ page = 1, pageSize = 10 } = {}) =>
  delay(paginate(MOCK_UNASSIGNED, MOCK_UNASSIGNED, page, pageSize));

export const getAvailableRiders = ({ limit = 4 } = {}) =>
  delay({ results: DISPATCH_RIDERS.slice(5, 5 + limit), count: DISPATCH_RIDERS.length });

export const getFleetAvailability = () => delay(DISPATCH_FLEETS.map((f) => ({ ...f })));

export const getDispatchOrder = (orderId) => withOrder(orderId, (order) => delay({ ...order }, 400));

export const getDispatchSuggestions = (orderId, kind = "rider") =>
  withOrder(orderId, (order) => delay(candidatesFor(order, kind).slice(0, 5), 400));

// Everyone free for this order (manual assignment), filtered by name / fleet
export const searchDispatchCandidates = (orderId, { kind = "rider", search = "" } = {}) =>
  withOrder(orderId, (order) =>
    delay(candidatesFor(order, kind).filter((c) => matchesSearch(c, ["name", "fleet"], search)), 300)
  );

// mode: "suggested" | "manual"; reason/note only for manual assignments
export const assignOrder = ({ orderId, kind, candidateId, mode = "suggested", reason, note = "" }) =>
  withOrder(orderId, (order) => {
    const candidate = candidatesFor(order, kind).find((c) => c.id === candidateId);
    if (!candidate) return Promise.reject(new Error("That rider or fleet is no longer available"));
    MOCK_UNASSIGNED = MOCK_UNASSIGNED.filter((o) => o.id !== orderId);
    return delay({ orderId, kind, assignee: candidate, mode, reason, note, assignedAt: new Date().toISOString() }, 700);
  });

// ---------------------------------------------------------------------------
// Order management: deliveries (admin)
// ---------------------------------------------------------------------------

const normalizeDeliveryStatus = (fulfilmentStatus, progress) => {
  const raw = String(progress || fulfilmentStatus || "pending")
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const fulfilment = String(fulfilmentStatus || "")
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (fulfilment.includes("cancel") || raw.includes("cancel")) return "cancelled";
  if (fulfilment.includes("fail") || raw.includes("fail")) return "failed";
  if (
    fulfilment.includes("deliver") ||
    fulfilment.includes("complet") ||
    raw.includes("deliver") ||
    raw.includes("complet")
  ) {
    return "delivered";
  }
  if (raw.includes("transit")) return "in_transit";
  if (raw.includes("pick")) return "picked_up";
  if (raw.includes("assign") || raw.includes("accept")) return "assigned";
  if (fulfilment.includes("pend") || raw.includes("pend")) return "pending";
  if (
    fulfilment.includes("progress") ||
    fulfilment.includes("ongoing") ||
    fulfilment.includes("active")
  ) {
    return "in_transit";
  }
  return raw || "pending";
};

const formatPaymentType = (paymentType) => {
  if (!paymentType) return "—";
  const normalized = String(paymentType).toUpperCase();
  const labels = {
    ON_DELIVERY: "On Delivery",
    CASH_ON_DELIVERY: "On Delivery",
    CARD: "Card",
    WALLET: "Wallet",
    TRANSFER: "Bank Transfer",
    BANK_TRANSFER: "Bank Transfer",
  };
  if (labels[normalized]) return labels[normalized];
  return String(paymentType)
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatDeliveryDateTime = (isoValue) => {
  if (!isoValue) return null;
  const d = new Date(isoValue);
  if (Number.isNaN(d.getTime())) return null;
  const datePart = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timePart = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${datePart} · ${timePart}`;
};

const buildDefaultDeliveryTimeline = ({ status, placedTime, riderName, fleetName }) => {
  const stageOrder = ["pending", "assigned", "picked_up", "in_transit", "delivered"];
  const currentIdx = stageOrder.indexOf(status);

  const stepStatus = (stepIdx) => {
    if (status === "cancelled" || status === "failed") {
      return stepIdx === 0 ? "completed" : "pending";
    }
    return currentIdx >= stepIdx ? "completed" : "pending";
  };

  const steps = [
    {
      title: "Order placed",
      description: "Customer placed the delivery request",
      time: placedTime || "—",
      status: "completed",
    },
    {
      title: "Rider assigned",
      description:
        riderName && riderName !== "Unassigned"
          ? `${riderName}${fleetName && fleetName !== "—" ? ` (${fleetName})` : ""}`
          : "Awaiting rider assignment",
      time: stepStatus(1) === "completed" ? "Assigned" : "Upcoming",
      status: stepStatus(1),
    },
    {
      title: "Picked up",
      description:
        stepStatus(2) === "completed" ? "Package collected from the sender" : "Upcoming",
      time: stepStatus(2) === "completed" ? "Completed" : "Not yet",
      status: stepStatus(2),
    },
    {
      title: "In transit",
      description:
        stepStatus(3) === "completed" ? "Rider is heading to the recipient" : "Upcoming",
      time: stepStatus(3) === "completed" ? "In progress" : "Not yet",
      status: stepStatus(3),
    },
  ];

  if (status === "cancelled") {
    steps.push({
      title: "Order cancelled",
      description: "Delivery was cancelled",
      time: "Cancelled",
      status: "cancelled",
    });
  } else if (status === "failed") {
    steps.push({
      title: "Delivery failed",
      description: "Delivery could not be completed",
      time: "Failed",
      status: "failed",
    });
  } else {
    steps.push({
      title: "Delivered",
      description:
        status === "delivered" ? "Package delivered to recipient" : "Upcoming",
      time: status === "delivered" ? "Completed" : "Not yet",
      status: stepStatus(4),
    });
  }

  return steps;
};

export const normalizeAdminDelivery = (delivery) => {
  const id = String(delivery.delivery_id ?? delivery.id ?? "");
  const status = normalizeDeliveryStatus(
    delivery.fulfilment_status ?? delivery.status,
    delivery.progress
  );

  const customerObj =
    typeof delivery.customer === "object" && delivery.customer !== null
      ? delivery.customer
      : null;
  const customerName =
    customerObj?.name ||
    customerObj?.full_name ||
    (typeof delivery.customer === "string" ? delivery.customer : null) ||
    "Unnamed customer";

  const hasRider = Boolean(delivery.rider);
  const riderObj =
    hasRider && typeof delivery.rider === "object" ? delivery.rider : null;
  const riderName = hasRider
    ? riderObj
      ? riderObj.name ||
        [riderObj.first_name, riderObj.last_name].filter(Boolean).join(" ") ||
        "Assigned Rider"
      : String(delivery.rider)
    : "Unassigned";

  const fleetName = hasRider
    ? riderObj?.fleet?.name ||
      riderObj?.fleet?.business_name ||
      (typeof riderObj?.fleet === "string" ? riderObj.fleet : null) ||
      riderObj?.fleet_name ||
      "Independent"
    : "—";

  const riderId = riderObj?.rider_id ?? riderObj?.id ?? null;
  const riderInitials =
    riderName !== "Unassigned"
      ? riderName
          .split(" ")
          .filter(Boolean)
          .map((part) => part[0])
          .slice(0, 2)
          .join("")
          .toUpperCase() || "RD"
      : null;

  const formattedTime = formatDeliveryDateTime(delivery.created_at);

  return {
    id,
    orderId: id,
    deliveryId: id,
    trackingCode: delivery.tracking_code ?? null,
    requestId: delivery.request_id ?? null,
    clientType: delivery.client_type ?? null,
    fulfilmentStatus: delivery.fulfilment_status ?? null,
    progress: delivery.progress ?? null,
    status,
    customer: customerName,
    customerDetails: customerObj,
    rider: riderName,
    fleet: fleetName,
    amount: delivery.total_fee ?? delivery.amount ?? 0,
    paymentType: delivery.payment_type ?? null,
    paymentMethod: formatPaymentType(delivery.payment_type),
    paymentConfirmed: Boolean(delivery.payment_confirmed),
    packageType: delivery.package_name || "—",
    distance:
      delivery.distance_km != null
        ? `${delivery.distance_km} km`
        : delivery.distance || "—",
    pickupAddress: delivery.pickup_address || "—",
    dropoffAddress: delivery.dropoff_address || "—",
    createdAt: delivery.created_at ?? null,
    placedAt: formattedTime ? `Placed ${formattedTime}` : "—",
    sender: {
      name: customerName,
      phone: customerObj?.phone_number || delivery.sender_phone || "—",
      email: customerObj?.email || "—",
      pickupAddress: delivery.pickup_address || "—",
    },
    recipient: {
      name: delivery.receiver_name || "—",
      phone: delivery.receiver_phone || delivery.recipient_phone || "—",
      dropoffAddress: delivery.dropoff_address || "—",
      deliveryNote: delivery.delivery_note || delivery.instructions || "—",
    },
    riderDetails: hasRider
      ? {
          id: riderId != null ? String(riderId) : null,
          name: riderName,
          code: riderObj?.code || (riderId != null ? `ZRD-${riderId}` : "—"),
          fleet: fleetName,
          phone: riderObj?.phone_number || riderObj?.phone || "—",
          rating: riderObj?.rating ?? "—",
          initials: riderInitials,
        }
      : null,
    timeline: buildDefaultDeliveryTimeline({
      status,
      placedTime: formattedTime,
      riderName,
      fleetName,
    }),
  };
};

export const getAdminDeliveries = async ({
  page = 1,
  pageSize = 10,
  search,
  status = "all",
  clientType,
  createdFrom,
  createdTo,
} = {}) => {
  const apiStatus = !status || status === "all" ? undefined : status;
  const loadPage = async ({ page, pageSize }) =>
    normalizeAdminPage(
      await listAdminDeliveries({
        status: apiStatus,
        clientType,
        createdFrom,
        createdTo,
        page,
        pageSize,
      }),
      normalizeAdminDelivery,
      pageSize
    );

  const term = search?.trim();
  if (!term) return loadPage({ page, pageSize });

  // The deliveries endpoint has no documented search parameter; match across pages before paginating.
  const deliveries = await exportAdminPages(loadPage, { pageSize: 20 });
  const matches = deliveries.filter((delivery) =>
    matchesSearch(
      delivery,
      [
        "id",
        "orderId",
        "trackingCode",
        "customer",
        "rider",
        "fleet",
        "packageType",
        "pickupAddress",
        "dropoffAddress",
      ],
      term
    )
  );
  return {
    ...paginate(deliveries, matches, page, pageSize),
    hasNextPage: page * pageSize < matches.length,
  };
};

export const exportAdminDeliveries = (filters) =>
  exportAdminPages(getAdminDeliveries, filters);
