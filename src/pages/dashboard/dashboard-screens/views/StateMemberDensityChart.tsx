import React, { useCallback, useEffect, useState } from "react";
import { getStateMemberDensity } from "../../../../services/ApiService";
import GeoDensityList, { GeoDensityRow } from "./GeoDensityList";

interface StateDensityItem {
    state: string;
    memberCount: number;
    formattedCount: string;
    /** Share of total members across all states (0–100) */
    percentage: number;
    totalMembers?: number;
}

const StateMemberDensityChart: React.FC = () => {
    const [states, setStates] = useState<StateDensityItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError(false);
            const res = await getStateMemberDensity();
            const apiData = res?.data?.data;
            setStates(
                Array.isArray(apiData)
                    ? [...apiData].sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0))
                    : []
            );
        } catch (err) {
            console.error("Error fetching state member density:", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const totalMembers =
        states[0]?.totalMembers ?? states.reduce((sum, s) => sum + (s.memberCount || 0), 0);

    const rows: GeoDensityRow[] = states.map((s) => ({
        state: s.state,
        value: s.memberCount || 0,
        share: Number(s.percentage) || 0,
    }));

    return (
        <GeoDensityList
            title="State member density"
            subtitle={`Share of total members across ${states.length} state${states.length === 1 ? "" : "s"}`}
            totalLabel={`${totalMembers.toLocaleString()} members`}
            rows={rows}
            color="#1E64E2"
            unit="members"
            loading={loading}
            error={error}
            emptyMessage="No members registered yet"
            onRetry={fetchData}
        />
    );
};

export default StateMemberDensityChart;
