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
