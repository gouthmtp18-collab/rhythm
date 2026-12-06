import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  RotateCcw,
  RefreshCw,
  Eye,
  Clock,
  CheckCircle2,
  Truck,
  PackageCheck,
  CreditCard,
  ArrowLeft,
} from "lucide-react";
import { parseJsonResponse } from "../context/apiHelper";

const API_URL = "http://localhost:5000/api/returns";

const RETURN_STATUS_OPTIONS = [
  "ALL",
  "RETURN_REQUESTED",
  "APPROVED",
  "REJECTED",
  "PICKUP_SCHEDULED",
  "PICKED_UP",
  "IN_TRANSIT",
  "RECEIVED_AT_WAREHOUSE",
  "INSPECTED",
  "REFUND_INITIATED",
  "REFUNDED",
  "PICKUP_FAILED",
  "RETURN_CANCELLED",
];

function AdminReturns() {
  const navigate = useNavigate();

  const [returns, setReturns] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    inTransit: 0,
    received: 0,
    refundsPending: 0,
    refunded: 0,
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getToken = () => localStorage.getItem("adminToken");

  const fetchReturns = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();
      if (!token) {
        throw new Error("Admin token not found. Please login again.");
      }

      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }
      if (searchTerm.trim()) {
        params.set("search", searchTerm.trim());
      }
      if (startDate) {
        params.set("startDate", startDate);
      }
      if (endDate) {
        params.set("endDate", endDate);
      }

      const queryString = params.toString();
      const response = await fetch(
        `${API_URL}/admin/all${queryString ? `?${queryString}` : ""}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to load return requests");
      }

      setReturns(Array.isArray(data.returns) ? data.returns : []);
      if (data.stats) {
        setStats(data.stats);
      }
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [endDate, searchTerm, startDate, statusFilter]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  const getStatusBadgeClass = (status) => {
    if (status === "REFUNDED") return "bg-[#193626] text-[#75db9c]";
    if (["REJECTED", "PICKUP_FAILED", "RETURN_CANCELLED"].includes(status)) {
      return "bg-[#3d2020] text-[#ff7777]";
    }
    if (status === "RETURN_REQUESTED") return "bg-[#3b301b] text-[#f2c46d]";
    if (["APPROVED", "INSPECTED", "REFUND_INITIATED"].includes(status)) {
      return "bg-[#1d3045] text-[#79baff]";
    }
    return "bg-[#252b45] text-[#a9aaff]";
  };

  const statCards = [
    { label: "Total Requests", value: stats.total, icon: RotateCcw },
    { label: "Pending Review", value: stats.pending, icon: Clock },
    { label: "Approved", value: stats.approved, icon: CheckCircle2 },
    { label: "In Transit", value: stats.inTransit, icon: Truck },
    { label: "Received", value: stats.received, icon: PackageCheck },
    { label: "Refunds Pending", value: stats.refundsPending, icon: CreditCard },
    { label: "Completed Refunds", value: stats.refunded, icon: CheckCircle2 },
  ];

  return (
    <div className="min-h-screen p-[40px] max-[900px]:p-[25px] max-[550px]:p-[18px] bg-[#0d0d0f] text-[#fff] font-[Arial,Helvetica,sans-serif]">
      {/* HEADER */}
      <div className="flex max-[600px]:flex-col justify-between items-center max-[600px]:items-start gap-[20px] mb-[30px]">
        <div>
          <p className="text-[#888] text-[14px] mb-[10px]">
            Admin / Return Management
          </p>
          <h1 className="text-[32px] max-[550px]:text-[26px] font-bold mb-[8px]">
            Return &amp; Refund Management
          </h1>
          <p className="text-[#999] text-[14px]">
            Review customer returns, schedule pickups, record inspections, and verify refunds.
          </p>
        </div>

        <div className="flex flex-wrap gap-[10px]">
          <button
            type="button"
            onClick={() => navigate("/admin/dashboard")}
            className="flex items-center gap-[8px] py-[11px] px-[16px] bg-[#1a1a1d] border border-[#303034] rounded-[9px] text-white cursor-pointer hover:border-[#ff5145]"
          >
            <ArrowLeft size={16} />
            Dashboard
          </button>

          <button
            type="button"
            onClick={fetchReturns}
            className="flex items-center gap-[9px] py-[11px] px-[18px] bg-[#1a1a1d] border border-[#303034] rounded-[9px] text-white cursor-pointer hover:border-[#ff5145] hover:text-[#ff5145]"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {/* 7 KPI CARDS */}
      <div className="grid grid-cols-4 max-[1100px]:grid-cols-2 max-[550px]:grid-cols-1 gap-[16px] mb-[28px]">
        {statCards.map((card) => {
          const CardIcon = card.icon;
          return (
            <div
              key={card.label}
              className="p-[20px] bg-[#171719] border border-[#29292d] rounded-[13px]"
            >
              <div className="flex items-center justify-between mb-[12px]">
                <span className="text-[#999] text-[13px]">{card.label}</span>
                <div className="w-[38px] h-[38px] flex items-center justify-center bg-[#302020] text-[#ff5145] rounded-[9px]">
                  <CardIcon size={19} />
                </div>
              </div>
              <h2 className="text-[26px] font-bold">{card.value}</h2>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mb-[20px] p-[15px] bg-[#3d2020] border border-[#713333] rounded-[8px] text-[#ff9999]">
          {error}
        </div>
      )}

      {/* FILTER BAR & TABLE */}
      <div className="bg-[#171719] border border-[#29292d] rounded-[14px] overflow-hidden">
        <div className="p-[22px] border-b border-[#29292d] flex flex-col gap-[16px]">
          <div className="flex flex-wrap justify-between items-center gap-[12px]">
            <div>
              <h2 className="text-[20px] font-bold">All Return Requests</h2>
              <p className="text-[#888] text-[13px] mt-[4px]">
                {returns.length} matching request{returns.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 max-[960px]:grid-cols-2 max-[560px]:grid-cols-1 gap-[12px]">
            <div className="flex items-center gap-[10px] px-[13px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-[#888]">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search return ID, order ID, customer, product..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full py-[11px] bg-transparent border-0 outline-none text-white text-[13px]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="p-[11px] bg-[#0d0d0f] text-white border border-[#343438] rounded-[8px] outline-none text-[13px]"
            >
              {RETURN_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st === "ALL" ? "All Return Statuses" : st.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              title="From date"
              className="p-[11px] bg-[#0d0d0f] text-white border border-[#343438] rounded-[8px] outline-none text-[13px]"
            />

            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              title="To date"
              className="p-[11px] bg-[#0d0d0f] text-white border border-[#343438] rounded-[8px] outline-none text-[13px]"
            />
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left min-w-[960px]">
            <thead>
              <tr>
                <th className="p-[16px] text-[#888] text-[13px] font-medium bg-[#121214]">
                  Return ID
                </th>
                <th className="p-[16px] text-[#888] text-[13px] font-medium bg-[#121214]">
                  Order ID
                </th>
                <th className="p-[16px] text-[#888] text-[13px] font-medium bg-[#121214]">
                  Customer
                </th>
                <th className="p-[16px] text-[#888] text-[13px] font-medium bg-[#121214]">
                  Product
                </th>
                <th className="p-[16px] text-[#888] text-[13px] font-medium bg-[#121214]">
                  Reason
                </th>
                <th className="p-[16px] text-[#888] text-[13px] font-medium bg-[#121214]">
                  Refund
                </th>
                <th className="p-[16px] text-[#888] text-[13px] font-medium bg-[#121214]">
                  Status
                </th>
                <th className="p-[16px] text-[#888] text-[13px] font-medium bg-[#121214]">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="8"
                    className="p-[40px] border-t border-[#29292d] text-center text-[#999]"
                  >
                    Loading return requests...
                  </td>
                </tr>
              ) : returns.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    className="p-[40px] border-t border-[#29292d] text-center text-[#888]"
                  >
                    No return requests found.
                  </td>
                </tr>
              ) : (
                returns.map((item) => (
                  <tr key={item._id}>
                    <td className="py-[16px] px-[16px] border-t border-[#29292d] text-[13px] text-[#ff6258] font-semibold">
                      {item.returnId}
                    </td>

                    <td className="py-[16px] px-[16px] border-t border-[#29292d] text-[13px]">
                      {item.orderId?.orderId || "N/A"}
                    </td>

                    <td className="py-[16px] px-[16px] border-t border-[#29292d] text-[13px]">
                      <div className="font-semibold">
                        {item.userId?.name || "Customer"}
                      </div>
                      <div className="text-[11px] text-[#888]">
                        {item.userId?.email || ""}
                      </div>
                    </td>

                    <td className="py-[16px] px-[16px] border-t border-[#29292d] text-[13px] max-w-[200px]">
                      <div className="truncate font-semibold">
                        {item.productId?.name || "Product"}
                      </div>
                      <div className="text-[11px] text-[#888]">
                        Qty: {item.itemQuantity}
                      </div>
                    </td>

                    <td className="py-[16px] px-[16px] border-t border-[#29292d] text-[13px] text-[#ccc]">
                      {item.reason}
                    </td>

                    <td className="py-[16px] px-[16px] border-t border-[#29292d] text-[13px]">
                      <div className="font-bold">
                        ₹
                        {Number(
                          item.refundDetails?.amount || item.refundEligibleAmount || 0
                        ).toLocaleString("en-IN")}
                      </div>
                      <div className="text-[11px] text-[#888]">
                        {item.refundDetails?.status || "NOT_INITIATED"}
                      </div>
                    </td>

                    <td className="py-[16px] px-[16px] border-t border-[#29292d] text-[12px]">
                      <span
                        className={`inline-block py-[6px] px-[10px] rounded-[20px] text-[11px] font-semibold ${getStatusBadgeClass(
                          item.status
                        )}`}
                      >
                        {item.status.replaceAll("_", " ")}
                      </span>
                    </td>

                    <td className="py-[16px] px-[16px] border-t border-[#29292d]">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/returns/${item.returnId}`)}
                        className="inline-flex items-center gap-[6px] py-[8px] px-[12px] bg-[#252528] border border-[#38383c] rounded-[8px] text-white text-[12px] cursor-pointer hover:text-[#ff5145] hover:border-[#ff5145]"
                      >
                        <Eye size={15} />
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminReturns;

