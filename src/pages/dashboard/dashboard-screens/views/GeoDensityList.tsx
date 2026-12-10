import React, { useState } from "react";
import { FiAlertCircle, FiChevronDown, FiChevronUp, FiMapPin, FiRefreshCw } from "react-icons/fi";

export interface GeoDensityRow {
    state: string;
    /** Raw count for the state (members or scans) */
    value: number;
    /** Share of the overall total, 0–100 */
    share: number;
    /** Extra lines shown in the hover tooltip */
    details?: string[];
}

interface GeoDensityListProps {
    title: string;
    subtitle?: string;
    /** Label for the total pill, e.g. "65 members" */
    totalLabel?: string;
    rows: GeoDensityRow[];
    /** Bar colour for this chart (one hue per chart) */
    color: string;
    /** Unit used in the row value, e.g. "members" */
    unit: string;
    loading: boolean;
    error: boolean;
    emptyMessage: string;
    onRetry?: () => void;
    /** Rows shown before "Show all" */
    initialCount?: number;
}

const UNKNOWN_COLOR = "#64748B";
const UNKNOWN_STATES = new Set(["unknown", "other", ""]);

const isUnknownState = (state: string) => UNKNOWN_STATES.has((state || "").trim().toLowerCase());

const formatShare = (share: number) =>
    `${Number.isInteger(share) ? share : share.toFixed(share < 10 ? 2 : 1)}%`;

const SkeletonRows: React.FC = () => (
    <div className="space-y-4 animate-pulse">
        {[90, 72, 60, 48, 36, 24].map((w, i) => (
            <div key={i} className="space-y-2">
                <div className="flex justify-between">
                    <div className="h-3 w-28 bg-gray-100 rounded" />
                    <div className="h-3 w-16 bg-gray-100 rounded" />
                </div>
                <div className="h-2.5 bg-gray-100 rounded-full" style={{ width: `${w}%` }} />
            </div>
        ))}
    </div>
);

const GeoDensityList: React.FC<GeoDensityListProps> = ({
    title,
    subtitle,
    totalLabel,
    rows,
    color,
    unit,
    loading,
    error,
    emptyMessage,
    onRetry,
    initialCount = 8,
}) => {
    const [expanded, setExpanded] = useState(false);

    // Bars are scaled to the largest share so states are easy to compare;
    // the label always shows the true share of the total.
    const maxShare = Math.max(...rows.map((r) => r.share || 0), 0);
    const visibleRows = expanded ? rows : rows.slice(0, initialCount);
    const hiddenCount = rows.length - initialCount;

    return (
        <div className="bg-white shadow-md rounded-xl p-6 border border-gray-100 w-full flex flex-col">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
                    {subtitle && !loading && !error && rows.length > 0 && (
                        <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
                    )}
                </div>
                {totalLabel && !loading && !error && rows.length > 0 && (
                    <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-gray-50 border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-700">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                        {totalLabel}
                    </span>
                )}
            </div>

            {/* Body */}
            {loading ? (
                <SkeletonRows />
            ) : error ? (
                <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
                    <FiAlertCircle className="text-2xl text-rose-500" />
                    <p className="text-sm text-gray-600">Couldn't load {title.toLowerCase()}</p>
                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors"
                        >
                            <FiRefreshCw /> Retry
                        </button>
                    )}
                </div>
            ) : rows.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
                    <span className="h-11 w-11 rounded-full bg-gray-50 flex items-center justify-center">
                        <FiMapPin className="text-lg text-gray-400" />
                    </span>
                    <p className="text-sm text-gray-400">{emptyMessage}</p>
                </div>
            ) : (
                <>
                    <ul className="space-y-1">
                        {visibleRows.map((row, idx) => {
                            const unknown = isUnknownState(row.state);
                            const barColor = unknown ? UNKNOWN_COLOR : color;
                            const width = maxShare > 0 ? Math.max((row.share / maxShare) * 100, row.share > 0 ? 2 : 0) : 0;

                            return (
                                <li
                                    key={row.state || idx}
                                    className="group relative rounded-lg px-2 py-2 -mx-2 hover:bg-gray-50 transition-colors"
                                >
                                    <div className="flex items-center justify-between gap-3 text-sm mb-1.5">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <span className="w-5 text-xs font-semibold text-gray-400 tabular-nums text-right shrink-0">
                                                {idx + 1}
                                            </span>
                                            <span
                                                className={`truncate ${
                                                    unknown ? "italic text-gray-500" : "font-medium text-gray-800"
                                                }`}
                                            >
                                                {unknown ? "Location not set" : row.state}
                                            </span>
                                        </div>
                                        <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                                            <span className="text-xs text-gray-500">
                                                {row.value.toLocaleString()}
                                            </span>
                                            <span className="w-14 text-right text-sm font-semibold text-gray-800">
                                                {formatShare(row.share)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="ml-7 h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all duration-700 ease-out"
                                            style={{
                                                width: `${width}%`,
                                                backgroundColor: barColor,
                                                backgroundImage: unknown
                                                    ? "repeating-linear-gradient(45deg, rgba(255,255,255,0.35) 0 3px, transparent 3px 7px)"
                                                    : undefined,
                                            }}
                                        />
                                    </div>

                                    {/* Hover tooltip */}
                                    <div className="pointer-events-none absolute right-2 bottom-full mb-1 z-10 hidden group-hover:block">
                                        <div className="rounded-lg bg-gray-900 text-white text-xs px-3 py-2 shadow-lg whitespace-nowrap">
                                            <p className="font-semibold mb-0.5">{unknown ? "Location not set" : row.state}</p>
                                            <p className="text-gray-300">
                                                {row.value.toLocaleString()} {unit} · {formatShare(row.share)} of total
                                            </p>
                                            {row.details?.map((d) => (
                                                <p key={d} className="text-gray-300">{d}</p>
                                            ))}
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>

                    {hiddenCount > 0 && (
                        <button
                            type="button"
                            onClick={() => setExpanded((v) => !v)}
                            className="mt-4 self-center inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                        >
                            {expanded ? (
                                <>Show less <FiChevronUp /></>
                            ) : (
                                <>Show all {rows.length} states <FiChevronDown /></>
                            )}
                        </button>
                    )}
                </>
            )}
        </div>
    );
};

export default GeoDensityList;
