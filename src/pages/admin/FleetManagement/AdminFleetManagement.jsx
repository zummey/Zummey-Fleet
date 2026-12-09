import React from "react";
import { useNavigate } from "react-router-dom";
import AdminStatCard from "../Dashboard/AdminStatCard";
import AdminStatsSkeleton from "../Dashboard/AdminStatsSkeleton";
import { getTabById } from "../Dashboard/adminDashboard.config";
import StatusBadge from "../components/StatusBadge";
import RowActionsMenu from "../components/RowActionsMenu";
import Pagination from "../components/Pagination";
import { useTableParams } from "../components/useTableParams";
import { useAdminAbility } from "../../../auth/useAdminAbility";
import ErrorBox from "../components/ErrorBox";
import {
  FLEET_OWNER_COLUMNS,
  FLEET_PAGE_SIZE,
  FLEET_ROW_ACTIONS,
  FLEET_SUMMARY_TAB_ID,
  FLEET_FILTERS,
} from "./adminFleet.config";
import { useAdminDashboardStats, useFleetOwners } from "../../../api/admin.queries";
import CompanyLogo from "../../../assets/avatar.png";

const summaryTab = getTabById(FLEET_SUMMARY_TAB_ID);

const AdminFleetManagement = () => {
  const navigate = useNavigate();
  const canReview = useAdminAbility().can("edit", "fleets");
  const table = useTableParams({ filterGroups: FLEET_FILTERS });
  const { page, search, filters } = table;
  const stats = useAdminDashboardStats(FLEET_SUMMARY_TAB_ID);
  const fleets = useFleetOwners({ page, search, pageSize: FLEET_PAGE_SIZE, approvalStatus: filters.approvalStatus });

  const handleAction = (actionId, fleet) => {
    const path = `/fleet-management/${fleet.id}`;
    navigate(actionId === "review" ? `${path}/review` : path);
  };

  const rows = fleets.data?.results ?? [];
  const totalPages = fleets.data?.totalPages ?? 1;

  return (
    <div className="mb-6 space-y-6 font-poppins">
      <h3 className="text-xl font-semibold text-[#343C6A]">Fleet Management</h3>

      {/* Summary cards (shared with the admin dashboard "Fleet" tab) */}
      {stats.isLoading ? (
        <AdminStatsSkeleton count={summaryTab.cards.length} gridClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {summaryTab.cards.map((card) => (
            <AdminStatCard key={card.key} card={card} stat={stats.data?.[card.key]} />
          ))}
        </div>
      )}

      {/* Fleet owners table */}
      <section className="rounded-2xl bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h4 className="mr-auto text-base font-semibold text-[#343C6A]">Fleet Owners</h4>
          <input
            type="search"
            aria-label="Search fleets"
            placeholder="Search fleets"
            value={table.searchInput}
            onChange={(event) => table.setSearchInput(event.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
          />
          <select
            aria-label="Approval status"
            value={filters.approvalStatus}
            onChange={(event) => table.applyFilters({ approvalStatus: event.target.value })}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
          >
            {FLEET_FILTERS[0].options.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        {fleets.isError ? (
          <ErrorBox
            title="Error loading fleet owners"
            error={fleets.error}
            onRetry={fleets.refetch}
            isRetrying={fleets.isFetching}
          />
        ) : (
          <>
            <div className="no-scrollbar overflow-x-auto">
              <table className={`w-full min-w-[720px] text-left text-sm transition-opacity ${fleets.isPlaceholderData ? "opacity-60" : ""}`}>
                <thead>
                  <tr className="border-b border-gray-100 text-[#718EBF]">
                    {FLEET_OWNER_COLUMNS.map((col) => (
                      <th key={col.key} className="py-3 pr-4 font-medium whitespace-nowrap">
                        {col.label}
                      </th>
                    ))}
                    <th className="relative py-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {fleets.isLoading
                    ? Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i} className="animate-pulse">
                          {FLEET_OWNER_COLUMNS.map((col) => (
                            <td key={col.key} className="py-4 pr-4">
                              <div className="h-4 w-24 rounded bg-gray-200"></div>
                            </td>
                          ))}
                          <td className="py-4">
                            <div className="h-8 w-8 rounded-lg bg-gray-200"></div>
                          </td>
                        </tr>
                      ))
                    : rows.map((fleet) => (
                        <tr key={fleet.id} className="text-[#343C6A] hover:bg-gray-50/60">
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-3">
                              <img src={fleet.logo?.url || CompanyLogo} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                              <span className="font-semibold whitespace-nowrap">{fleet.companyName}</span>
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap">{fleet.contactPerson ?? "—"}</td>
                          <td className="py-3.5 pr-4 tabular-nums">{fleet.ridersCount}</td>
                          <td className="py-3.5 pr-4 tabular-nums">{fleet.vehiclesCount}</td>
                          <td className="py-3.5 pr-4">
                            <StatusBadge status={fleet.approvalStatus} />
                          </td>
                          <td className="py-3.5 text-right">
                            <RowActionsMenu
                              label={`Actions for ${fleet.companyName}`}
                              actions={FLEET_ROW_ACTIONS.filter(({ id }) => id === "view" || (canReview && fleet.approvalStatus === "pending"))}
                              onSelect={(actionId) => handleAction(actionId, fleet)}
                            />
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>

            {!fleets.isLoading && rows.length === 0 && (
              <p className="py-10 text-center text-sm text-gray-400">{table.isFiltered ? "No fleets match your search or filter." : "No fleet owners yet."}</p>
            )}

            <div className="mt-6">
              <Pagination page={page} totalPages={totalPages} onChange={table.setPage} disabled={fleets.isFetching} />
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default AdminFleetManagement;
