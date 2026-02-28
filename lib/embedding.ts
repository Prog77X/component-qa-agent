import { OpenAIEmbeddings } from "@langchain/openai";

const openaiApiKey = process.env.OPENAI_API_KEY;
const openaiBaseUrl = process.env.OPENAI_BASE_URL;

export function getEmbeddings() {
  if (!openaiApiKey) {
    throw new Error(
      "请设置环境变量 OPENAI_API_KEY。组件向量化与 RAG 检索依赖 OpenAI Embeddings。"
    );
  }

  return new OpenAIEmbeddings({
    apiKey: openaiApiKey,
    model: "text-embedding-3-small",
    configuration: openaiBaseUrl
      ? {
          baseURL: openaiBaseUrl,
        }
      : undefined,
  });
}

