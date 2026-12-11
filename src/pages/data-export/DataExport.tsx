import React, { useState } from "react";
import * as XLSX from "xlsx";
import { toast } from "react-toastify";
import {
    getApplicationLoginReport,
    getregisteredUsersReport,
    getQrTransactionReport,
    getAdminreferralReport,
    getBankDetailsReport,
    getKycReport,
    getProductWiseReport,
    getCategoryReport,
    getErrorTransactionReport,
    getBlockedMemberReport,
    getBlockedMemberQrScanReport,
    getAnomalyTransactionsReport,
    getShockReplacementReport,
    getRedemptionHistory,
    getAdminOtpReport,
} from "../../services/ApiService";
import {
    ReportName,
    buildExportSheetRows,
    mapApplicationLoginRow,
    mapRegisteredUserRow,
    mapQrTransactionRow,
    mapRedemptionRow,
    mapReferralRow,
    mapOtpRow,
    mapBankDetailsRow,
    mapKycRow,
    mapProductWiseRow,
    mapCategoryRow,
    mapErrorTransactionRow,
    mapBlockedMemberRow,
    mapBlockedMemberScanRow,
    mapAnomalyTransactionRow,
    mapShockReplacementRow,
} from "../../utils/reportExport";

// Icons from react-icons
import {
    FiDownload,
    FiFilter,
    FiUserCheck,
    FiUsers,
    FiGrid,
    FiRepeat,
    FiShare2,
    FiKey,
    FiCreditCard,
    FiShield,
    FiPackage,
    FiLayers,
    FiAlertCircle,
    FiUserX,
    FiAlertTriangle,
    FiTool,
    FiX,
} from "react-icons/fi";

/** Date range as typed in the inputs (YYYY-MM-DD, local) */
interface DateRange {
    fromDate: string;
    toDate: string;
}

interface ExportCardConfig {
    id: string;
    // Same as the MIS & Analytics reportName — used for the card title, file name and sheet name
    title: ReportName;
    subtitle: string;
    icon: React.ReactNode;
    // Returns rows already mapped exactly like the MIS & Analytics export
    fetcher: (range: DateRange) => Promise<unknown[]>;
}

// Max rows fetched per report (MIS & Analytics uses the table's total count)
const EXPORT_LIMIT = 10000;

// ---------- date helpers ----------
const startIso = (ymd: string) => new Date(`${ymd}T00:00:00`).toISOString();
const endIso = (ymd: string) => new Date(`${ymd}T23:59:59.999`).toISOString();
/** YYYY-MM-DD → DD-MM-YYYY */
const toDmy = (ymd: string) => ymd.split("-").reverse().join("-");

/** Standard report payload: start of start day → end of end day, local time */
const standardDates = ({ fromDate, toDate }: DateRange) => ({
    ...(fromDate ? { fromDate: startIso(fromDate) } : {}),
    ...(toDate ? { toDate: endIso(toDate) } : {}),
});

export const DataExport: React.FC = () => {
    // Date range filter (YYYY-MM-DD from the date inputs)
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [loadingCards, setLoadingCards] = useState<Record<string, boolean>>({});
    const [isExportingFull, setIsExportingFull] = useState(false);

    const isDateRangeInvalid = !!(fromDate && toDate && fromDate > toDate);
    const hasActiveFilters = !!(fromDate || toDate);

    const clearFilters = () => {
        setFromDate("");
        setToDate("");
    };

    // Stops an export when the range is inverted
    const ensureValidRange = () => {
        if (isDateRangeInvalid) {
            toast.error("End date cannot be before start date");
            return false;
        }
        return true;
    };

    // Report cards — names, API payloads and row mapping match MIS & Analytics.
    // Every fetcher applies the Start/End date range in the format its API expects.
    const exportCards: ExportCardConfig[] = [
        {
            id: "application-login",
            title: "Application Login Report",
            subtitle: "User login activity, dates & devices",
            icon: <FiUserCheck />,
            fetcher: async (range) => {
                const res = await getApplicationLoginReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapApplicationLoginRow);
            },
        },
        {
            id: "registered-users",
            title: "Registered Users Report",
            subtitle: "Registered user profile details & status",
            icon: <FiUsers />,
            fetcher: async (range) => {
                const res = await getregisteredUsersReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapRegisteredUserRow);
            },
        },
        {
            id: "qr-transaction",
            title: "QR Transaction Report",
            subtitle: "QR scan transactions & point allocations",
            icon: <FiGrid />,
            fetcher: async (range) => {
                const res = await getQrTransactionReport({ skip: 0, limit: EXPORT_LIMIT, status: "Success", ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapQrTransactionRow);
            },
        },
        {
            id: "redemptions",
            title: "Redemption Report",
            subtitle: "Reward redemption requests & status",
            icon: <FiRepeat />,
            fetcher: async ({ fromDate: from, toDate: to }) => {
                // Redemption API validates dates as dd-MM-yyyy
                const res = await getRedemptionHistory({
                    skip: 0,
                    limit: EXPORT_LIMIT,
                    ...(from ? { fromDate: toDmy(from) } : {}),
                    ...(to ? { toDate: toDmy(to) } : {}),
                });
                return (res?.data?.reportList || res?.data?.data?.reportList || []).map(mapRedemptionRow);
            },
        },
        {
            id: "referrals",
            title: "Referrals Report",
            subtitle: "User referral invites & points earned",
            icon: <FiShare2 />,
            fetcher: async (range) => {
                const res = await getAdminreferralReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapReferralRow);
            },
        },
        {
            id: "otp",
            title: "OTP Report",
            subtitle: "OTP requests & verification logs",
            icon: <FiKey />,
            fetcher: async ({ fromDate: from, toDate: to }) => {
                // OTP API reads dateFrom/dateTo; send full-day timestamps so the end date is included
                const res = await getAdminOtpReport({
                    page: 1,
                    limit: EXPORT_LIMIT,
                    ...(from ? { dateFrom: startIso(from) } : {}),
                    ...(to ? { dateTo: endIso(to) } : {}),
                });
                // OTP API returns a flat array at res.data.data (not .reportList)
                const raw = Array.isArray(res?.data?.data) ? res.data.data : [];
                return raw.map(mapOtpRow);
            },
        },
        {
            id: "bank-details",
            title: "Bank Details Report",
            subtitle: "Bank account, IFSC & UPI details",
            icon: <FiCreditCard />,
            fetcher: async (range) => {
                const res = await getBankDetailsReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapBankDetailsRow);
            },
        },
        {
            id: "kyc",
            title: "KYC Report",
            subtitle: "User KYC verification status & details",
            icon: <FiShield />,
            fetcher: async (range) => {
                const res = await getKycReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapKycRow);
            },
        },
        {
            id: "product-wise",
            title: "Product Wise Report",
            subtitle: "Product scan count & points breakdown",
            icon: <FiPackage />,
            fetcher: async (range) => {
                const res = await getProductWiseReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapProductWiseRow);
            },
        },
        {
            id: "category",
            title: "Category Report",
            subtitle: "Category scan counts & bonus points",
            icon: <FiLayers />,
            fetcher: async (range) => {
                const res = await getCategoryReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapCategoryRow);
            },
        },
        {
            id: "error-transaction",
            title: "Error Transaction Report",
            subtitle: "Failed scan logs & error diagnostics",
            icon: <FiAlertCircle />,
            fetcher: async (range) => {
                const res = await getErrorTransactionReport({ skip: 0, limit: EXPORT_LIMIT, status: "Failure", ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapErrorTransactionRow);
            },
        },
        {
            id: "blocked-member",
            title: "Blocked Member Report",
            subtitle: "Blocked accounts & activity summary",
            icon: <FiUserX />,
            fetcher: async (range) => {
                const res = await getBlockedMemberReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapBlockedMemberRow);
            },
        },
        {
            id: "blocked-member-scan",
            title: "Blocked Member Scan Report",
            subtitle: "Scan attempts by blocked members",
            icon: <FiGrid />,
            fetcher: async (range) => {
                const res = await getBlockedMemberQrScanReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapBlockedMemberScanRow);
            },
        },
        {
            id: "anomaly-transactions",
            title: "Anomaly Transactions Report",
            subtitle: "Data quality anomalies for review",
            icon: <FiAlertTriangle />,
            fetcher: async (range) => {
                const res = await getAnomalyTransactionsReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapAnomalyTransactionRow);
            },
        },
        {
            id: "shock-replacement",
            title: "Shock Replacement Report",
            subtitle: "Shock absorber replacements & SKUs",
            icon: <FiTool />,
            fetcher: async (range) => {
                const res = await getShockReplacementReport({ skip: 0, limit: EXPORT_LIMIT, ...standardDates(range) });
                return (res?.data?.data?.reportList || []).map(mapShockReplacementRow);
            },
        },
    ];

    // Export single card to CSV or Excel — same rows, sheet name and file name as MIS & Analytics
    const handleExportCard = async (card: ExportCardConfig, format: "csv" | "excel") => {
        if (!ensureValidRange()) return;
        setLoadingCards((prev) => ({ ...prev, [card.id]: true }));
        try {
            const data = await card.fetcher({ fromDate, toDate });
            if (!data || data.length === 0) {
                toast.warn(`No data found for ${card.title}`);
                return;
            }

            const rows = buildExportSheetRows(card.title, data) || [];
            const worksheet = XLSX.utils.json_to_sheet(rows);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

            if (format === "csv") {
                XLSX.writeFile(workbook, `${card.title}.csv`, { bookType: "csv" });
            } else {
                XLSX.writeFile(workbook, `${card.title}.xlsx`, { bookType: "xlsx" });
            }
            toast.success(`${card.title} downloaded successfully (${format.toUpperCase()})`);
        } catch (error) {
            console.error(`Export error for ${card.title}:`, error);
            toast.error(`Failed to export ${card.title}`);
        } finally {
            setLoadingCards((prev) => ({ ...prev, [card.id]: false }));
        }
    };

    // Export Full Pack: one Excel workbook with a sheet per report (sheet named after the MIS report)
    const handleExportFullPack = async () => {
        if (!ensureValidRange()) return;
        setIsExportingFull(true);
        toast.info("Generating full export pack, please wait...");
        try {
            const workbook = XLSX.utils.book_new();
            let addedSheets = 0;

            for (const card of exportCards) {
                try {
                    const data = await card.fetcher({ fromDate, toDate });
                    if (data && data.length > 0) {
                        const rows = buildExportSheetRows(card.title, data) || [];
                        const worksheet = XLSX.utils.json_to_sheet(rows);
                        XLSX.utils.book_append_sheet(workbook, worksheet, card.title.slice(0, 31));
                        addedSheets++;
                    }
                } catch (e) {
                    console.warn(`Could not include ${card.title} in full pack:`, e);
                }
            }

            if (addedSheets === 0) {
                toast.warn("No data available across reports for full pack");
                return;
            }

            XLSX.writeFile(workbook, `ZF ProPoints Full Data Export Pack.xlsx`, { bookType: "xlsx" });
            toast.success("Full data export pack downloaded successfully!");
        } catch (error) {
            console.error("Error generating full pack:", error);
            toast.error("Failed to generate full export pack");
        } finally {
            setIsExportingFull(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50/50 p-4 md:p-6 space-y-6 max-w-[1920px] mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-800">Data Export</h1>
                </div>

                <button
                    onClick={handleExportFullPack}
                    disabled={isExportingFull}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 transition-all text-white text-xs sm:text-sm font-semibold rounded-xl shadow-sm flex items-center gap-2 disabled:opacity-60 justify-center cursor-pointer"
                >
                    <FiDownload className="text-base" />
                    {isExportingFull ? "Generating full pack..." : "Export full pack"}
                </button>
            </div>

            {/* Filter Bar: date range applied to every report and the full pack */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm">
                <div className="flex flex-wrap items-end gap-3">
                    <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-xs uppercase tracking-wider self-center">
                        <FiFilter className="text-sm" />
                        <span>Date Range</span>
                    </div>

                    <label className="flex flex-col gap-1 w-[180px]">
                        <span className="text-[11px] font-semibold text-slate-500">Start Date</span>
                        <input
                            type="date"
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 outline-none focus:border-blue-500"
                            value={fromDate}
                            max={toDate || undefined}
                            onChange={(e) => setFromDate(e.target.value)}
                        />
                    </label>

                    <label className="flex flex-col gap-1 w-[180px]">
                        <span className="text-[11px] font-semibold text-slate-500">End Date</span>
                        <input
                            type="date"
                            className={`w-full px-3 py-1.5 border rounded-lg text-xs text-slate-700 outline-none focus:border-blue-500 ${
                                isDateRangeInvalid ? "border-red-300" : "border-slate-200"
                            }`}
                            value={toDate}
                            min={fromDate || undefined}
                            onChange={(e) => setToDate(e.target.value)}
                        />
                    </label>

                    {hasActiveFilters && (
                        <button
                            onClick={clearFilters}
                            className="px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-all flex items-center gap-1 cursor-pointer"
                        >
                            <FiX className="text-xs" />
                            Clear
                        </button>
                    )}

                    <p className={`text-xs ml-auto self-center ${isDateRangeInvalid ? "text-red-600" : "text-slate-400"}`}>
                        {isDateRangeInvalid
                            ? "End date cannot be before start date"
                            : hasActiveFilters
                                ? "Exports include records within the selected dates"
                                : "No dates selected: exports include all records"}
                    </p>
                </div>
            </div>

            {/* Grid of 15 Report Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {exportCards.map((card) => {
                    const isLoading = !!loadingCards[card.id];

                    return (
                        <div
                            key={card.id}
                            className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                        >
                            {/* Card Header: Icon + Title + Subtitle */}
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg flex-shrink-0">
                                    {card.icon}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-base font-semibold text-gray-800 truncate" title={card.title}>
                                        {card.title}
                                    </h3>
                                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                                        {card.subtitle}
                                    </p>
                                </div>
                            </div>

                            {/* Card Footer: CSV & Excel Buttons */}
                            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100">
                                <button
                                    onClick={() => handleExportCard(card, "csv")}
                                    disabled={isLoading}
                                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50/70 text-green-600 hover:bg-blue-100 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                                >
                                    <FiDownload className="text-xs text-green-600" />
                                    CSV
                                </button>

                                <button
                                    onClick={() => handleExportCard(card, "excel")}
                                    disabled={isLoading}
                                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50/70 text-blue-600 hover:bg-blue-100 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                                >
                                    <FiDownload className="text-xs" />
                                    Excel
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default DataExport;
