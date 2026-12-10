import React, { useCallback, useEffect, useState } from "react";
import { getDensityByState } from "../../../../services/ApiService";
import GeoDensityList, { GeoDensityRow } from "./GeoDensityList";

interface StateDensityScore {
    state: string;
    /** Share of total scans across all states (0–100) */
    densityScore: number;
    scanCount?: number;
    totalScans?: number;
    memberCount?: number;
    activeMembers?: number;
    avgScansPerMember?: number;
}

const DensityByStateChart: React.FC = () => {
    const [densityList, setDensityList] = useState<StateDensityScore[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError(false);
            const res = await getDensityByState();
            const apiData = res?.data?.data;
            // Highest → lowest scan density
            setDensityList(
                Array.isArray(apiData)
                    ? [...apiData].sort((a, b) => (b.densityScore || 0) - (a.densityScore || 0))
                    : []
            );
        } catch (err) {
            console.error("Error fetching density by state:", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const totalScans = densityList.reduce((sum, s) => sum + (s.scanCount || 0), 0);
    const statesWithScans = densityList.filter((s) => (s.scanCount || 0) > 0).length;

    // No scans anywhere → show the empty state instead of a list of 0% bars
    const rows: GeoDensityRow[] =
        totalScans === 0
            ? []
            : densityList.map((s) => ({
                  state: s.state,
                  value: s.scanCount || 0,
                  share: Number(s.densityScore) || 0,
                  details: [
                      `${s.activeMembers ?? 0} of ${s.memberCount ?? 0} members scanning`,
                      `${s.avgScansPerMember ?? 0} scans per member`,
                  ],
              }));

    return (
        <GeoDensityList
            title="Density by state"
            subtitle={`Share of total scans · ${statesWithScans} active state${statesWithScans === 1 ? "" : "s"}`}
            totalLabel={`${totalScans.toLocaleString()} scans`}
            rows={rows}
            color="#4F46E5"
            unit="scans"
            loading={loading}
            error={error}
            emptyMessage="No scans recorded yet"
            onRetry={fetchData}
        />
    );
};

export default DensityByStateChart;
