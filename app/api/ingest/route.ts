import { NextResponse } from "next/server";
import {
  ingestComponentDocs,
  ingestFromComponentDir,
  type ComponentDoc,
} from "@/lib/ingest";
import { sampleComponents } from "@/content/sample-components";
import { DEFAULT_COMPONENT_SOURCES_DIR } from "@/lib/load-component-code";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST：两种输入方式二选一
 * 1) 从固定目录加载组件代码：body { "source": "directory", "path?": "component-sources" }
 * 2) 使用组件文档：body { "components": [...] } 或不传则用 sampleComponents
 */
export async function POST(request: Request) {
  try {
    let body: { source?: string; path?: string; components?: unknown[] } = {};
    try {
      body = await request.json();
    } catch {
      // 无 body
    }

    if (body.source === "directory") {
      const dirPath =
        typeof body.path === "string" && body.path.trim()
          ? body.path.trim()
          : DEFAULT_COMPONENT_SOURCES_DIR;
      const { fileCount, chunkCount } = await ingestFromComponentDir(dirPath);
      return NextResponse.json({
        ok: true,
        message: `已从目录「${dirPath}」加载 ${fileCount} 个组件文件，向量化 ${chunkCount} 个片段`,
        fileCount,
        chunkCount,
      });
    }

    let components: ComponentDoc[] = sampleComponents;
    if (Array.isArray(body?.components) && body.components.length > 0) {
      components = body.components.map((c: unknown) => {
        const r = c as Record<string, unknown>;
        return {
          name: String(r.name ?? ""),
          description: String(r.description ?? ""),
          props: r.props != null ? String(r.props) : undefined,
          usage: r.usage != null ? String(r.usage) : undefined,
          examples: r.examples != null ? String(r.examples) : undefined,
        };
      });
    }

    await ingestComponentDocs(components);

    return NextResponse.json({
      ok: true,
      message: `已向量化并存储 ${components.length} 个组件的文档`,
      count: components.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "向量化失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
