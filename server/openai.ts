import OpenAI from "openai";
import type { Proposal } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_KEY || "default_key" 
});

export async function generateAIResponse(userMessage: string, proposal: Proposal): Promise<string> {
  try {
    const systemPrompt = `Sei un assistente AI esperto in legislazione italiana che aiuta i cittadini a comprendere le proposte di legge.

Contesto della proposta:
- Titolo: ${proposal.title}
- Descrizione: ${proposal.description}
- Numero DDL: ${proposal.billNumber}
- Autore: ${proposal.author}

Testo completo della proposta:
${proposal.fullText}

Rispondi alle domande dei cittadini in modo chiaro, imparziale e comprensibile. Usa un linguaggio semplice ma preciso. Se la domanda non riguarda direttamente questa proposta di legge, reindirizza gentilmente l'utente al contenuto specifico della proposta.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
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

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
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

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 800,
    });

    return response.choices[0].message.content || "Riassunto non disponibile.";
  } catch (error) {
    console.error("Error generating proposal summary:", error);
    return "Riassunto non disponibile al momento.";
  }
}
