import React from "react";
import { useAdminAbility } from "../../../auth/useAdminAbility";
import EmptyState from "../components/EmptyState";
import { useSearchParams } from "react-router-dom";
import StatsTabs from "./StatsTabs";
import AdminStats from "./AdminStats";
import {
  STAT_TABS,
  TAB_QUERY_PARAM,
} from "./adminDashboard.config";

const tabScopes = { fleet: "fleets", financial: "finance", operational: "incidents" };

const AdminDashboard = () => {
  const ability = useAdminAbility();
  const tabs = STAT_TABS.filter(({ id }) => ability.can("read", tabScopes[id] ?? id));
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = tabs.find(({ id }) => id === searchParams.get(TAB_QUERY_PARAM)) ?? tabs[0];

  const handleTabChange = (id) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set(TAB_QUERY_PARAM, id);
        return next;
      },
      { replace: true },
    );
  };

  if (!activeTab) return <EmptyState title="No dashboard statistics available for this role" />;

  return (
    <div className="space-y-6 font-poppins mb-6">
      <StatsTabs
        tabs={tabs}
        activeTab={activeTab.id}
        onChange={handleTabChange}
      />

      <section
        id={`admin-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`admin-tab-${activeTab.id}`}
        className="space-y-4"
      >
        <h3 className="text-lg font-semibold tracking-wide text-[#343C6A] uppercase">
          {activeTab.title}
        </h3>

        <AdminStats key={activeTab.id} tab={activeTab} />
      </section>
    </div>
  );
};

export default AdminDashboard;
