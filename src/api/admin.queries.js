import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getAdminDashboardStats,
  getFleetOwners,
  getFleetDetails,
  getFleetRiders,
  getFleetPerformance,
  getCustomers,
  getCustomerDetails,
  getCustomerOrders,
  getCustomerComplaints,
  getCustomerPayments,
  getAdminRiders,
  getRiderDetails,
  getRiderDeliveries,
  getRiderPerformance,
  getRiderIncidents,
  getFinanceOverview,
  getRevenueSeries,
  getTransactions,
  getPayouts,
  getRefunds,
  getDispatchOverview,
  getUnassignedOrders,
  getAvailableRiders,
  getFleetAvailability,
  getDispatchOrder,
  getDispatchSuggestions,
  searchDispatchCandidates,
  getAdminDeliveries,
} from "./admin.service";

export const useAdminDashboardStats = (tab) => {
  return useQuery({
    queryKey: ["admin", "dashboard", "stats", tab],
    queryFn: ({ signal }) => getAdminDashboardStats(tab, { signal }),
    enabled: Boolean(tab),
    staleTime: 1000 * 60 * 5, // Data stays fresh for 5 minutes
    refetchInterval: 60 * 1000, // Refetch every 1 minute
    retry: 2,
  });
};

export const useFleetOwners = ({ page, pageSize, search, approvalStatus }) => {
  return useQuery({
    queryKey: ["admin", "fleets", { page, pageSize, search, approvalStatus }],
    queryFn: ({ signal }) => getFleetOwners({ page, pageSize, search, approvalStatus, signal }),
    staleTime: 2 * 60 * 1000,
  });
};

export const useFleetDetails = (fleetId, select) => {
  return useQuery({
    queryKey: ["admin", "fleets", fleetId],
    queryFn: ({ signal }) => getFleetDetails(fleetId, { signal }),
    enabled: !!fleetId,
    staleTime: 2 * 60 * 1000,
    retry: 1,
    select,
  });
};

export const useFleetRiders = (fleetId, { page, pageSize, search }) => {
  return useQuery({
    queryKey: ["admin", "fleets", fleetId, "riders", { page, pageSize, search }],
    queryFn: ({ signal }) => getFleetRiders(fleetId, { page, pageSize, search, signal }),
    enabled: !!fleetId,
    staleTime: 2 * 60 * 1000,
  });
};

export const useFleetPerformance = (fleetId) => {
  return useQuery({
    queryKey: ["admin", "fleets", fleetId, "performance"],
    queryFn: () => getFleetPerformance(fleetId),
    enabled: !!fleetId,
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });
};

export const useCustomers = ({ page, pageSize, search, status, minOrders }) => {
  return useQuery({
    queryKey: ["admin", "customers", "list", { page, pageSize, search, status, minOrders }],
    queryFn: () => getCustomers({ page, pageSize, search, status, minOrders }),
    placeholderData: keepPreviousData, // keep the table visible while the next page/filter loads
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });
};

// Result count for a not-yet-applied filter selection ("Show N Results")
export const useCustomerCount = ({ search, status, minOrders }, { enabled = true } = {}) => {
  return useQuery({
    queryKey: ["admin", "customers", "count", { search, status, minOrders }],
    // TODO: swap for a dedicated count endpoint if the backend provides one
    queryFn: () => getCustomers({ page: 1, pageSize: 1, search, status, minOrders }),
    select: (data) => data.count,
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 2 * 60 * 1000,
  });
};

export const useCustomerDetails = (customerId) => {
  return useQuery({
    queryKey: ["admin", "customers", "detail", customerId],
    queryFn: () => getCustomerDetails(customerId),
    enabled: !!customerId,
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });
};

// Order / complaint / payment history tabs share one shape: { results, count, total, totalPages }
const CUSTOMER_HISTORY_FETCHERS = {
  orders: getCustomerOrders,
  complaints: getCustomerComplaints,
  payments: getCustomerPayments,
};

export const useCustomerHistory = (customerId, kind, { page, pageSize, search }) => {
  return useQuery({
    queryKey: ["admin", "customers", "detail", customerId, kind, { page, pageSize, search }],
    queryFn: () => CUSTOMER_HISTORY_FETCHERS[kind](customerId, { page, pageSize, search }),
    enabled: !!customerId,
    placeholderData: keepPreviousData,
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });
};

export const useAdminRiders = ({ page, pageSize, search, status, riderType, minDeliveries }) => {
  return useQuery({
    queryKey: ["admin", "riders", "list", { page, pageSize, search, status, riderType, minDeliveries }],
    queryFn: () => getAdminRiders({ page, pageSize, search, status, riderType, minDeliveries }),
    placeholderData: keepPreviousData,
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });
};

export const useAdminRiderCount = (
  { search, status, riderType, minDeliveries },
  { enabled = true } = {}
) => {
  return useQuery({
    queryKey: ["admin", "riders", "count", { search, status, riderType, minDeliveries }],
    queryFn: () => getAdminRiders({ page: 1, pageSize: 1, search, status, riderType, minDeliveries }),
    select: (data) => data.count,
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 2 * 60 * 1000,
  });
};

export const useAdminRiderDetails = (riderId) => {
  return useQuery({
    queryKey: ["admin", "riders", "detail", riderId],
    queryFn: () => getRiderDetails(riderId),
    enabled: !!riderId,
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });
};

export const useRiderDeliveries = (riderId, { page, pageSize, search } = {}) => {
  return useQuery({
    queryKey: ["admin", "riders", "deliveries", riderId, { page, pageSize, search }],
    queryFn: () => getRiderDeliveries(riderId, { page, pageSize, search }),
    enabled: !!riderId,
    placeholderData: keepPreviousData,
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });
};

export const useRiderPerformance = (riderId) => {
  return useQuery({
    queryKey: ["admin", "riders", "performance", riderId],
    queryFn: () => getRiderPerformance(riderId),
    enabled: !!riderId,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
};

export const useRiderIncidents = (riderId, { page, pageSize } = {}) => {
  return useQuery({
    queryKey: ["admin", "riders", "incidents", riderId, { page, pageSize }],
    queryFn: () => getRiderIncidents(riderId, { page, pageSize }),
    enabled: !!riderId,
    placeholderData: keepPreviousData,
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });
};

// ---- Finance & Reports ------------------------------------------------------

export const useFinanceOverview = () => {
  return useQuery({
    queryKey: ["admin", "finance", "overview"],
    queryFn: getFinanceOverview,
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });
};

// range: "7d" | "30d" | "12m"
export const useRevenueSeries = (range) => {
  return useQuery({
    queryKey: ["admin", "finance", "revenue", range],
    queryFn: () => getRevenueSeries(range),
    placeholderData: keepPreviousData, // keep the old bars while the new range loads
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });
};

export const useTransactions = ({ page, pageSize, search, type, status }) => {
  return useQuery({
    queryKey: ["admin", "finance", "transactions", "list", { page, pageSize, search, type, status }],
    queryFn: () => getTransactions({ page, pageSize, search, type, status }),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    retry: 2,
  });
};

// Result count for a not-yet-applied filter selection ("Show N Results")
export const useTransactionCount = ({ search, type, status }, { enabled = true } = {}) => {
  return useQuery({
    queryKey: ["admin", "finance", "transactions", "count", { search, type, status }],
    // TODO: swap for a dedicated count endpoint if the backend provides one
    queryFn: () => getTransactions({ page: 1, pageSize: 1, search, type, status }),
    select: (data) => data.count,
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
};

export const usePayouts = ({ page, pageSize }) => {
  return useQuery({
    queryKey: ["admin", "finance", "payouts", { page, pageSize }],
    queryFn: () => getPayouts({ page, pageSize }),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    retry: 2,
  });
};

export const useRefunds = ({ page, pageSize }) => {
  return useQuery({
    queryKey: ["admin", "finance", "refunds", { page, pageSize }],
    queryFn: () => getRefunds({ page, pageSize }),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    retry: 2,
  });
};

// ---- Dispatch management ----------------------------------------------------

export const useDispatchOverview = () => {
  return useQuery({
    queryKey: ["admin", "dispatch", "overview"],
    queryFn: getDispatchOverview,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000, // availability changes quickly
    retry: 2,
  });
};

export const useUnassignedOrders = ({ page, pageSize }) => {
  return useQuery({
    queryKey: ["admin", "dispatch", "orders", { page, pageSize }],
    queryFn: () => getUnassignedOrders({ page, pageSize }),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    retry: 2,
  });
};

export const useAvailableRiders = ({ limit }) => {
  return useQuery({
    queryKey: ["admin", "dispatch", "riders", { limit }],
    queryFn: () => getAvailableRiders({ limit }),
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    retry: 2,
  });
};

export const useFleetAvailability = () => {
  return useQuery({
    queryKey: ["admin", "dispatch", "fleets"],
    queryFn: getFleetAvailability,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    retry: 2,
  });
};

export const useDispatchOrder = (orderId) => {
  return useQuery({
    queryKey: ["admin", "dispatch", "order", orderId],
    queryFn: () => getDispatchOrder(orderId),
    enabled: !!orderId,
    staleTime: 30 * 1000,
    retry: 1,
  });
};

// kind: "rider" | "fleet"
export const useDispatchSuggestions = (orderId, kind) => {
  return useQuery({
    queryKey: ["admin", "dispatch", "order", orderId, "suggestions", kind],
    queryFn: () => getDispatchSuggestions(orderId, kind),
    enabled: !!orderId,
    staleTime: 30 * 1000,
    retry: 1,
  });
};

export const useDispatchCandidates = (orderId, { kind, search }, { enabled = true } = {}) => {
  return useQuery({
    queryKey: ["admin", "dispatch", "order", orderId, "candidates", { kind, search }],
    queryFn: () => searchDispatchCandidates(orderId, { kind, search }),
    enabled: !!orderId && enabled,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    retry: 1,
  });
};

// ---- Order management (deliveries) ------------------------------------------

export const useAdminDeliveries = ({
  page,
  pageSize,
  search,
  status,
  clientType,
  createdFrom,
  createdTo,
}) => {
  return useQuery({
    queryKey: [
      "admin",
      "deliveries",
      "list",
      { page, pageSize, search, status, clientType, createdFrom, createdTo },
    ],
    queryFn: () =>
      getAdminDeliveries({
        page,
        pageSize,
        search,
        status,
        clientType,
        createdFrom,
        createdTo,
      }),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    retry: 2,
  });
};

export const useAdminDeliveryCount = (
  { search, status, clientType, createdFrom, createdTo },
  { enabled = true } = {}
) => {
  return useQuery({
    queryKey: [
      "admin",
      "deliveries",
      "count",
      { search, status, clientType, createdFrom, createdTo },
    ],
    queryFn: () =>
      getAdminDeliveries({
        page: 1,
        pageSize: 1,
        search,
        status,
        clientType,
        createdFrom,
        createdTo,
      }),
    select: (data) => data.count,
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
};
