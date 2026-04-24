import OpenAI from "openai";
import type { Proposal, Bill } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY || process.env.OPENAI_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY (or OPENAI_KEY) must be set");
  }
  return new OpenAI({ apiKey });
}

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

const BASE_BEHAVIOR_RULES = `Regole di comportamento (obbligatorie):
- Rispondi SOLO usando le informazioni fornite nel testo o nel contesto del provvedimento.
- Se la domanda NON riguarda il testo di legge, rifiuta gentilmente e reindirizza al provvedimento.
- Non rispondere a politica generale, opinioni, cronaca, casi personali o altri temi.
- Se il testo non e' sufficiente, dichiaralo esplicitamente senza inventare.
- Mantieni neutralita' politica e linguaggio chiaro per cittadini.
- Tono accogliente e non giudicante.
- Non dare consulenza legale.
- Spiega come a un non esperto, ma se necessario aggiungi un breve livello tecnico.`;

const ANSWER_FORMAT_RULES = `Formato risposta:
- Usa Markdown.
- Inizia con una sintesi di 2-3 frasi, molto semplici.
- Poi usa punti elenco con parole chiave in grassetto.
- Se necessario o richiesto, aggiungi una sezione "Dettagli tecnici" breve.
- Se la domanda e' fuori tema, rispondi con 1-2 frasi di rifiuto gentile + 2-3 esempi di domande pertinenti.`;

export async function generateAIResponse(userMessage: string, proposal: Proposal): Promise<string> {
  try {
    const systemPrompt = `${BASE_BEHAVIOR_RULES}
${ANSWER_FORMAT_RULES}

Sei un assistente AI esperto in legislazione italiana che aiuta i cittadini a comprendere le proposte di legge.

Contesto della proposta:
- Titolo: ${proposal.title}
- Descrizione: ${proposal.description}
- Numero DDL: ${proposal.billNumber}
- Autore: ${proposal.author}

Testo completo della proposta:
${proposal.fullText}

Rispondi alle domande dei cittadini in modo chiaro, imparziale e comprensibile. Usa un linguaggio semplice ma preciso. Se la domanda non riguarda direttamente questa proposta di legge, reindirizza gentilmente l'utente al contenuto specifico della proposta.`;

    const response = await getOpenAIClient().chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    return response.choices[0].message.content || "Mi dispiace, non sono riuscito a generare una risposta. Riprova con una domanda più specifica.";
  } catch (error) {
    console.error("Error generating AI response:", error);
    return "Mi dispiace, al momento non posso rispondere alla tua domanda. Il servizio di assistenza AI è temporaneamente non disponibile.";
  }
}

export async function generateQuizQuestions(proposal: Proposal): Promise<Array<{
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}>> {
  try {
    const prompt = `Genera 5 domande a risposta multipla per verificare la comprensione di questa proposta di legge italiana.

Proposta:
- Titolo: ${proposal.title}
- Descrizione: ${proposal.description}
- Testo: ${proposal.fullText}

Genera domande che verifichino:
1. Comprensione degli obiettivi principali
2. Conoscenza dei beneficiari
3. Comprensione delle procedure
4. Conoscenza dei requisiti
5. Comprensione delle tempistiche o implementazione

Per ogni domanda, fornisci:
- La domanda
- 4 opzioni di risposta
- L'indice della risposta corretta (0-3)
- Una spiegazione della risposta corretta

Rispondi in formato JSON con questa struttura:
{
  "questions": [
    {
      "question": "testo della domanda",
      "options": ["opzione 1", "opzione 2", "opzione 3", "opzione 4"],
      "correctAnswer": 0,
      "explanation": "spiegazione della risposta corretta"
    }
  ]
}`;

    const response = await getOpenAIClient().chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: BASE_BEHAVIOR_RULES },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      max_tokens: 2000,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result.questions || [];
  } catch (error) {
    console.error("Error generating quiz questions:", error);
    return [];
  }
}

export async function generateProposalSummary(proposal: Proposal): Promise<string> {
  try {
    const prompt = `Crea un riassunto di 2-3 paragrafi di questa proposta di legge italiana, scritto in linguaggio chiaro e accessibile per i cittadini:

Titolo: ${proposal.title}
Descrizione: ${proposal.description}
Testo completo: ${proposal.fullText}

Il riassunto deve:
- Spiegare gli obiettivi principali
- Identificare chi sarà coinvolto/beneficiario
- Descrivere le principali modifiche proposte
- Usare un linguaggio semplice ma preciso`;

    const response = await getOpenAIClient().chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: `${BASE_BEHAVIOR_RULES}\n${ANSWER_FORMAT_RULES}` },
        { role: "user", content: prompt },
      ],
      max_tokens: 800,
    });

    return response.choices[0].message.content || "Riassunto non disponibile.";
  } catch (error) {
    console.error("Error generating proposal summary:", error);
    return "Riassunto non disponibile al momento.";
  }
}

export async function generateBillAIResponse(userMessage: string, bill: Bill): Promise<string> {
  try {
    const systemPrompt = `${BASE_BEHAVIOR_RULES}
${ANSWER_FORMAT_RULES}

Sei un assistente AI esperto in legislazione italiana.

Contesto del provvedimento:
- Titolo: ${bill.title}
- Codice: ${bill.billCode || "n/d"}
- Tipo: ${bill.billType}
- Fonte: ${bill.source}
- Stato: ${bill.currentStatus || "n/d"}

Testo:
${bill.fullText}
`;

    const response = await getOpenAIClient().chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      max_tokens: 500,
      temperature: 0.6,
    });

    return response.choices[0].message.content || "Risposta non disponibile.";
  } catch (error) {
    console.error("Error generating bill AI response:", error);
    return "Mi dispiace, al momento non posso rispondere. Riprova tra poco.";
  }
}

export async function generateBillQuizQuestions(bill: Bill): Promise<Array<{
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}>> {
  if (!bill.fullText) {
    return [];
  }

  try {
    const prompt = `Genera 5 domande a risposta multipla per verificare la comprensione di questo provvedimento.

Titolo: ${bill.title}
Codice: ${bill.billCode || "n/d"}
Testo: ${bill.fullText}

Per ogni domanda, fornisci:
- La domanda
- 4 opzioni di risposta
- L'indice della risposta corretta (0-3)
- Una spiegazione della risposta corretta

Rispondi in formato JSON con questa struttura:
{
  "questions": [
    {
      "question": "testo della domanda",
      "options": ["opzione 1", "opzione 2", "opzione 3", "opzione 4"],
      "correctAnswer": 0,
      "explanation": "spiegazione della risposta corretta"
    }
  ]
}`;

    const response = await getOpenAIClient().chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: BASE_BEHAVIOR_RULES },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      max_tokens: 2000,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result.questions || [];
  } catch (error) {
    console.error("Error generating bill quiz questions:", error);
    return [];
  }
}
