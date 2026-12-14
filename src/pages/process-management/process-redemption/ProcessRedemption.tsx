import React, { useState, useRef, useEffect } from "react";
import CustomTable, { Column } from "../../../components/CustomTable";
import ConfirmRedemption from "../confirm-redemption/ConfirmRedemption";
import ExcelUpload from "../excel-upload/ExcelUpload";
import * as XLSX from "xlsx";
import { toast } from "react-toastify";
import { getRedemptionHistory, updateRedemptionStatus } from "../../../services/ApiService";
import ExporterButton from "../../../components/ExportButton";
import { useAppSelector } from "../../../redux/hooks";
import { ACTIONS, hasActionPermission } from "../../../values/roleModuleRules";

interface ProcessRedemption {
    id: string;
    slno: number;
    redemptionRef: string;
    userName: string;
    userMobile: string;
    userRole: string;
    redeemedPoints: string;
    createdAt: string;
    redemptionMode: string;
    redemptionStatus: string;
}

// UPI / Bank Transfer redemptions are paid out automatically by the backend (Razorpay) and the
// approve/reject API refuses them. Only manually fulfilled modes are listed here.
const MANUAL_REDEMPTION_MODES = ["Market Products"];

const ProcessRedemption: React.FC = () => {
    const [data, setData] = useState<ProcessRedemption[]>([]);
    const [selectedRows, setSelectedRows] = useState<ProcessRedemption[]>([]);
    const [showConfirmPopup, setShowConfirmPopup] = useState(false);
    const [currentAction, setCurrentAction] = useState<"approve" | "reject">("approve");
    const [showExcelUpload, setShowExcelUpload] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const [page, setPage] = useState(1);
    const limit = 10;
    const [totalCount, setTotalCount] = useState(0);
    // Every row here is a Market Products redemption (see MANUAL_REDEMPTION_MODES). The backend enforces
    // the same rule; this only hides the actions from users who cannot perform them.
    const user = useAppSelector((state) => state.user.userData);
    const canProcess = hasActionPermission(user, ACTIONS.MARKET_PRODUCT_REDEMPTION_APPROVAL);

    const fetchRedemptionHistory = async () => {
        try {
            setLoading(true);
            const payload: any = {
                status: ["Pending"],
                redemptionMode: MANUAL_REDEMPTION_MODES,
                skip: (page - 1) * limit,
                limit
            };
            console.log("📤 API PAYLOAD SENT:", payload);
            const res = await getRedemptionHistory(payload);
            console.log("📥 API RESPONSE RECEIVED:", res);
            const formatted: ProcessRedemption[] = res.data.reportList
                .filter((item: any) => MANUAL_REDEMPTION_MODES.includes(item.redemptionMode))
                .map((item: any) => ({
                    id: item.redemptionRef,
                    slno: item.slno,
                    redemptionRef: item.redemptionRef,
                    userName: item.userName,
                    userMobile: item.userMobile,
                    userRole: item.userRole,
                    redeemedPoints: item.redeemedPoints,
                    createdAt: item.createdAt,
                    redemptionMode: item.redemptionMode,
                    redemptionStatus: item.redemptionStatus,
                }));
            setData(formatted);
            setTotalCount(res.data.totalCount);
            setLoading(false);
        } catch (error) {
            setLoading(false);
            toast.error("Something went wrong");
        }
    };

    useEffect(() => {
        fetchRedemptionHistory();
    }, [page]);

    const handleApprove = () => {
        if (!canProcess) return;
        if (selectedRows.length === 0) {
            toast.error("Please select at least one request");
            return;
        }
        setCurrentAction("approve");
        setShowConfirmPopup(true);
    };

    const handleReject = () => {
        if (!canProcess) return;
        if (selectedRows.length === 0) {
            toast.error("Please select at least one request");
            return;
        }

        setCurrentAction("reject");
        setShowConfirmPopup(true);
    };

    const exportData = () => {
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Process Redemption");
        XLSX.writeFile(wb, "process_redemption.xlsx");
    };

    const fileExporter = async () => {
        try {
            const payload: any = {
                status: ["Pending"],
                redemptionMode: MANUAL_REDEMPTION_MODES,
                skip: 0,
                limit: totalCount,
            };
            const res = await getRedemptionHistory(payload);
            const mapped = res.data.reportList
                .filter((item: any) => MANUAL_REDEMPTION_MODES.includes(item.redemptionMode))
                .map((item: any) => ({
                    slno: item.slno,
                    redemptionRef: item.redemptionRef,
                    userName: item.userName,
                    userMobile: item.userMobile,
                    userRole: item.userRole,
                    redeemedPoints: item.redeemedPoints,
                    createdAt: item.createdAt,
                    redemptionMode: item.redemptionMode,
                    redemptionStatus: item.redemptionStatus,
                }));
            return mapped;
        } catch (err) {
            console.error("EXPORT ERROR:", err);
            return [];
        }
    };

    const handleConfirm = async (comments: { [key: string]: string }) => {
        try {
            const apiPayload = {
                payload: selectedRows.map(item => ({
                    redemptionRef: item.redemptionRef,
                    status: currentAction === "approve" ? "Approve" : "Reject",
                    comment: currentAction === "reject" ? (comments[item.redemptionRef] || "") : ""
                }))
            };

            console.log("📤 APPROVE/REJECT API PAYLOAD:", apiPayload);

            const res = await updateRedemptionStatus(apiPayload);

            console.log("📥 APPROVE/REJECT RESPONSE:", res);

            // The API answers 200 even when individual items are refused (code 412 per item).
            const results: any[] = res?.data?.data?.success || [];
            const okCount = results.filter((r) => r?.code === 200).length;
            const refused = results.filter((r) => r?.code !== 200);

            if (okCount > 0) {
                toast.success(
                    `${okCount} request(s) ${currentAction === "approve" ? "approved" : "rejected"} successfully!`
                );
            }
            refused.forEach((r) => toast.error(`${r?.redemptionRef}: ${r?.status || "Failed"}`));

            setShowConfirmPopup(false);
            setSelectedRows([]);
            fetchRedemptionHistory();

        } catch (error: any) {
            console.error("❗ API ERROR:", error);
            toast.error(error?.response?.data?.message || "Failed to process request");
        }
    };


    const downloadExcelFormat = () => {
        const ws = XLSX.utils.json_to_sheet([], {
            header: ["redemptionRef", "status", "comments"]
        });
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Format");
        XLSX.writeFile(wb, "redemption_format.xlsx");
    };

    const columns: Column[] = [
        { key: "slno", label: "SL No" },
        { key: "redemptionRef", label: "Redemption Ref" },
        { key: "userName", label: "User Name" },
        { key: "usermobile", label: "User Mobile" },
        { key: "userRole", label: "Role" },
        { key: "redeemedPoints", label: "Points" },
        { key: "createdAt", label: "Created At" },
        { key: "redemptionMode", label: "Mode" },
        { key: "redemptionStatus", label: "Status" },
    ];

    return (
        <div>

            {/* Action Buttons + Menu */}
            <div className="bg-white rounded-xl shadow p-6 border border-gray-100 mt-6">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">Pending Redemption Requests</h3>
                        {/* <p className="text-xs text-gray-500 mt-1">
                            Market Products only. UPI and Bank Transfer redemptions are paid out automatically.
                        </p>
                        {!canProcess && (
                            <p className="text-xs text-amber-600 mt-1">
                                View only: approving or rejecting Market Products redemptions is restricted to authorized roles.
                            </p>
                        )}
                        {canProcess && selectedRows.length > 0 && (
                            <p className="text-sm text-blue-600 mt-1">
                                {selectedRows.length} selected
                            </p>
                        )} */}
                    </div>

                    <div className="flex items-center space-x-3 relative">
                        {canProcess && (<>
                            <button
                                onClick={handleApprove}
                                disabled={selectedRows.length === 0}
                                className={`px-3 py-1 bg-green-600 text-white text-sm rounded-lg transition ${selectedRows.length === 0 ? "opacity-50 cursor-not-allowed" : "hover:bg-green-700"
                                    }`}
                            >
                                Approve
                            </button>

                            <button
                                onClick={handleReject}
                                disabled={selectedRows.length === 0}
                                className={`px-3 py-1 bg-red-600 text-white text-sm rounded-lg transition ${selectedRows.length === 0 ? "opacity-50 cursor-not-allowed" : "hover:bg-red-700"
                                    }`}
                            >
                                Reject
                            </button>
                        </>)}

                        <ExporterButton
                            exporter={fileExporter}
                            reportName="Process Redemption"
                        />

                        {/* 3 DOTS MENU (bulk approve / reject by Excel) */}
                        {canProcess && (
                            <div className="relative" ref={menuRef}>
                                <button
                                    type="button"
                                    onClick={() => setMenuOpen(!menuOpen)}
                                    aria-label="More options"
                                    className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50"
                                >
                                    <i className="fas fa-ellipsis-v"></i>
                                </button>

                                {menuOpen && (
                                    <div className="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-lg border py-2 z-50">
                                        <button
                                            onClick={() => {
                                                setMenuOpen(false);
                                                setShowExcelUpload(true);
                                            }}
                                            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                                        >
                                            Upload Excel
                                        </button>

                                        <button
                                            onClick={() => {
                                                setMenuOpen(false);
                                                downloadExcelFormat();
                                            }}
                                            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                                        >
                                            Download Format
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <CustomTable
                    columns={columns}
                    data={data}
                    pageSize={limit}
                    totalRows={totalCount}
                    currentPage={page}
                    onPageChange={(newPage) => setPage(newPage)}
                    selectable={canProcess}
                    selectedRows={selectedRows}
                    onSelectionChange={setSelectedRows}
                />
            </div>

            <ConfirmRedemption
                isOpen={canProcess && showConfirmPopup}
                onClose={() => setShowConfirmPopup(false)}
                selectedData={selectedRows}
                action={currentAction}
                onConfirm={handleConfirm}
            />

            <ExcelUpload
                isOpen={canProcess && showExcelUpload}
                onClose={() => setShowExcelUpload(false)}
            />
        </div>
    );
};

export default ProcessRedemption;