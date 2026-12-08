import { useAdminDashboardStats } from "../../../api/admin.queries";
import AdminStatCard from "./AdminStatCard";
import AdminStatsSkeleton from "./AdminStatsSkeleton";

const AdminStats = ({ tab }) => {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminDashboardStats(tab.id);
  const gridClass = tab.cards.length >= 4
    ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  if (isLoading) {
    return <AdminStatsSkeleton count={tab.cards.length} gridClass={gridClass} />;
  }

  if (isError && !data) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6">
        <h3 className="mb-2 font-semibold text-red-800">Error loading statistics</h3>
        <p className="text-sm text-red-600">
          {error?.response?.data?.responseMessage || error?.message || "Something went wrong"}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-60"
        >
          {isFetching ? "Retrying..." : "Retry"}
        </button>
      </div>
    );
  }

  return (
    <div className={`grid gap-5 motion-safe:animate-fade-in-up ${gridClass}`}>
      {tab.cards.map((card) => (
        <AdminStatCard key={card.key} card={card} stat={data?.[card.key]} />
      ))}
    </div>
  );
};

export default AdminStats;
