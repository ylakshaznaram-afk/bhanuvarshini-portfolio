import type { Project } from './types';

export type VisualKind =
  | 'agentic'
  | 'retrieval'
  | 'inference'
  | 'training'
  | 'evaluation'
  | 'mlops';

/** A one-line caption printed under each diagram so the mechanism is named. */
export const VISUAL_CAPTIONS: Record<VisualKind, string> = {
  agentic: 'Planner → executor → critic, looping over shared memory',
  retrieval: 'A query retrieving its nearest documents from vector space',
  inference: 'The same request through a full-precision and a quantised engine',
  training: 'A frozen base model with a small low-rank adapter trained beside it',
  evaluation: 'Candidate runs scored against a threshold before rollout',
  mlops: 'Data → train → registry → canary → production',
};

const RULES: Array<{ kind: VisualKind; test: RegExp }> = [
  { kind: 'agentic', test: /agent|orchestrat|multi-agent|planner|browser|tool-calling|langgraph/i },
  { kind: 'retrieval', test: /rag|retriev|vector|embedding|search|faiss|pinecone|milvus|index/i },
  { kind: 'inference', test: /inference|serving|latency|quantis|quantiz|throughput|vllm|tensorrt|triton/i },
  { kind: 'training', test: /fine-?tun|training|lora|qlora|megatron|nemo|distributed train|adapter/i },
  { kind: 'evaluation', test: /eval|benchmark|scoring|judge|harness|regression|ragas/i },
  { kind: 'mlops', test: /mlops|pipeline|deploy|ci\/cd|airflow|databricks|registry|argocd|canary/i },
];

/**
 * Chooses a diagram from what the project already says about itself, so a
 * project added later through the CMS gets a sensible visual with no extra
 * field to fill in. Category is weighted first, then title, then the stack.
 */
export function resolveVisualKind(project: Project): VisualKind {
  for (const source of [project.category, project.title, project.tech.join(' ')]) {
    if (!source) continue;
    const hit = RULES.find((rule) => rule.test.test(source));
    if (hit) return hit.kind;
  }
  return 'mlops';
}

// The exploded layout's rules. A drawing's legend describes parts, so a word
// common outside LLM systems does not count: retrieval terms match whole
// words, and "orchestration", "scoring", "regression" and a bare "pipeline"
// are left out. "Data Storage", "Container Orchestration", "Credit Scoring"
// or "Data Pipeline" then get no drawing, rather than the wrong one.
const DRAWING_TESTS: Partial<Record<VisualKind, RegExp>> = {
  agentic: /agent|planner|browser|tool-calling|langgraph/i,
  retrieval: /\brag\b|retriev|vector|embedding|\bsearch\b|faiss|pinecone|milvus|\bindex/i,
  evaluation: /eval|benchmark|judge|harness|ragas/i,
  mlops: /mlops|ml pipeline|deploy|ci\/cd|airflow|databricks|registry|argocd|canary/i,
};
const DRAWING_RULES = RULES.map((rule) => ({ ...rule, test: DRAWING_TESTS[rule.kind] ?? rule.test }));

/**
 * The exploded layout's drawing for a project, or null when nothing in its
 * category, title or stack names a system type. A project with no match gets
 * a sheet without a drawing, rather than one that describes a system it never
 * mentions.
 */
export function matchVisualKind(project: Project): VisualKind | null {
  for (const source of [project.category, project.title, project.tech.join(' ')]) {
    if (!source) continue;
    const hit = DRAWING_RULES.find((rule) => rule.test.test(source));
    if (hit) return hit.kind;
  }
  return null;
}
