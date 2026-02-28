/**
 * 命令行执行向量化（文档或组件代码目录）。
 * 使用方式：
 *   npm run ingest           — 使用示例组件文档
 *   npm run ingest -- --dir  — 使用 component-sources 目录下的组件代码
 * 注意：脚本进程退出后内存索引会丢失，实际问答请在启动服务后调用 POST /api/ingest 建索引。
 */
import {
  ingestComponentDocs,
  ingestFromComponentDir,
} from "../lib/ingest";
import { sampleComponents } from "../content/sample-components";
import { DEFAULT_COMPONENT_SOURCES_DIR } from "../lib/load-component-code";

async function main() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("请设置环境变量 OPENAI_API_KEY");
    process.exit(1);
  }

  const useDir = process.argv.includes("--dir") || process.argv.includes("--directory");

  if (useDir) {
    console.log(`从目录「${DEFAULT_COMPONENT_SOURCES_DIR}」加载组件代码...`);
    const { fileCount, chunkCount } = await ingestFromComponentDir(
      DEFAULT_COMPONENT_SOURCES_DIR
    );
    console.log(`已加载 ${fileCount} 个文件，向量化 ${chunkCount} 个片段。`);
  } else {
    console.log("开始向量化组件文档（示例数据）...");
    await ingestComponentDocs(sampleComponents);
    console.log("向量化完成。");
  }

  console.log("请启动 Next.js 服务后使用 POST /api/ingest 建索引，再用 POST /api/chat 问答。");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
