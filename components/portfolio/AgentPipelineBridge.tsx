'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, Database, Zap, Activity } from 'lucide-react';
import { AgentSynapseScene } from '@/components/three/Scene';
import { useSceneVariant } from './theme';
import { cn } from '@/lib/utils';
import { Reveal } from './motion-primitives';

interface PipelineNode {
  id: string;
  name: string;
  category: string;
  tech: string;
  desc: string;
  metric: string;
  /** Night and day colours - the same pair the 3D field paints this node in. */
  color: { dark: string; light: string };
  icon: typeof Cpu;
}

const NODES: PipelineNode[] = [
  {
    id: 'planner',
    name: 'Agentic Planner',
    category: 'Decomposition & Tooling',
    tech: 'LangGraph · Playwright',
    desc: 'Autonomous multi-agent orchestration decomposing complex user goals into DAG execution loops with episodic memory.',
    metric: '−31% Task Latency',
    color: { dark: '#00f2fe', light: '#0d9488' },
    icon: Cpu,
  },
  {
    id: 'retriever',
    name: 'Hybrid RAG Core',
    category: 'Dense + Sparse Search',
    tech: 'FAISS · Pinecone · BM25',
    desc: 'Bridges high-dimensional dense vector embeddings with lexical sparse BM25 retrieval, eradicating model hallucinations.',
    metric: '+24% Accuracy Gain',
    color: { dark: '#10b981', light: '#059669' },
    icon: Database,
  },
  {
    id: 'engine',
    name: 'vLLM Inference Engine',
    category: 'Low-Latency Serving',
    tech: 'TensorRT-LLM · Triton · CUDA',
    desc: 'PagedAttention GPU memory management and custom CUDA kernels delivering high-throughput serving for 12,500+ active users.',
    metric: '3.6× Concurrency Speedup',
    color: { dark: '#a855f7', light: '#7c3aed' },
    icon: Zap,
  },
];

const METRIC_CHIPS = [
  { label: 'DAU SUPPORTED', value: '12.5k+' },
  { label: 'TASK LATENCY', value: '−31%' },
  { label: 'RAG GAIN', value: '+24%' },
  { label: 'SPEEDUP', value: '3.6×' },
];

export function AgentPipelineBridge() {
  const sceneVariant = useSceneVariant();
  const [activeNode, setActiveNode] = React.useState<number>(1);

  const selected = NODES[activeNode];

  return (
    <section
      id="agent-topology"
      aria-label="Agentic Architecture Topology"
      className="relative z-10 w-full overflow-hidden py-10 sm:py-14"
    >
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        {/* HUD Top Bar */}
        <Reveal>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--rule-soft)] pb-4">
            <div className="flex items-center gap-3">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                PERPLEXITY AGENTIC TOPOLOGY · LIVE ARCHITECTURE
              </span>
            </div>

            <div className="flex items-center gap-4 font-mono text-[11px] text-[var(--ink-faint)]">
              <span className="flex items-center gap-1.5">
                <Activity className="h-3 w-3" style={{ color: NODES[1].color[sceneVariant] }} />
                <span className="hidden sm:inline">NODES OPERATIONAL</span>
              </span>
              <span className="border-l border-[var(--rule)] pl-4">12,500+ DAU ONLINE</span>
            </div>
          </div>
        </Reveal>

        {/*
          3D field with its controls. From sm up the pills and the card float
          over the canvas. On a phone there is no room to float them - the card
          alone covered most of the graph - so they stack instead: pills, then
          the graph in a band of its own, then the card beneath it.
        */}
        <div className="relative mt-6 flex w-full flex-col overflow-hidden rounded-sm border border-[var(--rule-soft)] bg-[rgb(var(--paper-rgb)/0.35)] backdrop-blur-sm sm:block sm:h-[380px]">
          {/* 3D WebGL Canvas */}
          <div className="relative order-2 h-[250px] sm:absolute sm:inset-0 sm:h-auto">
            <AgentSynapseScene
              variant={sceneVariant}
              activeNodeIndex={activeNode}
              onSelectNode={setActiveNode}
              className="absolute inset-0 h-full w-full pointer-events-auto"
            />
          </div>

          {/* Node selector pills */}
          <div className="pointer-events-none relative z-20 order-1 flex flex-wrap gap-2 px-4 pt-4 sm:absolute sm:left-6 sm:top-6 sm:max-w-[90%] sm:p-0">
            {NODES.map((node, idx) => {
              const IconComp = node.icon;
              const isActive = activeNode === idx;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setActiveNode(idx)}
                  className={cn(
                    'pointer-events-auto flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] transition-all duration-300 backdrop-blur-md',
                    isActive
                      ? 'border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-[var(--accent)] shadow-[0_0_16px_color-mix(in_srgb,var(--accent)_25%,transparent)]'
                      : 'border-[var(--rule)] bg-[rgb(var(--paper-rgb)/0.5)] text-[var(--ink-soft)] hover:border-[var(--rule-soft)] hover:text-[var(--ink)]'
                  )}
                >
                  <IconComp className="h-3 w-3" />
                  <span>{node.name}</span>
                </button>
              );
            })}
          </div>

          {/* Live node card: below the graph on a phone, bottom-right over it from sm up */}
          <div className="pointer-events-none relative z-20 order-3 px-4 pb-4 sm:absolute sm:bottom-6 sm:right-6 sm:max-w-[22rem] sm:p-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="pointer-events-auto rounded-sm border border-[var(--rule)] bg-[rgb(var(--paper-rgb)/0.8)] p-4 backdrop-blur-md shadow-xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                    {selected.category}
                  </span>
                  <span
                    className="font-mono text-[11px] font-semibold"
                    style={{ color: selected.color[sceneVariant] }}
                  >
                    {selected.metric}
                  </span>
                </div>
                <p className="mt-1 text-[13px] font-semibold text-[var(--ink)]">{selected.name}</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ink-soft)]">
                  {selected.desc}
                </p>
                <div className="mt-2.5 flex items-center gap-2 border-t border-[var(--rule-soft)] pt-2 font-mono text-[10px] text-[var(--ink-faint)]">
                  <span>STACK:</span>
                  <span className="text-[var(--ink)]">{selected.tech}</span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Metric Bar (Bottom-Left) */}
          <div className="pointer-events-none absolute bottom-4 left-4 z-20 hidden sm:flex items-center gap-4 rounded-full border border-[var(--rule)] bg-[rgb(var(--paper-rgb)/0.6)] px-4 py-2 backdrop-blur-md">
            {METRIC_CHIPS.map((chip, idx) => (
              <div key={idx} className="flex items-baseline gap-1.5 font-mono text-[10.5px]">
                <span className="text-[var(--ink-faint)]">{chip.label}:</span>
                <span className="font-semibold text-[var(--accent)]">{chip.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Downward Flow Indicator to the 3D Motion Globe */}
        <div className="mt-4 flex flex-col items-center justify-center text-center">
          <div className="h-6 w-px bg-gradient-to-b from-[color-mix(in_srgb,var(--accent)_60%,transparent)] via-[var(--accent)] to-transparent animate-pulse" />
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--ink-faint)]">
            INFERENCE CORE PIPELINE
          </span>
        </div>
      </div>
    </section>
  );
}
