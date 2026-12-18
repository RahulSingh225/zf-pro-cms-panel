import React, { useEffect, useRef, useState } from "react";
import * as echarts from "echarts";
import { getRegionalSalesPerformance } from "../../../../services/ApiService";

interface ZoneSalesChartProps {
    filters?: { [key: string]: any };
}

interface ZoneData {
    zone: string;
    amount: number;
    formattedAmount?: string;
}

const ZoneSalesChart: React.FC<ZoneSalesChartProps> = ({ filters }) => {
    const chartRef = useRef<HTMLDivElement>(null);
    const [zones, setZones] = useState<ZoneData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        const fetchData = async () => {
            try {
                setLoading(true);
                const res = await getRegionalSalesPerformance(filters);
                const apiData = res?.data?.data?.regions;
                if (isMounted) {
                    if (Array.isArray(apiData)) {
                        setZones(apiData);
                    } else {
                        setZones([]);
                    }
                }
            } catch (error) {
                console.error("Error fetching zone scans:", error);
                if (isMounted) setZones([]);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchData();
        return () => {
            isMounted = false;
        };
    }, [filters]);

    useEffect(() => {
        if (loading || !chartRef.current || zones.length === 0) return;

        let chart = echarts.getInstanceByDom(chartRef.current);
        if (!chart) {
            chart = echarts.init(chartRef.current);
        }

        const total = zones.reduce((acc, z) => acc + (z.amount || 0), 0);
        const shareOf = (v: number) => (total > 0 ? ((v / total) * 100).toFixed(2) : "0.00");

        const option: echarts.EChartsOption = {
            tooltip: {
                trigger: "item",
                backgroundColor: "#FFFFFF",
                borderColor: "#E2E8F0",
                borderWidth: 1,
                padding: [8, 12],
                textStyle: { color: "#334155", fontSize: 12 },
                extraCssText: "box-shadow: 0 4px 12px rgba(15,23,42,0.08); border-radius: 8px;",
                formatter: (p: any) =>
                    `<div style="font-weight:600;color:#0F172A;margin-bottom:2px">${p.name} Zone</div>` +
                    `Scans: <b>${Number(p.value).toLocaleString()}</b> · ${shareOf(Number(p.value))}%`,
            },
            grid: { left: 8, right: 8, top: 24, bottom: 4, containLabel: true },
            xAxis: {
                type: "category",
                data: zones.map((z) => z.zone),
                axisLine: { lineStyle: { color: "#E2E8F0" } },
                axisTick: { show: false },
                axisLabel: { color: "#475569", fontSize: 12, fontWeight: 500 },
            },
            yAxis: {
                type: "value",
                minInterval: 1,
                axisLabel: {
                    color: "#94A3B8",
                    fontSize: 11,
                    formatter: (val: number) => (val >= 1000 ? `${(val / 1000).toFixed(1)}k` : String(val)),
                },
                splitLine: { lineStyle: { color: "#F1F5F9" } },
            },
            series: [
                {
                    type: "bar",
                    data: zones.map((z) => z.amount),
                    barMaxWidth: 40,
                    itemStyle: { color: "#1E64E2", borderRadius: [4, 4, 0, 0] },
                    emphasis: { itemStyle: { color: "#1A56C4" } },
                    label: {
                        show: true,
                        position: "top",
                        color: "#334155",
                        fontSize: 12,
                        fontWeight: 600,
                        formatter: (p: any) => Number(p.value).toLocaleString(),
                    },
                },
            ],
        };

        chart.setOption(option, true);

        const resizeObserver = new ResizeObserver(() => chart?.resize());
        resizeObserver.observe(chartRef.current);

        return () => {
            resizeObserver.disconnect();
        };
    }, [zones, loading]);

    return (
        <div className="bg-white shadow-sm rounded-xl p-6 border border-gray-100 w-full flex flex-col">
            <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Zone Scans</h2>
                <p className="text-xs text-gray-400 mt-0.5">Successful scans per zone · hover for share</p>
            </div>

            {loading ? (
                <div className="h-72 flex items-center justify-center text-gray-400 text-sm">
                    Loading zone scans...
                </div>
            ) : zones.length === 0 ? (
                <div className="h-72 flex items-center justify-center text-gray-400 text-sm">
                    No zone scans data available
                </div>
            ) : (
                <div ref={chartRef} className="w-full h-72" />
            )}
        </div>
    );
};

export default ZoneSalesChart;
