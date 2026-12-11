import type {
  FabricIqMcpChatMessage,
  FabricIqMcpConnectorClient,
} from '@microsoft/rayfin-connector-fabric-iq-mcp';
import { describe, expect, it, vi } from 'vitest';

import {
  askFabricIqQuestion,
  DEFAULT_FABRIC_IQ_ARTIFACT_ID,
  extractAssistantText,
  formatFabricIqError,
} from './fabric-iq-qa.service';

describe('fabric-iq-qa.service', () => {
  it('extracts plain text from string and tool-result content blocks', () => {
    expect(extractAssistantText('Plain answer')).toBe('Plain answer');
    expect(
      extractAssistantText({
        content: [
          { type: 'text', text: 'Total sales were $176.15M.' },
          { type: 'text', text: 'Bikes led all categories.' },
        ],
      })
    ).toBe('Total sales were $176.15M.\n\nBikes led all categories.');
  });

  it('appends the new user question and passes complete history to assistant.ask', async () => {
    const ask = vi.fn(async () => ({
      result: { content: [{ type: 'text', text: 'United States led sales.' }] },
      messages: [
        { role: 'user', content: 'Top country?' },
        {
          role: 'assistant',
          content: {
            content: [{ type: 'text', text: 'United States led sales.' }],
          },
        },
      ] as readonly FabricIqMcpChatMessage[],
    }));

    const assistant = { ask } as unknown as FabricIqMcpConnectorClient;

    const response = await askFabricIqQuestion({
      assistant,
      artifactId: DEFAULT_FABRIC_IQ_ARTIFACT_ID,
      history: [],
      question: '  Top country?  ',
    });

    expect(ask).toHaveBeenCalledWith(
      DEFAULT_FABRIC_IQ_ARTIFACT_ID,
      [{ role: 'user', content: 'Top country?' }],
      { signal: undefined, onTaskUpdate: undefined }
    );
    expect(response.messages).toHaveLength(2);
  });

  it('rejects empty questions before transport', async () => {
    const assistant = { ask: vi.fn() } as unknown as FabricIqMcpConnectorClient;
    await expect(
      askFabricIqQuestion({
        assistant,
        artifactId: DEFAULT_FABRIC_IQ_ARTIFACT_ID,
        history: [],
        question: '   ',
      })
    ).rejects.toThrow(/Enter a question/i);
  });

  it('formats AbortError cleanly', () => {
    const err = new Error('aborted');
    err.name = 'AbortError';
    expect(formatFabricIqError(err)).toBe('Question cancelled.');
  });
});
