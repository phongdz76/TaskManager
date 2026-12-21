import React, { useCallback, useContext, useEffect, useState } from "react";
import { UserContext } from "../../context/userContext";
import useUserAuth from "../../hooks/useUserAuth";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import toast from "react-hot-toast";
import {
  FaTasks,
  FaClock,
  FaSpinner,
  FaCheckCircle,
  FaExclamationCircle,
} from "react-icons/fa";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import moment from "moment";
import Pagination from "../../components/Pagination";
import PageContainer from "../../components/common/PageContainer";
import PageLoader from "../../components/common/PageLoader";
import RecentProjectsSection from "../../components/workspace/RecentProjectsSection";
import {
  JIRA_PRIORITY_BADGE_BASE,
  JIRA_PRIORITY_STYLES,
  JIRA_STATUS_STYLES,
  getPriorityLabel,
  getStatusLabel,
} from "../../utils/taskBadge";

const SummaryCard = ({ title, value, icon, bgColor, textColor }) => (
  <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 flex items-center justify-between hover:shadow-lg transition-shadow duration-300">
    <div>
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
        {title}
      </p>
      <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
        {value || 0}
      </h3>
    </div>
    <div className={`p-4 rounded-xl ${bgColor} ${textColor}`}>{icon}</div>
  </div>
);

const PAGE_LIMIT = 10;

const STATUS_STYLES = {
  Pending:
    "bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-500 border-yellow-200 dark:border-yellow-700/50",
  "In-Progress":
    "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-700/50",
  Completed:
    "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-700/50",
};

export default function UserDashboard() {
  useUserAuth();

  const { user } = useContext(UserContext);
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [pieChartData, setPieChartData] = useState([]);
  const [barChartData, setBarChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [updatingTaskId, setUpdatingTaskId] = useState("");

  const getDashboardData = useCallback(
    async (page = currentPage, options = {}) => {
      const { silent = false } = options;

      if (!silent) {
        setLoading(true);
      }

      try {
        const response = await axiosInstance.get(
          `${API_PATHS.TASKS.USER_DASHBOARD_DATA}?page=${page}&limit=${PAGE_LIMIT}`,
        );
        const data = response.data;
        setDashboardData(data);
        setPagination(data.pagination || null);

        if (data.statistics) {
          setPieChartData(
            [
              {
                name: "Pending",
                value: data.statistics.pendingTasks || 0,
                color: "#f59e0b",
              },
              {
                name: "In Progress",
                value: data.statistics.inProgressTasks || 0,
                color: "#3b82f6",
              },
              {
                name: "Completed",
                value: data.statistics.completedTasks || 0,
                color: "#10b981",
              },
            ].filter((item) => item.value > 0),
          );
        }

        if (data.charts?.taskPriorityLevels) {
          setBarChartData([
            {
              name: "Low",
              value: data.charts.taskPriorityLevels["Low"] || 0,
              color: "#10b981",
            },
            {
              name: "Medium",
              value: data.charts.taskPriorityLevels["Medium"] || 0,
              color: "#f59e0b",
            },
            {
              name: "High",
              value: data.charts.taskPriorityLevels["High"] || 0,
              color: "#ef4444",
            },
          ]);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [currentPage],
  );

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    const selectedTask = dashboardData?.recentTasks?.find(
      (task) => task._id === taskId,
    );

    if (!selectedTask || selectedTask.status === newStatus) {
      return;
    }

    setUpdatingTaskId(taskId);

    try {
      await axiosInstance.put(API_PATHS.TASKS.UPDATE_STATUS(taskId), {
        status: newStatus,
      });

      toast.success(`Status changed to ${newStatus}`);
      await getDashboardData(currentPage, { silent: true });
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingTaskId("");
    }
  };

  useEffect(() => {
    getDashboardData(currentPage);
  }, [currentPage, getDashboardData]);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || (pagination && newPage > pagination.totalPages)) return;
    setCurrentPage(newPage);
  };

  const stats = dashboardData?.statistics || {};

  return (
    <DashboardLayout activeMenu="Dashboard">
      <PageContainer>
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
              User Dashboard
            </h1>
            <p className="mt-2 font-medium text-gray-700 dark:text-gray-300">
              {moment().format("dddd, MMMM Do YYYY")}
            </p>
            <p className="mt-2 text-gray-500 dark:text-gray-400">
              Welcome back,{" "}
              <span className="font-medium text-gray-700 dark:text-gray-200">
                {user?.name || user?.username || "User"}
              </span>
              . Here's what's happening today.
            </p>
          </div>
          <button
            onClick={() => getDashboardData(currentPage)}
            className="mt-4 md:mt-0 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shadow-sm flex items-center"
          >
            <FaSpinner className={`mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh Data
          </button>
        </div>

        {loading && !dashboardData ? (
          <PageLoader message="Loading your insights..." />
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
              <SummaryCard
                title="Total Tasks"
                value={stats.totalTasks}
                icon={<FaTasks size={24} />}
                bgColor="bg-indigo-50 dark:bg-indigo-900/30"
                textColor="text-indigo-600 dark:text-indigo-400"
              />
              <SummaryCard
                title="Pending"
                value={stats.pendingTasks}
                icon={<FaClock size={24} />}
                bgColor="bg-yellow-50 dark:bg-yellow-900/30"
                textColor="text-yellow-600 dark:text-yellow-400"
              />
              <SummaryCard
                title="In Progress"
                value={stats.inProgressTasks}
                icon={<FaSpinner size={24} />}
                bgColor="bg-blue-50 dark:bg-blue-900/30"
                textColor="text-blue-600 dark:text-blue-400"
              />
              <SummaryCard
                title="Completed"
                value={stats.completedTasks}
                icon={<FaCheckCircle size={24} />}
                bgColor="bg-green-50 dark:bg-green-900/30"
                textColor="text-green-600 dark:text-green-400"
              />
              <SummaryCard
                title="Overdue"
                value={stats.overdueTasks}
                icon={<FaExclamationCircle size={24} />}
                bgColor="bg-red-50 dark:bg-red-900/30"
                textColor="text-red-600 dark:text-red-400"
              />
            </div>

            <RecentProjectsSection />

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
              {/* Task Distribution Pie Chart */}
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-6">
                  Task Distribution
                </h3>
                <div className="h-72 min-h-75 w-full">
                  {pieChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={70}
                          outerRadius={100}
                          paddingAngle={0}
                          stroke="#ffffff"
                          strokeWidth={2}
                        >
                          {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          contentStyle={{
                            borderRadius: "12px",
                            border: "none",
                            boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
                          }}
                        />
                        <Legend
                          payload={[
                            {
                              value: "Pending",
                              type: "circle",
                              id: "pending",
                              color: "#f59e0b",
                            },
                            {
                              value: "In Progress",
                              type: "circle",
                              id: "inprogress",
                              color: "#3b82f6",
                            },
                            {
                              value: "Completed",
                              type: "circle",
                              id: "completed",
                              color: "#10b981",
                            },
                          ]}
                          wrapperStyle={{ paddingTop: "20px" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                      No data available
                    </div>
                  )}
                </div>
              </div>

              {/* Priority Bar Chart */}
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-6">
                  Tasks by Priority
                </h3>
                <div className="h-72 min-h-75 w-full">
                  {barChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={barChartData}
                        margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#f3f4f6"
                        />
                        <XAxis
                          dataKey="name"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#6b7280", fontWeight: 500 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#6b7280" }}
                        />
                        <RechartsTooltip
                          cursor={{ fill: "#f9fafb" }}
                          contentStyle={{
                            borderRadius: "12px",
                            border: "none",
                            boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
                          }}
                        />
                        <Bar
                          dataKey="value"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={60}
                        >
                          {barChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                      No data available
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Recent Tasks Table */}
            <div className="mt-8 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                  Recent Tasks
                </h3>
                <button
                  onClick={() => navigate("/user/my-tasks")}
                  className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:underline"
                >
                  View All
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-175 table-fixed text-left">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-slate-700 uppercase text-xs tracking-wider text-gray-500 dark:text-gray-400">
                      <th className="pb-4 px-4 font-semibold w-[36%]">Title</th>
                      <th className="pb-4 px-4 font-semibold w-[16%]">
                        Status
                      </th>
                      <th className="pb-4 px-4 font-semibold w-[14%]">
                        Priority
                      </th>
                      <th className="pb-4 px-4 font-semibold w-[16%]">
                        Created
                      </th>
                      <th className="pb-4 px-4 font-semibold w-[18%]">
                        Due Date
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData?.recentTasks?.length > 0 ? (
                      dashboardData.recentTasks.map((task) => (
                        <tr
                          key={task._id}
                          className="border-b border-gray-50 dark:border-slate-700/50 hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors group"
                        >
                          <td className="py-4 px-4 align-top">
                            <p
                              className="text-gray-800 dark:text-gray-100 font-semibold whitespace-normal wrap-break-word leading-6"
                              title={task.title}
                            >
                              {task.title}
                            </p>
                          </td>
                          <td className="py-4 px-4 align-top">
                            <select
                              value={task.status}
                              onChange={(e) =>
                                handleUpdateTaskStatus(task._id, e.target.value)
                              }
                              disabled={updatingTaskId === task._id}
                              className={`notranslate appearance-none px-2.5 py-1 rounded text-xs font-semibold border outline-none transition-colors ${
                                JIRA_STATUS_STYLES[task.status] ||
                                "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-slate-700"
                              } ${
                                updatingTaskId === task._id
                                  ? "cursor-wait opacity-70"
                                  : "cursor-pointer"
                              }`}
                            >
                              <option value="Pending">
                                {getStatusLabel("Pending")}
                              </option>
                              <option value="In-Progress">
                                {getStatusLabel("In-Progress")}
                              </option>
                              <option value="Completed">
                                {getStatusLabel("Completed")}
                              </option>
                            </select>
                          </td>
                          <td className="py-4 px-4 align-top">
                            <span
                              className={`${JIRA_PRIORITY_BADGE_BASE} ${
                                JIRA_PRIORITY_STYLES[task.priority] ||
                                "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-slate-700"
                              }`}
                            >
                              {getPriorityLabel(task.priority)}
                            </span>
                          </td>
                          <td className="py-4 px-4 align-top text-sm text-gray-500 dark:text-gray-400 font-medium">
                            {task.createdAt
                              ? moment(task.createdAt).format("MMM DD, YYYY")
                              : "N/A"}
                          </td>
                          <td className="py-4 px-4 align-top text-sm">
                            <div className="font-medium text-gray-500 dark:text-gray-300">
                              {task.dueDate
                                ? moment(task.dueDate).format("MMM DD, YYYY")
                                : "No due date"}
                            </div>
                            {task.dueDate &&
                              task.status !== "Completed" &&
                              moment(task.dueDate).isBefore(
                                moment(),
                                "day",
                              ) && (
                                <span className="inline-block mt-1 px-2 py-0.5 bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 rounded-lg text-[11px] font-bold tracking-wide uppercase">
                                  Overdue
                                </span>
                              )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="5"
                          className="py-8 text-center text-gray-500 dark:text-gray-400"
                        >
                          No recent tasks found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {pagination && pagination.totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={pagination.totalPages}
                  totalItems={pagination.totalTasks}
                  itemLabel="tasks"
                  onPageChange={handlePageChange}
                  containerClassName="mt-6 pt-4 border-t border-gray-100 dark:border-slate-700"
                />
              )}
            </div>
          </>
        )}
      </PageContainer>
    </DashboardLayout>
  );
}
