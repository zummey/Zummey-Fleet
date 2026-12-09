import { useAdminAbility } from "../../../auth/useAdminAbility";
import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Eye,
  RefreshCw,
  AlertTriangle,
  X,
  Package,
} from "lucide-react";
import {
  ORDER_STATUS_CONFIG,
  ORDER_FILTER_GROUPS,
  ORDER_QUERY_PARAMS,
  ORDERS_PAGE_SIZE,
  normalizeOrderStatus,
} from "./adminOrders.config";
import AdminStats from "../Dashboard/AdminStats";
import { getTabById } from "../Dashboard/adminDashboard.config";
import {
  useAdminDeliveries,
  useAdminDeliveryCount,
} from "../../../api/admin.queries";
import ErrorBox from "../components/ErrorBox";
import EmptyState from "../components/EmptyState";
import { useTableParams } from "../components/useTableParams";
import OrderFilterPopover from "./components/OrderFilterPopover";
import ReassignRiderModal from "./modals/ReassignRiderModal";
import EscalateIssueModal from "./modals/EscalateIssueModal";
import CancelOrderModal from "./modals/CancelOrderModal";

const AdminOrderManagement = () => {
  const canEdit = useAdminAbility().can("edit", "orders");
  const navigate = useNavigate();

  const table = useTableParams({
    filterGroups: ORDER_FILTER_GROUPS,
    keys: ORDER_QUERY_PARAMS,
  });
  const { page, search, filters } = table;
  const selectedStatus = filters.status || "all";

  // Queries
  const deliveries = useAdminDeliveries({
    page,
    pageSize: ORDERS_PAGE_SIZE,
    search,
    status: selectedStatus,
  });

  // Draft status while the filter popover is open
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState(null);
  const activeDraftStatus = draftStatus ?? selectedStatus;
  const isDraftChanged = draftStatus !== null && draftStatus !== selectedStatus;

  const draftCount = useAdminDeliveryCount(
    { search, status: activeDraftStatus },
    { enabled: isFilterOpen && isDraftChanged }
  );

  // Local optimistic overrides for row modal actions until write endpoints are wired
  const [orderOverrides, setOrderOverrides] = useState({});
  const [openActionRowId, setOpenActionRowId] = useState(null);

  // Modals state
  const [activeModal, setActiveModal] = useState(null); // "reassign" | "escalate" | "cancel"
  const [selectedOrder, setSelectedOrder] = useState(null);

  const rows = useMemo(() => {
    const apiRows = deliveries.data?.results ?? [];
    return apiRows.map((order) =>
      orderOverrides[order.id] ? { ...order, ...orderOverrides[order.id] } : order
    );
  }, [deliveries.data?.results, orderOverrides]);

  const totalPages = deliveries.data?.totalPages ?? 1;
  const totalCount = deliveries.data?.count;

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages && !deliveries.isFetching) {
      table.setPage(newPage);
    }
  };

  // Modal actions
  const handleReassignConfirm = ({ orderId, rider }) => {
    if (!canEdit) return;
    setOrderOverrides((prev) => ({
      ...prev,
      [orderId]: {
        ...prev[orderId],
        status: "assigned",
        rider: rider.name,
        fleet: rider.fleet,
        riderDetails: {
          name: rider.name,
          code: rider.code || "RDR-3012",
          fleet: rider.fleet,
          phone: rider.phone || "08031234567",
          rating: rider.rating || 4.9,
          initials: rider.initials || "RN",
        },
      },
    }));
  };

  const handleEscalateConfirm = ({ orderId, issue, priority }) => {
    if (!canEdit) return;
    setOrderOverrides((prev) => ({
      ...prev,
      [orderId]: {
        ...prev[orderId],
        isEscalated: true,
        escalationMessage: `Issue escalated. ${issue} - ${priority} priority.`,
      },
    }));
  };

  const handleCancelConfirm = ({ orderId, reason }) => {
    if (!canEdit) return;
    setOrderOverrides((prev) => ({
      ...prev,
      [orderId]: {
        ...prev[orderId],
        status: "cancelled",
        cancelledMessage: `Order cancelled. Reason: ${reason}.`,
      },
    }));
  };

  const handleOpenAction = (e, order, modalName) => {
    e.stopPropagation();
    setSelectedOrder(order);
    setActiveModal(modalName);
    setOpenActionRowId(null);
  };

  const handleViewDetails = (order) => {
    navigate(`/order-management/${encodeURIComponent(order.id)}`, {
      state: { order },
    });
  };

  return (
    <div className="space-y-6 font-poppins pb-8">
      {/* Page Title */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-[#1E2A5E]">Order Management</h1>
      </div>

      <AdminStats tab={getTabById("orders")} />

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        {/* Table Top Toolbar */}
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-[#1E2A5E]">All Orders</h2>
            {totalCount != null && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-[#1E2A5E] tabular-nums">
                {totalCount.toLocaleString()}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 relative">
            {/* Search Input */}
            <div className="relative w-64 sm:w-72">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={table.searchInput}
                onChange={(e) => table.setSearchInput(e.target.value)}
                placeholder="Search ID, tracking code, customer..."
                aria-label="Search orders"
                className="w-full pl-10 pr-4 py-2 bg-[#F6F7FA] border-0 rounded-full text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1E2A5E]/20 transition-all"
              />
            </div>

            {/* Filter Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setDraftStatus(null);
                  setIsFilterOpen((open) => !open);
                }}
                className={`flex items-center gap-2 px-4 py-2 border rounded-xl text-xs font-semibold transition-all ${
                  selectedStatus !== "all"
                    ? "bg-[#1E2A5E] text-white border-[#1E2A5E]"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                <Filter size={14} />
                <span>Filter</span>
                {selectedStatus !== "all" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
              </button>

              {/* Popover Filter */}
              <OrderFilterPopover
                isOpen={isFilterOpen}
                onClose={() => {
                  setDraftStatus(null);
                  setIsFilterOpen(false);
                }}
                selectedStatus={activeDraftStatus}
                onSelectStatus={(status) => setDraftStatus(status)}
                onReset={() => {
                  setDraftStatus(null);
                  table.applyFilters({ status: "all" });
                }}
                resultsCount={isDraftChanged ? draftCount.data : totalCount}
                isCounting={isDraftChanged && draftCount.isFetching}
                onApply={() => {
                  if (draftStatus !== null) {
                    table.applyFilters({ status: draftStatus });
                    setDraftStatus(null);
                  }
                }}
              />
            </div>
          </div>
        </div>

        {deliveries.isError ? (
          <div className="p-5">
            <ErrorBox
              title="Error loading orders"
              error={deliveries.error}
              onRetry={deliveries.refetch}
              isRetrying={deliveries.isFetching}
            />
          </div>
        ) : (
          <>
            {/* Orders Table */}
            <div className="overflow-x-auto">
              <table
                className={`w-full text-left transition-opacity ${
                  deliveries.isPlaceholderData ? "opacity-60" : ""
                }`}
              >
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] font-semibold text-gray-400">
                    <th className="py-3.5 px-6">Order ID</th>
                    <th className="py-3.5 px-6">Customer</th>
                    <th className="py-3.5 px-6">Rider</th>
                    <th className="py-3.5 px-6">Fleet</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6">Amount</th>
                    <th className="py-3.5 px-6 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs">
                  {deliveries.isLoading
                    ? Array.from({ length: 6 }).map((_, i) => (
                        <tr key={i} className="animate-pulse">
                          <td className="py-4 px-6">
                            <div className="space-y-1.5">
                              <div className="h-3.5 w-28 rounded bg-gray-200" />
                              <div className="h-2.5 w-20 rounded bg-gray-100" />
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="h-3.5 w-24 rounded bg-gray-200" />
                          </td>
                          <td className="py-4 px-6">
                            <div className="h-3.5 w-20 rounded bg-gray-200" />
                          </td>
                          <td className="py-4 px-6">
                            <div className="h-3.5 w-20 rounded bg-gray-200" />
                          </td>
                          <td className="py-4 px-6">
                            <div className="h-6 w-20 rounded-full bg-gray-200" />
                          </td>
                          <td className="py-4 px-6">
                            <div className="h-3.5 w-16 rounded bg-gray-200" />
                          </td>
                          <td className="py-4 px-6">
                            <div className="ml-auto h-8 w-8 rounded-lg bg-gray-200" />
                          </td>
                        </tr>
                      ))
                    : rows.map((order) => {
                        const normStatus = normalizeOrderStatus(order.status);
                        const statusConfig =
                          ORDER_STATUS_CONFIG[normStatus] ||
                          ORDER_STATUS_CONFIG.pending;
                        const isActionOpen = openActionRowId === order.id;

                        return (
                          <tr
                            key={order.id}
                            onClick={() => handleViewDetails(order)}
                            className="hover:bg-slate-50/70 transition-colors cursor-pointer group"
                          >
                            {/* Order ID */}
                            <td className="py-4 px-6">
                              <p className="font-semibold text-gray-900 group-hover:text-[#1E2A5E] whitespace-nowrap">
                                {order.orderId || order.id}
                              </p>
                              {order.trackingCode && (
                                <p className="text-[11px] text-gray-400 whitespace-nowrap">
                                  {order.trackingCode}
                                </p>
                              )}
                            </td>

                            {/* Customer */}
                            <td className="py-4 px-6 font-semibold text-gray-800 whitespace-nowrap">
                              {order.customer}
                            </td>

                            {/* Rider */}
                            <td className="py-4 px-6 whitespace-nowrap">
                              {order.rider === "Unassigned" ? (
                                <span className="text-[#3B82F6] font-medium">
                                  Unassigned
                                </span>
                              ) : (
                                <span className="font-semibold text-gray-800">
                                  {order.rider}
                                </span>
                              )}
                            </td>

                            {/* Fleet */}
                            <td className="py-4 px-6 font-semibold text-gray-800 whitespace-nowrap">
                              {order.fleet}
                            </td>

                            {/* Status Badge */}
                            <td className="py-4 px-6 whitespace-nowrap">
                              <span
                                className={`inline-block px-3 py-1 rounded-full text-[11px] font-medium capitalize ${statusConfig.badgeClass}`}
                              >
                                {statusConfig.label}
                              </span>
                            </td>

                            {/* Amount */}
                            <td className="py-4 px-6 font-semibold text-gray-900 whitespace-nowrap tabular-nums">
                              ₦
                              {Number(order.amount ?? 0).toLocaleString(
                                undefined,
                                {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 2,
                                }
                              )}
                            </td>

                            {/* Action Menu button */}
                            <td
                              className="py-4 px-6 text-right relative"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label={`Actions for ${order.orderId || order.id}`}
                                onClick={() =>
                                  setOpenActionRowId(
                                    isActionOpen ? null : order.id
                                  )
                                }
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors ml-auto"
                              >
                                <MoreHorizontal size={18} />
                              </button>

                              {/* Dropdown Menu */}
                              {isActionOpen && (
                                <>
                                  <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setOpenActionRowId(null)}
                                  />
                                  <div className="absolute right-6 top-10 z-20 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 text-left font-poppins animate-fade-in">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleViewDetails(order);
                                        setOpenActionRowId(null);
                                      }}
                                      className="w-full px-3.5 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center gap-2.5 transition-colors font-medium"
                                    >
                                      <Eye
                                        size={14}
                                        className="text-gray-400"
                                      />
                                      <span>View Details</span>
                                    </button>

                                    {canEdit &&
                                      normStatus !== "delivered" &&
                                      normStatus !== "cancelled" &&
                                      normStatus !== "failed" && (
                                        <button
                                          type="button"
                                          onClick={(e) =>
                                            handleOpenAction(
                                              e,
                                              order,
                                              "reassign"
                                            )
                                          }
                                          className="w-full px-3.5 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center gap-2.5 transition-colors font-medium"
                                        >
                                          <RefreshCw
                                            size={14}
                                            className="text-gray-400"
                                          />
                                          <span>Reassign Rider</span>
                                        </button>
                                      )}

                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={(e) =>
                                          handleOpenAction(e, order, "escalate")
                                        }
                                        className="w-full px-3.5 py-2 text-xs text-amber-700 hover:bg-amber-50/60 flex items-center gap-2.5 transition-colors font-medium"
                                      >
                                        <AlertTriangle
                                          size={14}
                                          className="text-amber-500"
                                        />
                                        <span>Escalate Issue</span>
                                      </button>
                                    )}

                                    {canEdit &&
                                      normStatus !== "delivered" &&
                                      normStatus !== "cancelled" && (
                                        <button
                                          type="button"
                                          onClick={(e) =>
                                            handleOpenAction(e, order, "cancel")
                                          }
                                          className="w-full px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50/60 flex items-center gap-2.5 transition-colors font-medium border-t border-gray-50"
                                        >
                                          <X
                                            size={14}
                                            className="text-rose-500"
                                          />
                                          <span>Cancel Order</span>
                                        </button>
                                      )}
                                  </div>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                </tbody>
              </table>
            </div>

            {!deliveries.isLoading && rows.length === 0 && (
              <div className="p-6">
                <EmptyState
                  icon={Package}
                  title={
                    table.isFiltered ? "No orders match" : "No deliveries yet"
                  }
                  description={
                    table.isFiltered
                      ? "Try a different search term or status filter."
                      : "Deliveries will appear here once customers place orders."
                  }
                  action={
                    table.isFiltered
                      ? {
                          label: "Clear search and filters",
                          onClick: table.clearAll,
                        }
                      : undefined
                  }
                />
              </div>
            )}

            {/* Table Bottom Pagination */}
            {rows.length > 0 && (
              <div className="p-4 px-6 border-t border-gray-100 flex items-center justify-end gap-3 text-xs text-gray-500 font-medium">
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1 || deliveries.isFetching}
                  className="p-1 rounded-md text-gray-400 hover:text-gray-700 disabled:opacity-30 disabled:hover:text-gray-400 transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>

                <span className="text-gray-700 font-semibold px-2 tabular-nums">
                  {page}
                </span>
                <span className="text-gray-400 font-normal">of</span>
                <span className="text-gray-500 tabular-nums">{totalPages}</span>

                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages || deliveries.isFetching}
                  className="p-1 rounded-md text-gray-400 hover:text-gray-700 disabled:opacity-30 disabled:hover:text-gray-400 transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      <ReassignRiderModal
        isOpen={canEdit && activeModal === "reassign"}
        onClose={() => {
          setActiveModal(null);
          setSelectedOrder(null);
        }}
        order={selectedOrder}
        onConfirm={handleReassignConfirm}
      />

      <EscalateIssueModal
        isOpen={canEdit && activeModal === "escalate"}
        onClose={() => {
          setActiveModal(null);
          setSelectedOrder(null);
        }}
        order={selectedOrder}
        onConfirm={handleEscalateConfirm}
      />

      <CancelOrderModal
        isOpen={canEdit && activeModal === "cancel"}
        onClose={() => {
          setActiveModal(null);
          setSelectedOrder(null);
        }}
        order={selectedOrder}
        onConfirm={handleCancelConfirm}
      />
    </div>
  );
};

export default AdminOrderManagement;
