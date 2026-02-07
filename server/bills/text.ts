import pdfParse from "pdf-parse";
import he from "he";
import { storage } from "../storage";

const { decode } = he;

const MAX_TEXT_LENGTH = 20000;


function normalizeText(input: string) {
  const trimmed = input.replace(/\s+/g, " ").trim();
  return trimmed.length > MAX_TEXT_LENGTH ? trimmed.slice(0, MAX_TEXT_LENGTH) : trimmed;
}

function decodeHtmlEntities(input: string) {
  return decode(input);
}

function extractTextFromHtml(html: string) {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");
  const withoutTags = withoutScripts.replace(/<[^>]+>/g, " ");
  const decoded = decodeHtmlEntities(withoutTags);
  return normalizeText(decoded);
}

function isPdfContent(contentType: string, url: string, buffer?: Buffer) {
  if (contentType.includes("pdf") || url.toLowerCase().endsWith(".pdf")) {
    return true;
  }
  if (buffer && buffer.slice(0, 4).toString("utf8") === "%PDF") {
    return true;
  }
  return false;
}

function isHtmlContent(contentType: string, url: string) {
  return contentType.includes("html") || url.toLowerCase().endsWith(".html");
}

async function fetchTextFromUrl(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch document: ${response.status}`);
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const buffer = Buffer.from(await response.arrayBuffer());

  if (isPdfContent(contentType, url, buffer)) {
    const parsed = await pdfParse(buffer);
    return parsed.text || "";
  }

  const text = buffer.toString("utf8");
  if (isHtmlContent(contentType, url)) {
    return extractTextFromHtml(text);
  }

  if (contentType.includes("text/plain")) {
    return normalizeText(text);
  }

  throw new Error(`Unsupported content type: ${contentType}`);
}

export async function ensureBillText(billId: number) {
  const bill = await storage.getBill(billId);
  if (!bill) {
    return undefined;
  }

  if (bill.fullText) {
    return bill.fullText;
  }

  const sources = [bill.officialUrl, bill.documentUrl]
    .filter((url): url is string => Boolean(url) && url!.startsWith("http"));

  for (const source of sources) {
    try {
      const text = await fetchTextFromUrl(source);
      if (!text) {
        continue;
      }

      const normalized = normalizeText(text);
      await storage.updateBillText(bill.id, normalized);
      return normalized;
    } catch (error) {
      console.error("Failed to extract bill text from source:", source, error);
    }
  }

  return undefined;
}
