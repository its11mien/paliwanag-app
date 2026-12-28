import type { IconType } from "react-icons";
import {
  FiCpu,
  FiDatabase,
  FiGlobe,
  FiLayers,
  FiMonitor,
  FiRefreshCw,
  FiServer,
} from "react-icons/fi";
import type { DataFlowNodeKind } from "@/lib/types/notes.types";

export const DATA_FLOW_NODE_ICONS: Record<DataFlowNodeKind, IconType> = {
  client: FiMonitor,
  api: FiServer,
  database: FiDatabase,
  worker: FiCpu,
  queue: FiLayers,
  retry: FiRefreshCw,
  service: FiGlobe,
};
