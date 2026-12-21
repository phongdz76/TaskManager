import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiBell } from "react-icons/fi";
import {
  LuBell,
  LuCircleCheck,
  LuListChecks,
  LuSquarePlus,
  LuTrash2,
  LuUserPlus,
} from "react-icons/lu";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import moment from "moment";
import toast from "react-hot-toast";

const getNotificationIcon = (type) => {
  switch (type) {
    case "task_created":
      return {
        Icon: LuSquarePlus,
        cls: "bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400",
      };
    case "task_assigned":
      return {
        Icon: LuUserPlus,
        cls: "bg-indigo-50 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400",
      };
    case "checklist_completed":
      return {
        Icon: LuListChecks,
        cls: "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400",
      };
    case "progress_updated":
      return {
        Icon: LuCircleCheck,
        cls: "bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-400",
      };
    case "task_deleted":
    case "user_deleted":
      return {
        Icon: LuTrash2,
        cls: "bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-400",
      };
    default:
      return {
        Icon: LuBell,
        cls: "bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-gray-300",
      };
  }
};

export default function NotificationDropdown() {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [isClearAllConfirmOpen, setIsClearAllConfirmOpen] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const response = await axiosInstance.get(API_PATHS.NOTIFICATIONS.GET_ALL);
      setNotifications(response.data);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(() => {
      fetchNotifications();
    }, 3000); // Poll every 3 seconds

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAsRead = async (id, isRead) => {
    if (isRead) return;
    try {
      await axiosInstance.put(API_PATHS.NOTIFICATIONS.MARK_AS_READ(id));
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await axiosInstance.put(API_PATHS.NOTIFICATIONS.MARK_ALL_AS_READ);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success("All notifications marked as read");
    } catch (error) {
      console.error("Error marking all as read:", error);
      toast.error("Failed to mark all notifications as read");
    }
  };

  const handleClearAllNotifications = async () => {
    if (notifications.length === 0 || isClearingAll) return;

    try {
      setIsClearingAll(true);
      await axiosInstance.delete(API_PATHS.NOTIFICATIONS.CLEAR_ALL);
      setNotifications([]);
      setIsClearAllConfirmOpen(false);
      toast.success("All notifications deleted");
    } catch (error) {
      console.error("Error clearing notifications:", error);
      toast.error("Failed to delete notifications");
    } finally {
      setIsClearingAll(false);
    }
  };

  const openClearAllConfirmModal = () => {
    if (notifications.length === 0 || isClearingAll) return;
    setIsClearAllConfirmOpen(true);
  };

  const closeClearAllConfirmModal = () => {
    if (isClearingAll) return;
    setIsClearAllConfirmOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-700 transition duration-200"
        aria-label="Notifications"
      >
        <FiBell className="text-2xl text-gray-700 dark:text-gray-300" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full border-2 border-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-gray-200/90 dark:border-slate-700 z-50 overflow-hidden flex flex-col max-h-[75vh]">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">
                Notifications
              </h3>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-xs font-semibold">
                  {unreadCount}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
                >
                  Mark all as read
                </button>
              )}

              {notifications.length > 0 && (
                <button
                  onClick={openClearAllConfirmModal}
                  disabled={isClearingAll}
                  className="text-xs text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 font-medium disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                >
                  {isClearingAll ? "Clearing..." : "Clear all"}
                </button>
              )}
            </div>
          </div>

          <div className="overflow-y-auto flex-1 thin-scrollbar divide-y divide-gray-100 dark:divide-slate-700/70">
            {notifications.length === 0 ? (
              <div className="py-10 px-6 text-center text-gray-400 dark:text-gray-500 text-sm">
                You have no notifications.
              </div>
            ) : (
              notifications.map((notification) => {
                const { Icon, cls } = getNotificationIcon(notification.type);
                return (
                  <div
                    key={notification._id}
                    onClick={() =>
                      handleMarkAsRead(notification._id, notification.isRead)
                    }
                    className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors duration-150 ${
                      notification.isRead
                        ? "bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/50"
                        : "bg-blue-50/35 dark:bg-blue-900/15 hover:bg-blue-50/70 dark:hover:bg-blue-900/30"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${cls}`}
                    >
                      <Icon className="text-base" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm leading-snug ${
                          notification.isRead
                            ? "text-gray-600 dark:text-gray-300 font-normal"
                            : "text-gray-900 dark:text-gray-100 font-medium"
                        }`}
                      >
                        {notification.message}
                      </p>
                      <span className="text-xs text-gray-400 dark:text-gray-500 mt-1 block">
                        {moment(notification.createdAt).fromNow()}
                      </span>
                    </div>
                    {!notification.isRead && (
                      <span
                        className="w-2 h-2 rounded-full bg-blue-600 mt-2 shrink-0"
                        aria-label="Unread"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {isClearAllConfirmOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4 animate-fade-in"
            onClick={closeClearAllConfirmModal}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl transform transition-all border dark:border-slate-700"
              onClick={(event) => event.stopPropagation()}
            >
              <h3 className="text-xl font-bold mb-2 text-red-600 dark:text-red-500">
                Delete All Notifications
              </h3>
              <p className="mb-6 font-medium text-gray-600 dark:text-gray-300">
                Are you sure you want to delete all notifications? This action
                cannot be undone.
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={closeClearAllConfirmModal}
                  disabled={isClearingAll}
                  className="px-4 py-2 font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  onClick={handleClearAllNotifications}
                  disabled={isClearingAll}
                  className="px-4 py-2 font-medium text-white rounded-lg transition-colors bg-red-600 hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isClearingAll ? "Deleting..." : "Delete all"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
