import type { IconType } from "react-icons";
import {
  FiAlertTriangle,
  FiCloud,
  FiCpu,
  FiDatabase,
  FiGlobe,
  FiLayers,
  FiMonitor,
  FiRefreshCw,
  FiServer,
  FiXCircle,
} from "react-icons/fi";
import type { DataFlowNodeKind } from "@/lib/types/notes.types";
import type { DataFlowLane } from "./dataFlowLayout.utils";

export const DATA_FLOW_NODE_ICONS: Record<DataFlowNodeKind, IconType> = {
  client: FiMonitor,
  api: FiServer,
  database: FiDatabase,
  worker: FiCpu,
  queue: FiLayers,
  retry: FiRefreshCw,
  service: FiGlobe,
  actor: FiMonitor,
  ui: FiMonitor,
  logic: FiServer,
  store: FiDatabase,
  external: FiCloud,
};

export interface SwimlaneVisualMeta {
  readonly label: DataFlowLane;
  readonly Icon: IconType;
  readonly topRuleClass: string;
  readonly tintClass: string;
  readonly borderClass: string;
  readonly headerTextClass: string;
  readonly iconChipClass: string;
}

export const SWIMLANE_VISUALS: Record<DataFlowLane, SwimlaneVisualMeta> = {
  "Browser UI": {
    label: "Browser UI",
    Icon: FiMonitor,
    topRuleClass: "border-t-sem-blue-rule",
    tintClass: "bg-sem-blue-bg",
    borderClass: "border-sem-blue-border",
    headerTextClass: "text-sem-blue-text",
    iconChipClass: "border-sem-blue-border bg-sem-blue-bg text-sem-blue-rule",
  },
  API: {
    label: "API",
    Icon: FiServer,
    topRuleClass: "border-t-sem-blue-rule",
    tintClass: "bg-sem-blue-bg",
    borderClass: "border-sem-blue-border",
    headerTextClass: "text-sem-blue-text",
    iconChipClass: "border-sem-blue-border bg-sem-blue-bg text-sem-blue-rule",
  },
  Postgres: {
    label: "Postgres",
    Icon: FiDatabase,
    topRuleClass: "border-t-sem-emerald-rule",
    tintClass: "bg-sem-emerald-bg",
    borderClass: "border-sem-emerald-border",
    headerTextClass: "text-sem-emerald-text",
    iconChipClass:
      "border-sem-emerald-border bg-sem-emerald-bg text-sem-emerald-rule",
  },
  Datastore: {
    label: "Datastore",
    Icon: FiDatabase,
    topRuleClass: "border-t-sem-emerald-rule",
    tintClass: "bg-sem-emerald-bg",
    borderClass: "border-sem-emerald-border",
    headerTextClass: "text-sem-emerald-text",
    iconChipClass:
      "border-sem-emerald-border bg-sem-emerald-bg text-sem-emerald-rule",
  },
  Worker: {
    label: "Worker",
    Icon: FiCpu,
    topRuleClass: "border-t-sem-amber-rule",
    tintClass: "bg-sem-amber-bg",
    borderClass: "border-sem-amber-border",
    headerTextClass: "text-sem-amber-text",
    iconChipClass:
      "border-sem-amber-border bg-sem-amber-bg text-sem-amber-rule",
  },
  "External API": {
    label: "External API",
    Icon: FiCloud,
    topRuleClass: "border-t-sem-violet-rule",
    tintClass: "bg-sem-violet-bg",
    borderClass: "border-sem-violet-border",
    headerTextClass: "text-sem-violet-text",
    iconChipClass:
      "border-sem-violet-border bg-sem-violet-bg text-sem-violet-rule",
  },
};

export const DATA_FLOW_EDGE_ICONS = {
  RETRY: FiAlertTriangle,
  ERROR: FiXCircle,
} as const;
