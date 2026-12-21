import React from "react";
import SideMenu from "./SideMenu";
import { HiOutlineMenu, HiOutlineX, HiOutlineSun, HiOutlineMoon } from "react-icons/hi";
import { useNavigate, useLocation } from "react-router-dom";
import { useContext, useState, useEffect } from "react";
import { MdTaskAlt } from "react-icons/md";
import { LuChevronRight, LuSearch } from "react-icons/lu";
import { UserContext } from "../../context/userContext";
import { useWorkspace } from "../../context/workspaceContext";
import { getAppLanguage } from "../../utils/appLanguage";
import NotificationDropdown from "./NotificationDropdown";
import WorkspaceIcon from "../workspace/WorkspaceIcon";
import CommandPalette from "../workspace/CommandPalette";

export default function NavBar({ activeMenu }) {
  const { user } = useContext(UserContext);
  const { activeWorkspace } = useWorkspace();
  const location = useLocation();
  const [openSideMenu, setOpenSideMenu] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      const savedTheme = localStorage.getItem("theme");
      if (savedTheme) {
        return savedTheme === "dark";
      }
      return false;
    }
    return false;
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDarkMode]);

  const [isVietnamese] = useState(() => getAppLanguage() === "vi");

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  const toggleLanguage = () => {
    if (isVietnamese) {
      document.cookie = "googtrans=/en/en; path=/";
      document.cookie = "googtrans=/en/en; domain=" + window.location.hostname + "; path=/";
    } else {
      document.cookie = "googtrans=/en/vi; path=/";
      document.cookie = "googtrans=/en/vi; domain=" + window.location.hostname + "; path=/";
    }
    window.location.reload();
  };

  const handleGoDashboard = () => {
    if (user?.role === "admin") {
      navigate("/admin/dashboard");
      return;
    }

    if (user?.role === "user") {
      navigate("/user/dashboard");
      return;
    }

    navigate("/login");
  };

  return (
    <div className="flex gap-5 items-center justify-between bg-white dark:bg-slate-800 border-b border-gray-200/50 dark:border-slate-700 backdrop-blur-[2px] px-7 py-4 sticky top-0 z-30 transition-colors duration-300">
      <div className="flex items-center gap-5">
        <button
          className="block lg:hidden text-black dark:text-white"
          onClick={() => {
            setOpenSideMenu(!openSideMenu);
          }}
        >
          {openSideMenu ? (
            <HiOutlineX className="text-2xl" />
          ) : (
            <HiOutlineMenu className="text-2xl" />
          )}
        </button>

        <button
          type="button"
          onClick={handleGoDashboard}
          className="flex items-center gap-2"
          aria-label="Go to dashboard"
        >
          <MdTaskAlt className="text-blue-600 text-3xl" />
          <h2 className="text-lg font-bold text-black dark:text-white">Task Manager</h2>
        </button>

        {activeWorkspace && location.pathname.startsWith("/w/") && (
          <div className="hidden sm:flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 border-l border-gray-200 dark:border-slate-700 pl-4">
            <button
              type="button"
              onClick={() => navigate(`/w/${activeWorkspace.slug}`)}
              className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 font-medium text-gray-700 dark:text-gray-200 transition-colors"
            >
              <WorkspaceIcon
                name={
                  activeWorkspace.icon === "rocket"
                    ? "building"
                    : activeWorkspace.icon
                }
                type="workspace"
                className="text-base text-blue-700 dark:text-blue-400"
              />
              <span>{activeWorkspace.name}</span>
            </button>
            {activeMenu?.startsWith("project:") && (
              <>
                <LuChevronRight className="text-sm text-gray-400" />
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {activeMenu.replace("project:", "")}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* Quick Search (Ctrl+K) */}
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700/60 text-sm text-gray-500 dark:text-gray-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          aria-label="Open command search"
        >
          <LuSearch className="text-base" />
          <span>Search...</span>
          <kbd className="text-xs px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-gray-400">
            Ctrl+K
          </kbd>
        </button>

        {/* Language Toggle Button */}
        <button
          onClick={toggleLanguage}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-blue-100 dark:bg-slate-700 text-blue-600 dark:text-blue-400 font-bold text-xs hover:bg-blue-200 dark:hover:bg-slate-600 transition-colors"
          aria-label="Toggle Language"
        >
          {isVietnamese ? "VN" : "EN"}
        </button>

        {/* Dark Mode Toggle */}
        <button
          onClick={toggleDarkMode}
          className="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          aria-label="Toggle dark mode"
        >
          {isDarkMode ? <HiOutlineMoon className="text-2xl" /> : <HiOutlineSun className="text-2xl" />}
        </button>
        <NotificationDropdown />
      </div>

      {openSideMenu && (
        <div className="fixed top-15.25 -ml-4 bg-white dark:bg-slate-800">
          <SideMenu activeMenu={activeMenu} />
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </div>
  );
}
