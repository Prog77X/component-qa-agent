import { readdir, readFile } from "fs/promises";
import path from "path";
import { Document } from "@langchain/core/documents";

/** 默认扫描的组件代码扩展名 */
const CODE_EXTENSIONS = new Set([".tsx", ".ts", ".jsx", ".js"]);

/**
 * 从固定目录加载所有组件代码文件（含子目录），转为 LangChain Document。
 * - 支持扁平文件：component-sources/Button.tsx → componentName: "Button"
 * - 支持目录形式：component-sources/bas-drawer/index.tsx 或 component-sources/@bas-drawer/index.tsx → componentName: "bas-drawer" / "@bas-drawer"
 * 每个文件一个 Document，metadata 含 filePath、fileName、componentName、folderName（在子目录时）。
 */
export async function loadComponentCodeFromDir(
  dirPath: string
): Promise<Document[]> {
  const absolutePath = path.isAbsolute(dirPath)
    ? dirPath
    : path.join(process.cwd(), dirPath);

  const documents: Document[] = [];
  await collectDocumentsFromDir(absolutePath, dirPath, documents);
  return documents;
}

/**
 * 递归扫描目录：子目录中的文件也会被加载；若文件名为 index.tsx/index.ts，componentName 取所在目录名（兼容 bas-drawer、@bas-drawer 等形式）。
 */
async function collectDocumentsFromDir(
  absoluteDir: string,
  relativeDir: string,
  documents: Document[]
): Promise<void> {
  const entries = await readdir(absoluteDir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(absoluteDir, entry.name);
    const relativePath = path.join(relativeDir, entry.name);

    if (entry.isDirectory()) {
      await collectDocumentsFromDir(fullPath, relativePath, documents);
      continue;
    }

    if (!entry.isFile()) continue;

    const ext = path.extname(entry.name).toLowerCase();
    if (!CODE_EXTENSIONS.has(ext)) continue;

    const content = await readFile(fullPath, "utf-8");
    const baseName = path.basename(entry.name, ext);
    const parentDirName = path.basename(absoluteDir);
    // 目录形式：xxx/index.tsx 或 @xxx/index.tsx → componentName 用目录名
    const componentName =
      baseName.toLowerCase() === "index" ? parentDirName : baseName;

    const filePathRelative = path.relative(process.cwd(), fullPath);
    const metadata: Record<string, string> = {
      source: fullPath,
      filePath: filePathRelative,
      fileName: entry.name,
      componentName,
    };
    // 仅在「根下的子目录」内文件上标记 folderName（如 bas-drawer/index.tsx、@bas-drawer/index.tsx）
    const segments = relativePath.split(path.sep).filter(Boolean);
    if (segments.length > 2) {
      metadata.folderName = parentDirName;
    }

    documents.push(
      new Document({
        pageContent: formatCodeDocument(relativePath, content),
        metadata,
      })
    );
  }
}

/**
 * 为便于检索，在纯代码前加一行标题，便于语义匹配。
 */
function formatCodeDocument(fileName: string, code: string): string {
  return `# 组件文件: ${fileName}\n\n\`\`\`\n${code}\n\`\`\``;
}

/** 项目内默认组件代码目录（相对项目根） */
export const DEFAULT_COMPONENT_SOURCES_DIR = "component-sources";
