import {
  createFabricIqMcpConnectorClient,
  FabricIqMcpAdapterError,
  FabricIqMcpContractError,
  FabricIqMcpHttpError,
  type FabricIqMcpChatMessage,
  type FabricIqMcpChatResponse,
  type FabricIqMcpConnectorClient,
  type FabricIqMcpTaskUpdate,
  type FabricIqMcpToolResult,
} from '@microsoft/rayfin-connector-fabric-iq-mcp';

import { getRayfinClient } from '@/lib/rayfin-client';

export const DEFAULT_FABRIC_IQ_ARTIFACT_ID =
  '9b3cb3e7-5087-45df-9d6e-db7ad3934da6';

export function extractAssistantText(
  content: string | FabricIqMcpToolResult
): string {
  if (typeof content === 'string') return content;
  if (!content || typeof content !== 'object') return '';

  const blocks = Array.isArray(content.content) ? content.content : [];
  const textParts: string[] = [];

  for (const block of blocks) {
    if (
      block &&
      typeof block === 'object' &&
      'type' in block &&
      block.type === 'text' &&
      'text' in block &&
      typeof block.text === 'string' &&
      block.text.trim().length > 0
    ) {
      textParts.push(block.text.trim());
    }
  }

  if (textParts.length > 0) {
    return textParts.join('\n\n');
  }

  if (content.structuredContent !== undefined) {
    try {
      return JSON.stringify(content.structuredContent, null, 2);
    } catch {
      return 'Received structured response from Fabric IQ.';
    }
  }

  return 'Fabric IQ returned an empty response.';
}

export function formatFabricIqError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return 'Question cancelled.';
  }
  if (error instanceof Error && error.name === 'AbortError') {
    return 'Question cancelled.';
  }
  if (error instanceof FabricIqMcpHttpError) {
    return `Fabric IQ service returned HTTP ${error.status}. Verify your tenant has Fabric IQ enabled and your account has access to the semantic model.`;
  }
  if (error instanceof FabricIqMcpAdapterError) {
    return `${error.message}. Confirm the fabric_iq connector is deployed and enabled in this Fabric environment.`;
  }
  if (error instanceof FabricIqMcpContractError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Unable to complete the Fabric IQ request.';
}

export async function createFabricIqAssistant(): Promise<FabricIqMcpConnectorClient> {
  const client = await getRayfinClient();
  return createFabricIqMcpConnectorClient(client.connectors.fabric_iq);
}

export async function askFabricIqQuestion(params: {
  assistant: FabricIqMcpConnectorClient;
  artifactId: string;
  history: readonly FabricIqMcpChatMessage[];
  question: string;
  signal?: AbortSignal;
  onTaskUpdate?: (update: FabricIqMcpTaskUpdate) => void;
}): Promise<FabricIqMcpChatResponse> {
  const trimmed = params.question.trim();
  if (!trimmed) {
    throw new Error('Enter a question first.');
  }

  const nextMessages: FabricIqMcpChatMessage[] = [
    ...params.history,
    { role: 'user', content: trimmed },
  ];

  return params.assistant.ask(params.artifactId, nextMessages, {
    signal: params.signal,
    onTaskUpdate: params.onTaskUpdate,
  });
}
