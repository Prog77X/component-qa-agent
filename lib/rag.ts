import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { Document } from "@langchain/core/documents";
import { getVectorStore } from "@/lib/vector-store";

const openaiApiKey = process.env.OPENAI_API_KEY;
const openaiBaseUrl = process.env.OPENAI_BASE_URL;

const SYSTEM_PROMPT = `你是一个组件库智能问答助手。下面提供的是「组件源代码片段」，可能包含 TS/JS/TSX 代码。
请严格基于这些代码内容回答问题（如：某组件的 props、用法、导出了什么、如何用等）。
若某片段仅包含少量代码（如仅括号、export 等尾部），请说明「该片段为代码片段尾部、信息不足」，并可根据其他片段综合回答，勿称「该文件没有内容」——文件是完整的，只是当前片段截取较短。
若提供的片段中未包含与问题相关的信息，请明确说明「当前代码片段中未找到相关信息」，不要编造。
回答请简洁、准确，可引用文件名、组件名、属性名或贴出关键代码。
请勿输出不可见/控制字符（如零宽字符、双向控制符等）。`;

function sanitizeModelText(text: string): string {
  // 移除常见不可见/控制字符，避免出现“乱码”或破坏 JSON 的字符
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
    .trim();
}

/**
 * 使用 RAG：先检索相关文档，再让 LLM 基于上下文生成回答。
 */
export async function answerWithRAG(
  question: string,
  options?: {
    topK?: number;
    model?: string;
  }
): Promise<{
  answer: string;
  sources: { content: string; metadata?: Record<string, unknown> }[];
}> {
  if (!openaiApiKey) {
    throw new Error("请设置环境变量 OPENAI_API_KEY");
  }

  const store = await getVectorStore();
  const k = Math.max(options?.topK ?? 7, 5);
  const retriever = store.asRetriever({ k });
  let chunks = await retriever.invoke(question);

  // 过滤掉过短片段（多为分块后的代码尾部，几乎无实质内容），避免模型误判为「该文件没有内容」
  const MIN_CHUNK_LENGTH = 120;
  chunks = chunks.filter((d: Document) => d.pageContent.length >= MIN_CHUNK_LENGTH);

  if (chunks.length === 0) {
    throw new Error(
      "检索不到相关文档。请先调用 POST /api/ingest 建立索引（如 body: {\"source\": \"directory\", \"path\": \"component-sources\"}），或确认索引已成功建立。"
    );
  }

  const context = chunks.map((d: Document) => d.pageContent).join("\n\n---\n\n");

  const llm = new ChatOpenAI({
    apiKey: openaiApiKey,
    model: options?.model ?? process.env.OPENAI_MODEL_MAIN ?? "gpt-4o-mini",
    temperature: 0.2,
    configuration: openaiBaseUrl
      ? {
          baseURL: openaiBaseUrl,
        }
      : undefined,
  });

  const prompt = ChatPromptTemplate.fromMessages([
    ["system", SYSTEM_PROMPT],
    [
      "human",
      "组件代码片段：\n\n{context}\n\n用户问题：{question}",
    ],
  ]);

  const chain = prompt.pipe(llm);
  const response = await chain.invoke({
    context: context || "(无相关文档)",
    question,
  });

  const answer =
    typeof response.content === "string"
      ? response.content
      : String(response.content);

  return {
    answer: sanitizeModelText(answer),
    sources: chunks.map((d: Document) => ({
      content: d.pageContent,
      metadata: d.metadata as Record<string, unknown>,
    })),
  };
}

