import React from "react";
import {
  LuBuilding2,
  LuRocket,
  LuZap,
  LuBriefcase,
  LuTarget,
  LuBookOpen,
  LuLayers,
  LuStar,
  LuFolder,
  LuCode,
  LuSmartphone,
  LuPalette,
  LuChartBar,
  LuWrench,
  LuFlaskConical,
  LuFileText,
} from "react-icons/lu";

export const WORKSPACE_ICON_OPTIONS = [
  { key: "building", label: "Building", Icon: LuBuilding2 },
  { key: "rocket", label: "Rocket", Icon: LuRocket },
  { key: "zap", label: "Bolt", Icon: LuZap },
  { key: "briefcase", label: "Briefcase", Icon: LuBriefcase },
  { key: "target", label: "Target", Icon: LuTarget },
  { key: "book", label: "Book", Icon: LuBookOpen },
  { key: "layers", label: "Layers", Icon: LuLayers },
  { key: "star", label: "Star", Icon: LuStar },
];

export const PROJECT_ICON_OPTIONS = [
  { key: "folder", label: "Folder", Icon: LuFolder },
  { key: "code", label: "Code", Icon: LuCode },
  { key: "smartphone", label: "Mobile", Icon: LuSmartphone },
  { key: "palette", label: "Design", Icon: LuPalette },
  { key: "chart", label: "Analytics", Icon: LuChartBar },
  { key: "wrench", label: "Ops", Icon: LuWrench },
  { key: "flask", label: "Testing", Icon: LuFlaskConical },
  { key: "file", label: "Docs", Icon: LuFileText },
];

const ICON_MAP = Object.fromEntries(
  [...WORKSPACE_ICON_OPTIONS, ...PROJECT_ICON_OPTIONS].map(({ key, Icon }) => [
    key,
    Icon,
  ]),
);

export function WorkspaceIcon({
  name,
  type = "workspace",
  className = "text-lg",
}) {
  const normalized =
    name === "🏢" || name === "🚀" ? "building" : name === "📁" ? "folder" : name;
  const fallback = type === "project" ? LuFolder : LuBuilding2;
  const IconComponent = ICON_MAP[normalized] || fallback;
  return <IconComponent className={className} />;
}

export default WorkspaceIcon;
