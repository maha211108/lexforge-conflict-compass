import { useMemo } from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { Globe, Lock, ShieldCheck } from "lucide-react";
import type { ArchitectureEdgeData, ArchitectureNodeData } from "@/lib/lexforge/types";

type FlowNodeData = {
  spec: ArchitectureNodeData;
  selected: boolean;
  onSelect: (node: ArchitectureNodeData) => void;
};

function ComplianceNode({ data }: NodeProps<Node<FlowNodeData>>) {
  const { spec, selected, onSelect } = data;
  const evidenceCount = spec.supporting_evidence_ids.length;

  return (
    <button
      type="button"
      onClick={() => onSelect(spec)}
      className={`w-[235px] rounded-lg border p-3 text-left transition-colors ${
        selected
          ? "border-cyan bg-accent shadow-lg ring-2 ring-cyan/40"
          : "border-border bg-card hover:border-primary/70"
      }`}
    >
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-cyan" />
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] tracking-wider text-cyan uppercase">{spec.layer}</span>
        <span className="inline-flex items-center gap-1 rounded bg-status-verified/15 px-1.5 py-0.5 font-mono text-[10px] text-status-verified">
          <ShieldCheck className="h-3 w-3" />
          {evidenceCount} ev
        </span>
      </div>
      <p className="mt-1 font-display text-xs font-semibold text-foreground">{spec.component_name}</p>
      <div className="mt-2 space-y-1 border-t border-border/60 pt-1.5 text-[10px] text-muted-foreground">
        <p className="flex items-center gap-1 truncate">
          <Globe className="h-3 w-3 shrink-0 text-primary" />
          <span className="truncate">{spec.processing_location}</span>
        </p>
        <p className="flex items-center gap-1 truncate">
          <Lock className="h-3 w-3 shrink-0 text-violet" />
          <span className="truncate">{spec.security_boundary}</span>
        </p>
      </div>
      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-primary" />
    </button>
  );
}

const nodeTypes = { complianceNode: ComplianceNode };

interface ArchitectureCanvasProps {
  nodes: ArchitectureNodeData[];
  edges: ArchitectureEdgeData[];
  selectedNodeId: string | null;
  onSelectNode: (node: ArchitectureNodeData) => void;
}

export default function ArchitectureCanvas({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
}: ArchitectureCanvasProps) {
  const rfNodes = useMemo<Node<FlowNodeData>[]>(
    () =>
      nodes.map((n) => ({
        id: n.id,
        type: "complianceNode",
        position: n.position ?? { x: 0, y: 0 },
        data: {
          spec: n,
          selected: selectedNodeId === n.id,
          onSelect: onSelectNode,
        },
      })),
    [nodes, selectedNodeId, onSelectNode],
  );

  const rfEdges = useMemo<Edge[]>(
    () =>
      edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.cross_border ? `CROSS-BORDER · ${e.label}` : e.label,
        animated: e.cross_border,
        markerEnd: { type: MarkerType.ArrowClosed, color: e.cross_border ? "#F59E0B" : "#3867E8" },
        style: {
          stroke: e.cross_border ? "#F59E0B" : "#3867E8",
          strokeWidth: e.cross_border ? 2.2 : 1.6,
        },
        labelStyle: {
          fill: e.cross_border ? "#FCD34D" : "#CBD5E1",
          fontSize: 10,
          fontFamily: "IBM Plex Mono, monospace",
        },
        labelBgStyle: {
          fill: "#101B33",
          fillOpacity: 0.9,
        },
      })),
    [edges],
  );

  return (
    <div className="h-[520px] w-full rounded-lg border border-border bg-background/80">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#24355B" gap={24} size={1} />
        <Controls />
        <MiniMap
          nodeColor="#3867E8"
          maskColor="rgba(16, 27, 51, 0.7)"
        />
      </ReactFlow>
    </div>
  );
}