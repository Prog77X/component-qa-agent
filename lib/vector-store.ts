import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import type { Document } from "@langchain/core/documents";
import { ChromaClient } from "chromadb";
import { getEmbeddings } from "./embedding";

const CHROMA_URL = process.env.CHROMA_URL ?? "http://localhost:8000";
const CHROMA_COLLECTION = process.env.CHROMA_COLLECTION ?? "component-qa";
const silenceChromaWarnings = process.env.CHROMA_SILENCE_WARNINGS !== "0";

/** 未配置 CHROMA_URL 时使用内存存储，配置后使用 Chroma（持久化到 Chroma 服务） */
const useChroma = Boolean(process.env.CHROMA_URL?.trim());

// 使用 globalThis 保证同一 Node 进程内所有路由共享同一份内存 store
const globalForVectorStore = globalThis as unknown as {
  __component_qa_vector_store__: MemoryVectorStore | null;
  __component_qa_chroma_client__: ChromaClient | null;
  __component_qa_chroma_warn_patched__?: boolean;
  __component_qa_console_warn__?: typeof console.warn;
  __component_qa_stderr_write__?: typeof process.stderr.write;
};

function getMemoryStoreRef(): MemoryVectorStore | null {
  return globalForVectorStore.__component_qa_vector_store__ ?? null;
}

function setMemoryStoreRef(store: MemoryVectorStore | null): void {
  globalForVectorStore.__component_qa_vector_store__ = store;
}

function installChromaWarningFilter(): void {
  if (globalForVectorStore.__component_qa_chroma_warn_patched__) return;
  globalForVectorStore.__component_qa_chroma_warn_patched__ = true;

  const originalWarn = console.warn.bind(console);
  globalForVectorStore.__component_qa_console_warn__ = originalWarn;

  console.warn = (...args: unknown[]) => {
    const first = args[0];
    const msg = typeof first === "string" ? first : "";
    // chromadb SDK 会在 collection 未配置 embedding function 时输出该 warning；
    // 我们通过 LangChain 在本地计算 embeddings 并直接 upsert/query embeddings，因此该 warning 对本项目是噪音。
    if (
      msg.startsWith(
        "No embedding function configuration found for collection "
      ) &&
      msg.includes("will fail unless you provide them embeddings directly")
    ) {
      return;
    }
    originalWarn(...args);
  };

  // Next dev 环境里 console.warn 可能被框架重新包裹；再对 stderr 做同样的按行过滤，确保不刷屏。
  if (!globalForVectorStore.__component_qa_stderr_write__) {
    const originalWrite = process.stderr.write.bind(process.stderr);
    globalForVectorStore.__component_qa_stderr_write__ = originalWrite;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (process.stderr.write as any) = (chunk: any, ...rest: any[]) => {
      try {
        const text =
          typeof chunk === "string"
            ? chunk
            : Buffer.isBuffer(chunk)
              ? chunk.toString("utf8")
              : String(chunk);
        if (
          text.includes("No embedding function configuration found for collection ") &&
          text.includes("will fail unless you provide them embeddings directly")
        ) {
          return true;
        }
      } catch {
        // ignore
      }
      return originalWrite(chunk, ...rest);
    };
  }
}

function getChromaClient(): ChromaClient {
  const existing = globalForVectorStore.__component_qa_chroma_client__ ?? null;
  if (existing) return existing;

  // 支持 CHROMA_URL=http://localhost:8000 或 https://example.com:443
  const parsed = new URL(CHROMA_URL);
  const host = parsed.hostname || "localhost";
  const ssl = parsed.protocol === "https:";
  const port = parsed.port ? Number(parsed.port) : 8000;

  if (silenceChromaWarnings) {
    installChromaWarningFilter();
  }
  const client = new ChromaClient({ host, port, ssl });
  globalForVectorStore.__component_qa_chroma_client__ = client;
  return client;
}

/**
 * 获取向量存储。
 * - 未配置 CHROMA_URL：返回内存 store，若未建索引则抛错。
 * - 已配置 CHROMA_URL：每次返回连接同一 collection 的 Chroma 实例（数据持久化在 Chroma 服务）。
 */
export async function getVectorStore(): Promise<MemoryVectorStore | Chroma> {
  if (useChroma) {
    const embeddings = getEmbeddings();
    return new Chroma(embeddings, {
      index: getChromaClient(),
      collectionName: CHROMA_COLLECTION,
    });
  }

  const store = getMemoryStoreRef();
  if (!store) {
    throw new Error(
      "尚未建立向量索引。请先调用 POST /api/ingest（如 body: {\"source\": \"directory\", \"path\": \"component-sources\"}），再调用 POST /api/chat 进行问答。"
    );
  }
  return store;
}

/**
 * 设置内存向量存储（仅在使用内存模式时由 ingest 调用）。
 */
export function setVectorStore(store: MemoryVectorStore): void {
  setMemoryStoreRef(store);
}

/**
 * 将文档向量化并写入存储。
 * - 内存模式：MemoryVectorStore.fromDocuments 后 setVectorStore。
 * - Chroma 模式：Chroma.fromDocuments 写入 Chroma 服务（持久化），无需在进程内保存实例。
 */
export async function setVectorStoreFromDocuments(
  documents: Document[]
): Promise<void> {
  const embeddings = getEmbeddings();

  if (useChroma) {
    await Chroma.fromDocuments(documents, embeddings, {
      index: getChromaClient(),
      collectionName: CHROMA_COLLECTION,
    });
    return;
  }

  const store = await MemoryVectorStore.fromDocuments(documents, embeddings);
  setMemoryStoreRef(store);
}

/**
 * 重置向量存储（仅影响内存模式；Chroma 模式需在 Chroma 服务侧删除 collection）。
 */
export function resetVectorStore(): void {
  setMemoryStoreRef(null);
}
