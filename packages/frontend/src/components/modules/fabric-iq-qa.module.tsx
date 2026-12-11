import type {
  FabricIqMcpChatMessage,
  FabricIqMcpConnectorClient,
} from '@microsoft/rayfin-connector-fabric-iq-mcp';
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { cn } from '@/lib/utils';
import {
  askFabricIqQuestion,
  createFabricIqAssistant,
  DEFAULT_FABRIC_IQ_ARTIFACT_ID,
  extractAssistantText,
  formatFabricIqError,
} from '@/services/fabric-iq-qa.service';

const STARTER_PROMPTS = [
  'What were total Internet Sales and Gross Profit by year?',
  'Which country generated the highest Internet Sales?',
  'Compare gross margin across Bikes, Accessories, and Clothing.',
] as const;

export function FabricIqQaModule() {
  const assistantRef = useRef<FabricIqMcpConnectorClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [history, setHistory] = useState<readonly FabricIqMcpChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [taskStatus, setTaskStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      const active = assistantRef.current;
      assistantRef.current = null;
      if (active) {
        void active.close();
      }
    };
  }, []);

  const ensureAssistant = async (): Promise<FabricIqMcpConnectorClient> => {
    if (!assistantRef.current) {
      assistantRef.current = await createFabricIqAssistant();
    }
    return assistantRef.current;
  };

  const submitQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isAsking) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setIsAsking(true);
    setTaskStatus('Connecting to Fabric IQ…');
    setError(null);
    setQuestion('');

    try {
      const assistant = await ensureAssistant();
      const response = await askFabricIqQuestion({
        assistant,
        artifactId: DEFAULT_FABRIC_IQ_ARTIFACT_ID,
        history,
        question: trimmed,
        signal: controller.signal,
        onTaskUpdate: ({ status }) => {
          if (!controller.signal.aborted) {
            setTaskStatus(`Fabric IQ status: ${status}`);
          }
        },
      });
      if (!controller.signal.aborted) {
        setHistory(response.messages);
      }
    } catch (err) {
      setError(formatFabricIqError(err));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsAsking(false);
      setTaskStatus(null);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitQuestion(question);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setHistory([]);
    setError(null);
    setTaskStatus(null);
  };

  return (
    <div className="flex flex-col gap-500">
      <section className="flex flex-wrap items-center justify-between gap-300 rounded-2xl border border-border bg-card px-500 py-400">
        <div className="flex items-start gap-300">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Sparkles className="icon-size-300" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-400 font-semibold text-card-foreground">
              Ask Your Semantic Model (Fabric IQ MCP)
            </h2>
            <p className="mt-100 text-300 text-muted-foreground">
              Natural-language Q&amp;A over{' '}
              <code className="font-monospace text-foreground">
                master_semantic_model
              </code>{' '}
              using delegated Entra auth via the{' '}
              <code className="font-monospace text-foreground">fabric_iq</code>{' '}
              connector.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={history.length === 0 && !isAsking}
          className="inline-flex items-center gap-200 rounded-lg border border-border bg-background px-300 py-200 text-200 font-medium text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <RotateCcw className="icon-size-200" aria-hidden="true" />
          New conversation
        </button>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-200 rounded-xl border border-destructive/40 bg-destructive/10 px-400 py-300 text-300 text-destructive"
        >
          <AlertCircle
            className="icon-size-200 mt-100-nudge shrink-0"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      ) : null}

      <section className="flex flex-col gap-400 rounded-2xl border border-border bg-card p-500">
        {history.length === 0 ? (
          <div className="flex flex-col gap-400 py-400">
            <p className="text-300 text-muted-foreground">
              Try a starter question or ask anything about revenue, profit,
              territories, or product categories:
            </p>
            <div className="grid grid-cols-1 gap-200 md:grid-cols-3">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isAsking}
                  onClick={() => void submitQuestion(prompt)}
                  className="rounded-xl border border-border bg-secondary p-300 text-left text-300 text-secondary-foreground transition hover:border-primary hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-300">
            {history.map((entry, idx) => {
              const isUser = entry.role === 'user';
              const text = extractAssistantText(entry.content);
              return (
                <div
                  key={`${entry.role}-${idx}`}
                  className={cn(
                    'max-w-3xl rounded-2xl px-400 py-300 text-300 whitespace-pre-wrap',
                    isUser
                      ? 'self-end bg-primary text-primary-foreground'
                      : 'self-start border border-border bg-secondary text-secondary-foreground'
                  )}
                >
                  <p className="mb-100 font-monospace text-200 opacity-75">
                    {isUser ? 'You' : 'Fabric IQ'}
                  </p>
                  <p>{text}</p>
                </div>
              );
            })}
          </div>
        )}

        {isAsking && taskStatus ? (
          <div className="flex items-center gap-200 text-200 text-muted-foreground">
            <Loader2
              className="icon-size-200 animate-spin text-primary"
              aria-hidden="true"
            />
            <span>{taskStatus}</span>
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit}
          className="flex flex-wrap items-center gap-200 border-t border-border pt-400"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about master_semantic_model…"
            aria-label="Ask Fabric IQ a question"
            disabled={isAsking}
            className="min-w-0 flex-1 rounded-lg border border-input bg-background px-300 py-200 text-300 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />

          {isAsking ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="inline-flex items-center gap-200 rounded-lg border border-destructive/40 bg-destructive/10 px-400 py-200 text-300 font-medium text-destructive hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Square className="icon-size-200" aria-hidden="true" />
              Cancel
            </button>
          ) : (
            <button
              type="submit"
              disabled={!question.trim()}
              className="inline-flex items-center gap-200 rounded-lg bg-primary px-400 py-200 text-300 font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              <Send className="icon-size-200" aria-hidden="true" />
              Ask
            </button>
          )}
        </form>
      </section>
    </div>
  );
}
