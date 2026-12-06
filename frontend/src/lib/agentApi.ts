/**
 * Client for the separate HarvestBridge backend (../backend).
 * Set VITE_AGENT_API_URL in frontend/.env if the backend is not on localhost:5000.
 */
export const AGENT_API_URL: string =
  (import.meta.env.VITE_AGENT_API_URL as string | undefined)?.replace(/\/$/, "") ||
  // same computer name the site was opened with (localhost, 127.0.0.1, …), port 5000
  `${window.location.protocol}//${window.location.hostname}:5000`;

export type QualityGrade =
  | "Grade A - Export / Premium"
  | "Grade A - Premium"
  | "Grade B - Standard"
  | "Fair Average Quality (FAQ)";

export interface SellFormFields {
  productId?: string;
  bagCount?: number;
  bagWeightKg?: number;
  qualityGrade?: QualityGrade;
  moisturePercent?: number;
  expectedPricePerQuintal?: number;
  farmLocation?: string;
  notes?: string;
}

export type AgentAction =
  | { type: "open_sell_form" }
  | { type: "fill_sell_form"; fields: SellFormFields }
  | { type: "submit_sell_form" }
  | { type: "navigate"; page: "dashboard" | "profile" | "admin" };

export interface AgentContext {
  screen: "dashboard" | "sell_form";
  /** language chosen in the page's language picker; the agent replies only in this or English */
  uiLanguage?: string;
  role: "farmer" | "buyer";
  userName?: string;
  form?: SellFormFields & { productName?: string };
  products: { id: string; name: string; category: string; suggestedMandiRate: number; standardBagWeight: number }[];
  mandiRates: { commodity: string; marketName: string; state: string; todayPrice: number; trend: string; changePercent: number }[];
}

export interface AgentResult {
  transcript: string;
  language: string;
  reply: string;
  /** The reply in Latin letters as pronounced, for English-only voices */
  replyRoman: string;
  actions: AgentAction[];
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${AGENT_API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(`Can't reach the Krishi AI server at ${AGENT_API_URL}. Is the backend running?`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Server error ${res.status}`);
  return data as T;
}

let healthCache: Promise<{ tts?: string }> | null = null;

export const agentApi = {
  /** Cached: is Gemini voice available ("gemini") or must the browser speak ("browser")? */
  health: () =>
    (healthCache ??= fetch(`${AGENT_API_URL}/api/health`)
      .then((r) => r.json())
      .catch(() => {
        healthCache = null;
        return {};
      })),

  chat: (body: {
    sessionId: string;
    message?: string;
    audioBase64?: string;
    mimeType?: string;
    history: { role: "user" | "assistant"; text: string }[];
    context: AgentContext;
  }) => post<AgentResult>("/api/agent/chat", body),

  speak: (text: string, language?: string) =>
    post<{ audioBase64: string; mimeType: string }>("/api/agent/speak", { text, language }),
};
