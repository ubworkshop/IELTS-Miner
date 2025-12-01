import { GoogleGenAI } from "@google/genai";
import { UploadedFile, SearchResult } from "../types";
import { parseMarkdownTable } from "../utils/fileHelpers";

const SAFE_PAYLOAD_LIMIT = 600 * 1024; // 600KB safety limit for browser XHR

/**
 * Helper to extract only paragraphs containing the query from large files.
 * This prevents the API request from crashing due to size limits.
 */
const extractRelevantContext = (files: UploadedFile[], query: string): { text: string, extracted: boolean } => {
  const totalSize = files.reduce((acc, f) => acc + f.data.length, 0);

  // If total size is small enough, send full documents for best context
  if (totalSize < SAFE_PAYLOAD_LIMIT) {
    const fullText = files.map(f => 
      `--- BEGIN DOCUMENT: ${f.name} ---\n${f.data}\n--- END DOCUMENT ---`
    ).join('\n\n');
    return { text: fullText, extracted: false };
  }

  // Otherwise, perform client-side filtering
  const chunks: string[] = [];
  const normalizedQuery = query.toLowerCase().trim();
  
  // simple heuristic: if query is long, use it. If short (<= 4 chars), might match too many unrelated things, 
  // but we still need to filter.
  
  files.forEach(file => {
    // Split by double newline to get paragraphs
    const paragraphs = file.data.split(/\n\s*\n/);
    
    paragraphs.forEach(p => {
      // Loose match: check if paragraph contains the query string
      if (p.toLowerCase().includes(normalizedQuery)) {
        chunks.push(`Source: ${file.name}\nContent: ...${p.trim()}...`);
      }
    });
  });

  if (chunks.length === 0) {
    return { text: "", extracted: true };
  }

  // Limit chunks if they are still somehow too huge (unlikely with specific queries)
  const joinedChunks = chunks.join('\n\n---\n\n');
  return { 
    text: `--- EXCERPTS FROM DOCUMENTS CONTAINING "${query}" ---\n${joinedChunks.slice(0, SAFE_PAYLOAD_LIMIT)}`, 
    extracted: true 
  };
};

export const searchInDocuments = async (
  files: UploadedFile[],
  query: string,
  modelName: string = 'gemini-3-pro-preview'
): Promise<SearchResult[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key not found in environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // 1. Prepare Content using Smart Extraction
  const { text: contextData, extracted } = extractRelevantContext(files, query);

  if (!contextData && extracted) {
    // If we extracted but found nothing locally, return empty immediately
    return [];
  }

  // 2. Construct Prompt
  const systemInstruction = `You are an expert IELTS vocabulary tutor and translator. 
Search for the target word and its morphological variations in the provided text.
Find sentences that are structurally complex, academic, and suitable for high-band IELTS writing.
${extracted ? "NOTE: You are analyzing PRE-FILTERED EXCERPTS from larger documents. Treat them as the source material." : ""}`;

  const userPrompt = `Target Word: "${query}"

1. Analyze the provided text.
2. Find the word and its variations (e.g. "vulnerable" -> "vulnerability", "invulnerable").
3. Select up to 5 BEST examples sorted by sentence complexity and academic tone.
4. Return a Markdown table.
5. Columns must be exactly: Source | Target Sentence | Chinese Translation | Context
6. In "Target Sentence", bold the keyword (e.g. **word**) using markdown.
7. In "Chinese Translation", translate the *entire* target sentence into fluent, academic Chinese.
8. In "Context", provide a concise Chinese definition of the word in that specific context.

If no results, return: NO_RESULTS_FOUND`;

  // 3. Call API
  try {
    const response = await ai.models.generateContent({
      model: modelName,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.1,
      },
      contents: {
        role: 'user',
        parts: [
          { text: contextData },
          { text: userPrompt }
        ]
      }
    });

    const text = response.text;
    
    if (!text || text.includes('NO_RESULTS_FOUND')) {
      return [];
    }

    return parseMarkdownTable(text);

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    if (error.message?.includes('xhr error') || error.message?.includes('500') || error.message?.includes('413')) {
      throw new Error("Network Error: The request payload is too large. Please try searching for a more specific term or reducing the number of files.");
    }
    throw error;
  }
};