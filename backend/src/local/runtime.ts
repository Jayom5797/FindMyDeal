import { randomBytes } from 'node:crypto';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { OmniDimensionProvider } from '../adapters/calling';
import { OpenStreetMap } from '../adapters/maps';
import { SarvamSpeechToText } from '../adapters/speech';
import { MemoryCaseRepository, MemoryEvidenceStore } from '../adapters/storage';
import { TavilySearch } from '../adapters/webSearch';
import { UnconfiguredMessenger } from '../adapters/whatsapp';
import { CallsWiring, createRouter } from '../api/router';
import { OSM_USER_AGENT } from '../api/runtime';
import { QuoteCallService } from '../app/calls';
import { ProcurementService } from '../app/procurement';
import { AppError } from '../errors';
import { BedrockStructuredLlm, ExtractRequest, ExtractResult, StructuredLlm } from '../interpretation/llm';
import { CaseService } from '../session/caseService';
import { randomIds, systemClock } from '../session/ports';

/**
 * Local mode: the whole API in one process with in-memory storage and no cloud account.
 * It exists so the app starts with one command (docker compose up) and shows its main screen without any key.
 * Every integration that needs a key reports NOT_CONFIGURED ("key not set") when used; nothing is faked.
 */

/** The single buyer in local mode. There is no sign-in, so do not expose a local-mode server to the internet. */
export const LOCAL_BUYER_ID = 'local-demo-buyer';

const DEFAULT_MODEL = 'apac.amazon.nova-pro-v1:0';
const DEFAULT_TOKEN_BUDGET = 400_000;

/**
 * Reads an environment variable. Blank counts as unset (docker compose passes empty strings for missing values),
 * and so does an untouched placeholder copied from .env.example ("your-...").
 */
export function envValue(env: NodeJS.ProcessEnv, name: string): string | undefined {
  const v = env[name]?.trim();
  return v && !/^your-/i.test(v) ? v : undefined;
}

/** The error shown in the app when a feature needs a key that was not provided. */
export function keyNotSet(integration: string, variables: string): AppError {
  return new AppError('NOT_CONFIGURED', `${integration}: key not set`, `Set ${variables} in the .env file (see .env.example) and restart`, { integration, variables });
}

/** Stands in for the AI model when no AWS credentials are given. */
export class UnconfiguredLlm implements StructuredLlm {
  extract<T>(_req: ExtractRequest<T>): Promise<ExtractResult<T>> {
    return Promise.reject(keyNotSet('AI model (Amazon Bedrock)', 'AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY'));
  }
}

/** Rejects with a key-not-set error each time a secret is read. */
const missing = (integration: string, variables: string) => (): Promise<string> => Promise.reject(keyNotSet(integration, variables));

/** A secret taken from the environment, or a rejection that names the missing variable. */
function fromEnv(env: NodeJS.ProcessEnv, name: string, integration: string): () => Promise<string> {
  const v = envValue(env, name);
  return v ? async () => v : missing(integration, name);
}

export interface LocalRuntime {
  readonly handle: ReturnType<typeof createRouter>;
  readonly baseUrl: string;
  /** Names of integrations that have a key, for the startup log. */
  readonly enabled: readonly string[];
}

export function buildLocalRuntime(env: NodeJS.ProcessEnv = process.env): LocalRuntime {
  const enabled: string[] = ['OpenStreetMap maps (no key)'];
  const baseUrl = (envValue(env, 'APP_BASE_URL') ?? `http://localhost:${envValue(env, 'PORT') ?? '3000'}`).replace(/\/$/, '');
  const appBaseUrl = async (): Promise<string> => baseUrl;

  const repo = new MemoryCaseRepository();
  const cases = new CaseService(repo, new MemoryEvidenceStore(), systemClock, randomIds);

  const hasAws = !!envValue(env, 'AWS_ACCESS_KEY_ID') && !!envValue(env, 'AWS_SECRET_ACCESS_KEY');
  const model = envValue(env, 'BEDROCK_MODEL_ID') ?? DEFAULT_MODEL;
  let llm: StructuredLlm = new UnconfiguredLlm();
  if (hasAws) {
    llm = new BedrockStructuredLlm(new BedrockRuntimeClient({ region: envValue(env, 'AWS_REGION') ?? 'ap-south-1' }), model, envValue(env, 'BEDROCK_VISION_MODEL_ID') ?? model);
    enabled.push('Amazon Bedrock AI');
  }
  if (envValue(env, 'TAVILY_API_KEY')) enabled.push('Tavily web research');
  if (envValue(env, 'SARVAM_API_KEY')) enabled.push('Sarvam speech-to-text');

  const svc = new ProcurementService(cases, repo, {
    llm,
    search: new TavilySearch(fromEnv(env, 'TAVILY_API_KEY', 'Web research (Tavily)')),
    maps: new OpenStreetMap(OSM_USER_AGENT),
    speech: new SarvamSpeechToText(fromEnv(env, 'SARVAM_API_KEY', 'Speech-to-text (Sarvam)')),
    messenger: new UnconfiguredMessenger(),
  }, { llmTokenBudgetPerCase: Number(envValue(env, 'LLM_TOKEN_BUDGET_PER_CASE') ?? DEFAULT_TOKEN_BUDGET), appBaseUrl });

  // One OmniDimension agent from the environment, or none (a call then reports "key not set").
  const omniKey = envValue(env, 'OMNIDIM_API_KEY');
  const omniAgent = Number(envValue(env, 'OMNIDIM_AGENT_ID'));
  const accounts = omniKey && Number.isInteger(omniAgent) && omniAgent > 0
    ? [{ name: 'local', agentId: omniAgent, fromNumberId: null, apiKey: async () => omniKey }]
    : [];
  if (accounts.length) enabled.push('OmniDimension calling agent');
  let callService: QuoteCallService | null = null;
  const provider = new OmniDimensionProvider(accounts, () => callService!.omniWebhookUrl());
  // The call webhook URL carries a token derived from this secret, so it is random per process unless set.
  const webhookSecret = envValue(env, 'GATEWAY_SECRET') ?? randomBytes(24).toString('hex');
  callService = new QuoteCallService(cases, repo, svc, provider, { baseUrl: appBaseUrl, secret: async () => webhookSecret });
  const calls: CallsWiring = { service: callService, twilio: null, baseUrl: appBaseUrl };

  // An empty secret keeps the internal (WhatsApp gateway) routes closed: requireSecret rejects it.
  const handle = createRouter(svc, cases, async () => envValue(env, 'GATEWAY_SECRET') ?? '', calls);
  return { handle, baseUrl, enabled };
}
