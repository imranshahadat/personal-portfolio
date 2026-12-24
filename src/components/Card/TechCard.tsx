import { FC } from 'react';
import { cn } from '../utils/utils';

interface TechCardProps {
  title: string;
  classaName: string;
  tech: string[];
}

// accent border per tech chip (falls back to a neutral border)
const chipColors: Record<string, string> = {
  Python: 'border border-blue-500/60',
  Flask: 'border border-neutral-400/60',
  FastAPI: 'border border-teal-500/60',
  REST: 'border border-white/60',
  GraphQL: 'border border-pink-500/60',
  WebSockets: 'border border-lime-500/60',
  'Node Js': 'border border-green-500/60',
  'Express Js': 'border border-yellow-500/60',
  'RAG Pipelines': 'border border-emerald-500/60',
  'Prompt Engineering': 'border border-orange-500/60',
  LangChain: 'border border-green-600/60',
  LangGraph: 'border border-green-500/60',
  LlamaIndex: 'border border-pink-400/60',
  MCP: 'border border-sky-400/60',
  'OpenAI API': 'border border-white/60',
  'Anthropic API': 'border border-orange-400/60',
  'Gemini API': 'border border-purple-400/60',
  'Hybrid Search': 'border border-cyan-500/60',
  'Cohere Reranking': 'border border-rose-500/60',
  Guardrails: 'border border-red-500/60',
  DeepEval: 'border border-violet-500/60',
  LangSmith: 'border border-teal-400/60',
  Pinecone: 'border border-teal-600/60',
  Qdrant: 'border border-red-400/60',
  PostgreSQL: 'border border-blue-500/60',
  'SQLAlchemy 2.0': 'border border-red-600/60',
  Alembic: 'border border-amber-500/60',
  MongoDB: 'border border-emerald-500/60',
  Redis: 'border border-red-500/60',
  Kafka: 'border border-neutral-300/60',
  'Schema Design': 'border border-indigo-400/60',
  'AWS (S3, EC2, Lambda)': 'border border-orange-500/60',
  Docker: 'border border-sky-500/60',
  'Docker Compose': 'border border-blue-400/60',
  'GitHub Actions': 'border border-blue-500/60',
  Pytest: 'border border-cyan-500/60',
  MyPy: 'border border-blue-600/60',
  Pyright: 'border border-yellow-400/60',
  Ruff: 'border border-amber-400/60',
  Git: 'border border-orange-500/60',
  Linux: 'border border-yellow-500/60',
};

const TechCard: FC<TechCardProps> = ({ title, classaName, tech }) => {
  return (
    <div className="flex-1 flex flex-col gap-4 bg-cardPrimary p-4 rounded-md shadow-lg">
      <div className="text-primary font-medium text-lg tracking-wider">
        {title}
      </div>
      <div className="flex flex-wrap gap-2">
        {tech.map((item, i) => (
          <div
            key={i}
            className={cn(
              'rounded-md bg-body text-xs text-primary p-2',
              chipColors[item] || 'border border-white/30'
            )}
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TechCard;
