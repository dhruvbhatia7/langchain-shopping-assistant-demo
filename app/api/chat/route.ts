import { NextRequest, NextResponse } from "next/server";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { AIMessage, ToolMessage } from "@langchain/core/messages";
import { MemoryVectorStore } from "langchain/vectorstores/memory";

// ---- Step 1: Static product catalog ----
type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  tags: string[];
  description: string;
};

const CATALOG: Product[] = [
  {
    id: "tshirt-basic",
    name: "Classic Cotton T-Shirt",
    category: "Apparel",
    price: 19.99,
    tags: ["tshirt", "shirt", "cotton", "casual", "top"],
    description: "Soft, breathable cotton tee for everyday wear.",
  },
  {
    id: "sneaker-run",
    name: "Lightweight Running Shoes",
    category: "Footwear",
    price: 69.0,
    tags: ["shoes", "sneakers", "running", "sport", "footwear"],
    description: "Cushioned, breathable sneakers for daily runs and walks.",
  },
  {
    id: "hoodie-cozy",
    name: "Cozy Fleece Hoodie",
    category: "Apparel",
    price: 49.0,
    tags: ["hoodie", "sweatshirt", "warm", "casual"],
    description: "Warm fleece hoodie with a relaxed fit and front pocket.",
  },
  {
    id: "jeans-straight",
    name: "Straight-Leg Jeans",
    category: "Apparel",
    price: 59.0,
    tags: ["jeans", "denim", "pants", "casual"],
    description: "Durable denim with a classic straight-leg cut.",
  },
  {
    id: "boots-trail",
    name: "Trail Hiking Boots",
    category: "Footwear",
    price: 99.0,
    tags: ["boots", "hiking", "outdoor", "waterproof"],
    description: "Supportive, waterproof boots for rugged trails.",
  },
];

// ---- Step 2: Create a vector store from catalog ----
let vectorStore: MemoryVectorStore | null = null;

async function initVectorStore() {
  if (!vectorStore) {
    vectorStore = await MemoryVectorStore.fromTexts(
      CATALOG.map(
        (p) =>
          `${p.name}. ${p.description}. Category: ${p.category}. Tags: ${p.tags.join(
            ", "
          )}`
      ),
      CATALOG,
      new OpenAIEmbeddings({
        apiKey: process.env.OPENAI_API_KEY,
        model: "text-embedding-3-small",
      })
    );
  }
  return vectorStore;
}

// ---- Step 3: Define the RAG search tool ----
const SearchSchema = z.object({
  query: z.string().describe("User shopping need, e.g. 'warm shoes for winter'"),
});

const searchCatalogTool = new DynamicStructuredTool({
  name: "search_catalog",
  description:
    "Retrieve top matching products from the catalog using semantic search.",
  schema: SearchSchema,
  func: async ({ query }) => {
    const store = await initVectorStore();
    const results = await store.similaritySearch(query, 3);
    const products = results.map((r) => r.metadata as Product);
    return JSON.stringify(products);
  },
});

// ---- Step 4: Bind the tool to the model ----
const toolCallingModel = new ChatOpenAI({
  temperature: 0.3,
  apiKey: process.env.OPENAI_API_KEY,
  model: "gpt-4o-mini",
}).bindTools([searchCatalogTool]);

// ---- Step 5: Prompt to control the output format ----
const prompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    'You are a helpful assistant. If the user asks for product recommendations, call the search_catalog tool. Always respond as a compact JSON object with keys "text" (short natural language reply) and "suggestions" (array of products with id, name, category, price, description). Do not include any extra prose outside JSON.',
  ],
  ["human", "User message: {input}"],
]);

// ---- Step 6: API route handler ----
export async function POST(req: NextRequest) {
  const body = await req.json();
  const input = body?.prompt ?? body?.question ?? "";

  const baseMessages = await prompt.formatMessages({ input });

  // First model call
  const ai1 = await toolCallingModel.invoke(baseMessages);

  // @ts-ignore - tool_calls may exist on AIMessage
  const toolCalls = (ai1 as any)?.tool_calls ?? [];
  let finalAi: AIMessage = ai1;

  if (Array.isArray(toolCalls) && toolCalls.length > 0) {
    const toolsIndex: Record<string, DynamicStructuredTool> = {
      [searchCatalogTool.name]: searchCatalogTool,
    };

    const toolResults: ToolMessage[] = [];
    for (const call of toolCalls) {
      const name = call.name as string;
      const args = call.args as unknown;
      const id = call.id as string | undefined;
      const tool = toolsIndex[name];
      if (!tool) continue;

      let content = "";
      try {
        const result = await tool.invoke(args as any);
        content = typeof result === "string" ? result : JSON.stringify(result);
      } catch (err: any) {
        content = JSON.stringify({ error: err?.message || "tool_failed" });
      }
      toolResults.push(new ToolMessage({ content, tool_call_id: id ?? name }));
    }

    finalAi = await toolCallingModel.invoke([
      ...baseMessages,
      ai1,
      ...toolResults,
    ]);
  }

  const raw =
    typeof finalAi.content === "string"
      ? finalAi.content
      : JSON.stringify(finalAi.content);

  let parsed: any = null;
  try {
    parsed = JSON.parse(raw);
  } catch {}

  if (parsed && typeof parsed === "object") {
    return NextResponse.json({
      text: parsed.text ?? "",
      suggestions: parsed.suggestions ?? [],
      raw,
    });
  }

  return NextResponse.json({ text: raw, suggestions: [], raw });
}