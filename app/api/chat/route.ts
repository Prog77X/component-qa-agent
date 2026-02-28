import { NextResponse } from "next/server";
import { answerWithRAG } from "@/lib/rag";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const question =
      typeof body?.question === "string" ? body.question.trim() : "";

    if (!question) {
      return NextResponse.json(
        { error: "请提供 question 字段" },
        { status: 400 }
      );
    }

    const topK = typeof body.topK === "number" ? body.topK : 5;
    const model = typeof body.model === "string" ? body.model : undefined;

    const { answer, sources } = await answerWithRAG(question, {
      topK,
      model,
    });

    return NextResponse.json({
      answer,
      sources: sources.map((s) => ({
        content: s.content,
        metadata: s.metadata,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "RAG 问答失败";
    const status =
      message.includes("OPENAI_API_KEY") ||
      message.includes("OPENAI_BASE_URL") ||
      message.includes("未找到") ||
      message.includes("请先调用") ||
      message.includes("检索不到")
        ? 503
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
