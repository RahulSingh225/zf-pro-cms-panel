import React, { useEffect, useRef, useState } from "react";
import * as echarts from "echarts";
import { getSalesByCategory } from "../../../../services/ApiService";

interface CategorySalesChartProps {
    filters?: { [key: string]: any };
}

interface CategoryData {
    category: string;
    amount: number;
    formattedAmount?: string;
}

const CategorySalesChart: React.FC<CategorySalesChartProps> = ({ filters }) => {
    const chartRef = useRef<HTMLDivElement>(null);
    const [categories, setCategories] = useState<CategoryData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        const fetchData = async () => {
            try {
                setLoading(true);
                const res = await getSalesByCategory(filters);
                const apiData = res?.data?.data?.categories;
                if (isMounted) {
                    if (Array.isArray(apiData)) {
                        setCategories(apiData);
                    } else {
                        setCategories([]);
                    }
                }
            } catch (error) {
                console.error("Error fetching category scans:", error);
                if (isMounted) setCategories([]);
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
        if (loading || !chartRef.current || categories.length === 0) return;

        let chart = echarts.getInstanceByDom(chartRef.current);
        if (!chart) {
            chart = echarts.init(chartRef.current);
        }

        // Largest on top: echarts draws category axes bottom-up, so reverse a descending sort.
        const sorted = [...categories].sort((x, y) => y.amount - x.amount).reverse();
        const total = sorted.reduce((acc, c) => acc + (c.amount || 0), 0);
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
                    `<div style="font-weight:600;color:#0F172A;margin-bottom:2px">${p.name}</div>` +
                    `Scans: <b>${Number(p.value).toLocaleString()}</b> · ${shareOf(Number(p.value))}%`,
            },
            grid: { left: 8, right: 56, top: 4, bottom: 4, containLabel: true },
            xAxis: {
                type: "value",
                minInterval: 1,
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: { show: false },
                splitLine: { lineStyle: { color: "#F1F5F9" } },
            },
            yAxis: {
                type: "category",
                data: sorted.map((c) => c.category),
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                    color: "#475569",
                    fontSize: 12,
                    fontWeight: 500,
                    width: 130,
                    overflow: "truncate",
                },
            },
            series: [
                {
                    type: "bar",
                    data: sorted.map((c) => c.amount),
                    barMaxWidth: 18,
                    showBackground: true,
                    backgroundStyle: { color: "#F8FAFC", borderRadius: 4 },
                    itemStyle: { color: "#1E64E2", borderRadius: [0, 4, 4, 0] },
                    emphasis: { itemStyle: { color: "#1A56C4" } },
                    label: {
                        show: true,
                        position: "right",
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
    }, [categories, loading]);

    return (
        <div className="bg-white shadow-sm rounded-xl p-6 border border-gray-100 w-full flex flex-col">
            <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Scans by Product Category</h2>
                <p className="text-xs text-gray-400 mt-0.5">Successful scans per category · hover for share</p>
            </div>

            {loading ? (
                <div className="h-72 flex items-center justify-center text-gray-400 text-sm">
                    Loading category scans...
                </div>
            ) : categories.length === 0 ? (
                <div className="h-72 flex items-center justify-center text-gray-400 text-sm">
                    No scans data available by category
                </div>
            ) : (
                <div ref={chartRef} className="w-full" style={{ height: Math.max(220, categories.length * 34) }} />
            )}
        </div>
    );
};

export default CategorySalesChart;
