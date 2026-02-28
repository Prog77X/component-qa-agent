import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { setVectorStoreFromDocuments } from "@/lib/vector-store";
import {
  loadComponentCodeFromDir,
  DEFAULT_COMPONENT_SOURCES_DIR,
} from "./load-component-code";

export interface ComponentDoc {
  name: string;
  description: string;
  props?: string;
  usage?: string;
  examples?: string;
}

const defaultChunkSize = 800;
const defaultChunkOverlap = 120;

/**
 * 将组件文档列表转为 LangChain Document，便于分块与向量化。
 */
export function componentDocsToDocuments(
  components: ComponentDoc[],
  options?: { baseSource?: string }
): Document[] {
  const base = options?.baseSource ?? "component-doc";
  return components.map((c) => {
    const parts: string[] = [
      `# ${c.name}`,
      c.description,
      c.props ? `## Props\n${c.props}` : "",
      c.usage ? `## 用法\n${c.usage}` : "",
      c.examples ? `## 示例\n${c.examples}` : "",
    ].filter(Boolean);
    return new Document({
      pageContent: parts.join("\n\n"),
      metadata: {
        source: `${base}/${c.name}`,
        componentName: c.name,
      },
    });
  });
}

/**
 * 对代码文档进行分块（适合 TS/JS/TSX），尽量在函数/导出边界切分。
 */
export async function splitCodeDocuments(
  documents: Document[],
  options?: { chunkSize?: number; chunkOverlap?: number }
): Promise<Document[]> {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: options?.chunkSize ?? 1200,
    chunkOverlap: options?.chunkOverlap ?? 200,
    separators: ["\n\nfunction ", "\n\nconst ", "\n\nexport ", "\n\nimport ", "\n\n", "\n", " ", ""],
  });
  return splitter.splitDocuments(documents);
}

/**
 * 从固定目录加载组件代码 → 分块 → 向量化存储。
 * @param dirPath 相对项目根或绝对路径，默认 component-sources
 */
export async function ingestFromComponentDir(
  dirPath: string = DEFAULT_COMPONENT_SOURCES_DIR,
  options?: {
    chunkSize?: number;
    chunkOverlap?: number;
  }
): Promise<{ fileCount: number; chunkCount: number }> {
  const docs = await loadComponentCodeFromDir(dirPath);
  if (docs.length === 0) {
    throw new Error(`目录下未找到可用的组件代码文件: ${dirPath}`);
  }
  const split = await splitCodeDocuments(docs, {
    chunkSize: options?.chunkSize,
    chunkOverlap: options?.chunkOverlap,
  });
  await ingestDocuments(split);
  return { fileCount: docs.length, chunkCount: split.length };
}

/**
 * 对文档进行分块。
 */
export async function splitDocuments(
  documents: Document[],
  options?: { chunkSize?: number; chunkOverlap?: number }
): Promise<Document[]> {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: options?.chunkSize ?? defaultChunkSize,
    chunkOverlap: options?.chunkOverlap ?? defaultChunkOverlap,
    separators: ["\n\n## ", "\n\n", "\n", " ", ""],
  });
  return splitter.splitDocuments(documents);
}

/**
 * 执行向量化并写入向量库。
 * 未配置 CHROMA_URL 时写入内存；配置后写入 Chroma（持久化）。
 */
export async function ingestDocuments(documents: Document[]): Promise<void> {
  await setVectorStoreFromDocuments(documents);
}

/**
 * 一站式：组件列表 -> Document -> 分块 -> 向量化存储。
 */
export async function ingestComponentDocs(
  components: ComponentDoc[],
  options?: {
    chunkSize?: number;
    chunkOverlap?: number;
    baseSource?: string;
  }
): Promise<void> {
  const docs = componentDocsToDocuments(components, {
    baseSource: options?.baseSource,
  });
  const split = await splitDocuments(docs, {
    chunkSize: options?.chunkSize,
    chunkOverlap: options?.chunkOverlap,
  });
  await ingestDocuments(split);
}
