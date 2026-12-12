'use client';
// Καμβάς ροής (React Flow), από το component dg-workflow με τα χρώματα της κονσόλας.
// Client μόνο επειδή μετρά το πλάτος του. Κάθε κόμβος είναι σύνδεσμος (?node=<id>): το ανοιχτό βήμα το ξέρει το URL.
import * as React from 'react';
import Link from 'next/link';
import { Background, Controls, Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { layoutWorkflow, type WorkflowEdge, type WorkflowNode } from '@/lib/workflow';
import { DOT } from './ui';

type StepData = WorkflowNode & { selected: boolean; href: string };
const SIDES = [['l', Position.Left], ['r', Position.Right], ['t', Position.Top], ['b', Position.Bottom]] as const;
const HID = '!size-px !min-h-0 !min-w-0 !border-0 !bg-transparent';

function Step({ data: n }: NodeProps<Node<StepData>>) {
  return (
    <Link href={n.href} scroll={false} replace aria-current={n.selected ? 'true' : undefined}
      className={`grid content-start gap-0.5 h-[8.25rem] w-[13.5rem] rounded-lg border bg-neutral-0 p-3 text-left shadow-fluent-2 outline-none hover:border-sisyphus-500 focus-visible:ring-2 focus-visible:ring-sisyphus-500 ${n.selected ? 'border-sisyphus-500 ring-[0.1875rem] ring-sisyphus-100' : 'border-neutral-30'}`}>
      {SIDES.flatMap(([id, position]) => [<Handle key={`s${id}`} id={`s${id}`} type="source" position={position} className={HID} />, <Handle key={`t${id}`} id={`t${id}`} type="target" position={position} className={HID} />])}
      <span className="text-body-sm font-semibold text-neutral-90">{n.title}</span>
      {n.count != null && <span className="text-fig tabular-nums text-neutral-90">{n.count}{n.unit && <small className="ml-1.5 text-body-sm font-normal text-neutral-70">{n.unit}</small>}</span>}
      {n.note && <span className="flex items-center gap-1.5 text-caption text-neutral-70"><i className={`w-2 h-2 rounded-full shrink-0 ${DOT[n.tone ?? 'off']}`} />{n.note}</span>}
      {!!n.actions && <span className="mt-auto text-caption text-neutral-60">{n.actions} {n.actions === 1 ? 'ενέργεια' : 'ενέργειες'}</span>}
    </Link>
  );
}
const nodeTypes = { step: Step };

export function Workflow({ nodes, edges, selectedId, param = 'node', label }: { nodes: WorkflowNode[]; edges: WorkflowEdge[]; selectedId?: string; param?: string; label: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState<{ width: number; rem: number } | null>(null);
  React.useEffect(() => {
    const measure = () => setSize({ width: box.current!.clientWidth, rem: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16 });
    const ro = new ResizeObserver(measure);
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  const rem = size?.rem ?? 14, mobile = !!size && size.width < 56 * rem, pad = 1.5 * rem;
  const placed = React.useMemo(() => layoutWorkflow(nodes, edges, mobile, rem), [nodes, edges, mobile, rem]);
  const zoom = size ? Math.min(1, (size.width - 2 * pad) / placed.width) : 1;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rfNodes: Node<StepData>[] = placed.nodes.map((p) => ({ id: p.id, type: 'step', position: { x: p.x, y: p.y }, data: { ...byId.get(p.id)!, selected: p.id === selectedId, href: `?${param}=${encodeURIComponent(p.id)}` } }));
  const rfEdges: Edge[] = placed.edges.map((e) => ({
    id: e.id, source: e.from, target: e.to, sourceHandle: `s${e.out}`, targetHandle: `t${e.in}`, type: 'smoothstep', pathOptions: e.offset ? { offset: e.offset } : undefined, label: e.label,
    markerEnd: { type: MarkerType.ArrowClosed, color: '#707070' }, style: { stroke: '#707070', strokeWidth: 1.5, strokeDasharray: e.label ? '5 4' : undefined },
    labelStyle: { fontSize: 'var(--fs-11)', fill: '#424242' }, labelBgStyle: { fill: '#FAFAFA' },
  }));

  return (
    <div ref={box} role="group" aria-label={label} className="overflow-hidden border-y border-neutral-16 bg-neutral-2" style={{ height: `${(placed.height * zoom + 2 * pad) / rem}rem` }}>
      {size && (
        // στο κινητό ο καμβάς δεν πιάνει το δάχτυλο: η σελίδα κυλά κανονικά (ποτέ δεύτερο scroll)
        <ReactFlow key={`${mobile}-${size.width}`} nodes={rfNodes} edges={rfEdges} nodeTypes={nodeTypes} defaultViewport={{ x: (size.width - placed.width * zoom) / 2, y: pad, zoom }}
          minZoom={0.4} maxZoom={1.5} nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} nodesFocusable={false} edgesFocusable={false}
          panOnDrag={!mobile} zoomOnPinch={!mobile} zoomOnScroll={false} zoomOnDoubleClick={false} preventScrolling={false} proOptions={{ hideAttribution: false }}>
          <Background gap={1.25 * rem} color="#D1D1D1" />
          {!mobile && <Controls showInteractive={false} position="bottom-right" />}
        </ReactFlow>
      )}
    </div>
  );
}
