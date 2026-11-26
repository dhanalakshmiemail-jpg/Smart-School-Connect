export type ProviderId = 'gemini' | 'nemotron';

// One interface for every provider, so providers can be added, switched or disabled
// without touching routes or frontend components.
export interface AiProvider {
  id: ProviderId;
  label: string;
  isConfigured(): boolean;
  generate(input: { system: string; prompt: string }): Promise<string>;
}
