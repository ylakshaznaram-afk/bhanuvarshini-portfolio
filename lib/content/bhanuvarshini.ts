import type {
  Certification,
  Education,
  Experience,
  Profile,
  Project,
  SkillCategory,
  Stat,
} from '../types';
import type { ClientContent } from './types';

/**
 * Bhanu Varshini's portfolio content, lifted verbatim out of lib/seed.ts.
 *
 * Content lives here as data so one codebase can serve more than one client:
 * each deployment picks its profile with SEED_PROFILE, and a fix to the app
 * ships to every client without the content being duplicated alongside it.
 *
 * This seeds a database only on its very first boot. Everything after that is
 * whatever the client has saved in the dashboard, so editing this file does not
 * alter a site that is already live.
 */

const profile: Profile = {
  name: 'Bhanu Varshini',
  title: 'Senior AI/ML & Agentic AI Engineer',
  location: 'San Francisco, CA',
  phone: '(608) 580-3307',
  email: 'bhanu.varshini09@gmail.com',
  linkedin: 'https://linkedin.com/in/bhanuvarshini09/',
  github: '',
  website: '',
  availability: 'Open to senior AI/ML & Agentic AI roles',
  summary:
    'AI/ML Engineer with 5+ years of experience building intelligent AI agents, LLM applications, and cloud-scale machine learning systems. Specialized in Agentic AI, RAG, LLM optimization, multi-agent architectures, and production AI infrastructure serving 12,500+ daily active users at Perplexity.',
  heroTaglines: [
    'Agentic AI & Multi-Agent Systems',
    'RAG & Retrieval Infrastructure',
    'LLM Inference Optimization',
    'Production MLOps at Cloud Scale',
  ],
  resumeUrl: '/api/resume',
};

const stats: Stat[] = [
  {
    id: 'stat_years',
    label: 'Years of Experience',
    value: 5,
    prefix: '',
    suffix: '+',
    decimals: 0,
    order: 1,
  },
  {
    id: 'stat_users',
    label: 'Daily Active Users Supported',
    value: 12.5,
    prefix: '',
    suffix: 'k+',
    decimals: 1,
    order: 2,
  },
  {
    id: 'stat_latency',
    label: 'LLM Inference Latency Reduced',
    value: 35,
    prefix: '',
    suffix: '%',
    decimals: 0,
    order: 3,
  },
  {
    id: 'stat_accuracy',
    label: 'RAG Retrieval Accuracy Gain',
    value: 24,
    prefix: '+',
    suffix: '%',
    decimals: 0,
    order: 4,
  },
];

const experiences: Experience[] = [
  {
    id: 'exp_perplexity',
    company: 'Perplexity',
    role: 'AI/ML Engineer',
    location: 'San Francisco, CA',
    startDate: 'Jul 2025',
    endDate: '',
    current: true,
    summary:
      'Building agentic browsing and retrieval systems - orchestration, browser-state understanding, and distributed inference for a product serving thousands of daily users.',
    highlights: [
      'Developed Python-based agent orchestration workflows integrating LLM reasoning, browser automation, and tool-calling capabilities.',
      'Built retrieval-augmented generation (RAG) pipelines using PyTorch, vector databases, and embedding models, improving accuracy by 24%.',
      'Designed browser-state understanding models leveraging DOM parsing, accessibility trees, and agent memory architectures, reducing task latency by 31%.',
      'Engineered distributed inference & evaluation frameworks supporting 12,500+ daily active users, improving task success by 21%.',
      'Implemented multi-agent planning systems using Python, PyTorch, Transformers, and RL techniques.',
      'Architected microservices on AWS using Docker, Kubernetes, FastAPI, and Redis.',
      'Deployed high-performance inference services on AWS using vLLM and TensorRT-LLM, cutting inference costs by 19%.',
    ],
    tech: [
      'Python',
      'PyTorch',
      'Transformers',
      'vLLM',
      'TensorRT-LLM',
      'FastAPI',
      'Redis',
      'Kubernetes',
      'AWS',
      'Docker',
    ],
    order: 1,
  },
  {
    id: 'exp_nvidia',
    company: 'NVIDIA',
    role: 'AI/ML Engineer',
    location: 'San Francisco, CA',
    startDate: 'Mar 2024',
    endDate: 'Jun 2025',
    current: false,
    summary:
      'Enterprise LLM platforms end to end - fine-tuning at scale, retrieval systems, and inference optimization on NVIDIA-native serving stacks.',
    highlights: [
      'Developed Python-based enterprise AI workflows integrating fine-tuned LLMs, supporting 6,000+ daily business users.',
      'Built scalable RAG applications with PyTorch, LangChain, and vector DBs, reducing hallucination rates by 22%.',
      'Optimized LLM inference using TensorRT-LLM, Triton Inference Server, and quantization, reducing latency by 35%.',
      'Designed distributed fine-tuning pipelines using PyTorch, LoRA, QLoRA, Megatron-LM, and NeMo Framework.',
      'Built enterprise retrieval systems with embedding models, FAISS, Milvus, and Pinecone.',
      'Architected cloud-native AI workloads on AWS EKS, EC2, Kubernetes, and S3 storage with full MLOps (MLflow, ArgoCD, GitHub Actions).',
    ],
    tech: [
      'PyTorch',
      'TensorRT-LLM',
      'Triton',
      'NeMo',
      'Megatron-LM',
      'LoRA / QLoRA',
      'LangChain',
      'FAISS',
      'Milvus',
      'Pinecone',
      'AWS EKS',
      'MLflow',
      'ArgoCD',
    ],
    order: 2,
  },
  {
    id: 'exp_accenture',
    company: 'Accenture',
    role: 'Machine Learning Engineer',
    location: 'India',
    startDate: 'Jul 2020',
    endDate: 'Jul 2023',
    current: false,
    summary:
      'Large-scale ML pipelines and cloud-native MLOps for enterprise clients, from multi-terabyte data processing to containerized model serving.',
    highlights: [
      'Developed scalable ML pipelines using Python, PySpark, Databricks, and MLflow for multi-terabyte datasets.',
      'Built automated model training/deployment workflows, improving prediction accuracy by 18%.',
      'Engineered containerized microservices using FastAPI, Docker, and Kubernetes for 1,200+ active business users.',
      'Implemented cloud-native MLOps architecture on AWS (SageMaker, S3, EKS, CloudWatch).',
    ],
    tech: [
      'Python',
      'PySpark',
      'Databricks',
      'MLflow',
      'FastAPI',
      'Docker',
      'Kubernetes',
      'AWS SageMaker',
      'CloudWatch',
    ],
    order: 3,
  },
];

const projects: Project[] = [
  {
    id: 'proj_agent_orchestrator',
    title: 'Agentic Browser Orchestrator',
    category: 'Agentic AI',
    description:
      'Multi-agent orchestration layer that plans, executes, and self-corrects long-horizon browser tasks by combining LLM reasoning with tool-calling and persistent agent memory.',
    highlights: [
      'Planner / executor / critic agent topology with shared episodic memory.',
      'DOM + accessibility-tree state encoder cut task latency by 31%.',
      'Task success rate improved 21% across 12.5k+ daily active users.',
    ],
    tech: ['Python', 'LangGraph', 'PyTorch', 'Transformers', 'Playwright', 'Redis'],
    link: '',
    repo: '',
    featured: true,
    order: 1,
  },
  {
    id: 'proj_rag_platform',
    title: 'Hybrid RAG Retrieval Platform',
    category: 'Retrieval / RAG',
    description:
      'Production retrieval-augmented generation stack with hybrid BM25 + dense retrieval, cross-encoder re-ranking, and continuous evaluation with Ragas to keep answer quality measurable.',
    highlights: [
      'Hybrid retrieval with cross-encoder re-ranking improved accuracy by 24%.',
      'Hallucination rate reduced 22% through grounded citation enforcement.',
      'Pluggable vector backends across FAISS, Milvus, and Pinecone.',
    ],
    tech: ['LangChain', 'LlamaIndex', 'FAISS', 'Pinecone', 'Milvus', 'Ragas', 'FastAPI'],
    link: '',
    repo: '',
    featured: true,
    order: 2,
  },
  {
    id: 'proj_inference_optimizer',
    title: 'LLM Inference Optimization Suite',
    category: 'Inference & Serving',
    description:
      'Serving layer that compiles, quantizes, and benchmarks LLMs across TensorRT-LLM, vLLM, and Triton, then routes traffic to the cheapest engine that still meets the latency SLO.',
    highlights: [
      'INT8 / FP8 quantization pipeline cut p95 latency by 35%.',
      'Continuous batching and paged attention reduced inference cost by 19%.',
      'Automated regression benchmarks on every model release.',
    ],
    tech: ['TensorRT-LLM', 'vLLM', 'Triton Inference Server', 'CUDA', 'Prometheus', 'Grafana'],
    link: '',
    repo: '',
    featured: true,
    order: 3,
  },
  {
    id: 'proj_finetune_pipeline',
    title: 'Distributed Fine-Tuning Pipeline',
    category: 'Model Training',
    description:
      'Multi-node LoRA / QLoRA fine-tuning framework built on Megatron-LM and NeMo with experiment tracking, sharded checkpointing, and one-command promotion to serving.',
    highlights: [
      'Parameter-efficient tuning on domain corpora with reproducible configs.',
      'Sharded checkpointing and resumable runs across GPU clusters.',
      'MLflow-tracked experiments wired into an ArgoCD promotion flow.',
    ],
    tech: ['PyTorch', 'NeMo', 'Megatron-LM', 'LoRA', 'QLoRA', 'MLflow', 'Kubernetes'],
    link: '',
    repo: '',
    featured: false,
    order: 4,
  },
  {
    id: 'proj_eval_harness',
    title: 'Distributed Evaluation Harness',
    category: 'Evaluation',
    description:
      'Evaluation framework that replays real traffic against candidate models and agents, scoring correctness, groundedness, latency, and cost before any rollout.',
    highlights: [
      'LLM-as-judge scoring with human-calibrated rubrics.',
      'Shadow traffic replay for pre-release regression detection.',
      'Per-model cost and latency dashboards for rollout decisions.',
    ],
    tech: ['Python', 'Ragas', 'Kafka', 'Airflow', 'Grafana', 'PostgreSQL'],
    link: '',
    repo: '',
    featured: false,
    order: 5,
  },
  {
    id: 'proj_mlops_platform',
    title: 'Cloud-Native MLOps Platform',
    category: 'MLOps',
    description:
      'End-to-end platform covering feature pipelines, training orchestration, model registry, and canary deployment on AWS EKS with full observability.',
    highlights: [
      'PySpark + Delta Lake feature pipelines over multi-terabyte datasets.',
      'GitHub Actions to ArgoCD continuous delivery for models.',
      'Prometheus/Grafana drift and latency monitoring with alerting.',
    ],
    tech: ['PySpark', 'Databricks', 'Delta Lake', 'Airflow', 'ArgoCD', 'AWS EKS', 'SageMaker'],
    link: '',
    repo: '',
    featured: false,
    order: 6,
  },
];

const skillCategories: SkillCategory[] = [
  {
    id: 'skill_genai',
    name: 'Generative AI & LLMs',
    icon: 'Sparkles',
    accent: 'cyan',
    skills: [
      { name: 'LLMs', level: 96 },
      { name: 'Agentic AI', level: 95 },
      { name: 'AI Agents', level: 94 },
      { name: 'Multi-Agent Systems', level: 92 },
      { name: 'RAG', level: 95 },
      { name: 'Prompt Engineering', level: 93 },
      { name: 'Fine-Tuning (LoRA, QLoRA)', level: 91 },
      { name: 'RLHF', level: 86 },
    ],
    order: 1,
  },
  {
    id: 'skill_frameworks',
    name: 'Libraries & Frameworks',
    icon: 'Boxes',
    accent: 'violet',
    skills: [
      { name: 'PyTorch', level: 95 },
      { name: 'Hugging Face Transformers', level: 94 },
      { name: 'LangChain', level: 92 },
      { name: 'LangGraph', level: 90 },
      { name: 'LlamaIndex', level: 88 },
      { name: 'NeMo', level: 87 },
      { name: 'TensorRT-LLM', level: 90 },
      { name: 'vLLM', level: 91 },
      { name: 'Ragas', level: 85 },
    ],
    order: 2,
  },
  {
    id: 'skill_mldl',
    name: 'Machine Learning & Deep Learning',
    icon: 'BrainCircuit',
    accent: 'fuchsia',
    skills: [
      { name: 'Supervised Learning', level: 94 },
      { name: 'Unsupervised Learning', level: 90 },
      { name: 'NLP', level: 94 },
      { name: 'Representation Learning', level: 89 },
      { name: 'Feature Engineering', level: 92 },
      { name: 'Model Benchmarking', level: 90 },
    ],
    order: 3,
  },
  {
    id: 'skill_vector',
    name: 'Search & Vector Databases',
    icon: 'Database',
    accent: 'mint',
    skills: [
      { name: 'Vector Search', level: 94 },
      { name: 'Hybrid Retrieval (BM25 + Dense)', level: 92 },
      { name: 'FAISS', level: 91 },
      { name: 'Pinecone', level: 89 },
      { name: 'Milvus', level: 88 },
    ],
    order: 4,
  },
  {
    id: 'skill_mlops',
    name: 'MLOps & Engineering',
    icon: 'Workflow',
    accent: 'cyan',
    skills: [
      { name: 'MLflow', level: 92 },
      { name: 'Airflow', level: 89 },
      { name: 'Databricks', level: 90 },
      { name: 'Delta Lake', level: 87 },
      { name: 'Kafka', level: 85 },
      { name: 'Docker', level: 93 },
      { name: 'Kubernetes', level: 91 },
      { name: 'CI/CD', level: 90 },
      { name: 'Prometheus', level: 86 },
      { name: 'Grafana', level: 86 },
    ],
    order: 5,
  },
  {
    id: 'skill_infra',
    name: 'Programming & Infrastructure',
    icon: 'Server',
    accent: 'violet',
    skills: [
      { name: 'Python', level: 97 },
      { name: 'SQL', level: 91 },
      { name: 'PySpark', level: 90 },
      { name: 'FastAPI', level: 93 },
      { name: 'gRPC', level: 85 },
      { name: 'REST APIs', level: 94 },
      { name: 'AWS (EKS, EC2, S3, SageMaker)', level: 92 },
      { name: 'PostgreSQL', level: 89 },
      { name: 'Redis', level: 88 },
    ],
    order: 6,
  },
];

const education: Education[] = [
  {
    id: 'edu_unt',
    degree: "Master's",
    field: 'Advanced Data Analytics',
    institution: 'University of North Texas',
    location: 'Denton, TX',
    startYear: '',
    endYear: '',
    details:
      'Graduate coursework spanning statistical learning, large-scale data systems, and applied machine learning.',
    order: 1,
  },
  {
    id: 'edu_jntu',
    degree: 'Bachelor of Technology',
    field: 'Computer Science Engineering',
    institution: 'Jawaharlal Nehru Technological University',
    location: 'India',
    startYear: '',
    endYear: '',
    details:
      'Core computer science foundation: algorithms, distributed systems, databases, and software engineering.',
    order: 2,
  },
];

/**
 * Only the three DeepLearning.AI certifications below are seeded.
 * Older certificates are intentionally excluded at the portfolio owner's request.
 */
const certifications: Certification[] = [
  {
    id: 'cert_dl_spec',
    title: 'Deep Learning Specialization',
    issuer: 'DeepLearning.AI',
    issueDate: 'Sept 6, 2026',
    credentialId: '',
    credentialUrl: 'https://www.deeplearning.ai/certificates/59fc66fa-59de-4e80-858f-0ea0b33cd619',
    courses: [
      'Neural Networks and Deep Learning',
      'Improving Deep Neural Networks',
      'Structuring Machine Learning Projects',
      'Convolutional Neural Networks',
      'Sequence Models',
    ],
    order: 1,
  },
  {
    id: 'cert_ml_spec',
    title: 'Machine Learning Specialization',
    issuer: 'DeepLearning.AI & Stanford Online',
    issueDate: 'Sept 8, 2026',
    credentialId: '',
    credentialUrl: 'https://www.deeplearning.ai/certificates/fe233df8-c1bc-4a3b-9403-e31038df0ee5',
    courses: [
      'Supervised Machine Learning: Regression and Classification',
      'Advanced Learning Algorithms',
      'Unsupervised Learning, Recommenders, Reinforcement Learning',
    ],
    order: 2,
  },
  {
    id: 'cert_genai_swe',
    title: 'Generative AI for Software Development',
    issuer: 'DeepLearning.AI',
    issueDate: 'Aug 29, 2026',
    credentialId: '',
    credentialUrl: 'https://www.deeplearning.ai/certificates/3535df5c-1e4e-4574-8389-365a6f31e21a',
    courses: [
      'Introduction to Generative AI for Software Development',
      'Team Software Engineering with AI',
      'AI-Powered Software and System Design',
    ],
    order: 3,
  },
];

export const bhanuVarshini: ClientContent = {
  username: 'bhanuvarshini',
  theme: 'editorial',
  layout: 'exploded',
  controlCenter: true,
  profile,
  stats,
  experiences,
  projects,
  skillCategories,
  education,
  certifications,
};
