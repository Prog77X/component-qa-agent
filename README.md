# 组件库智能问答 Agent

基于 **Next.js**（纯后端） + **LangChain** 的组件库 RAG 智能问答项目。支持将**组件源代码文件**或组件文档向量化存储，通过检索增强生成（RAG）对组件代码进行智能问答。

## 技术栈

- **运行时**: Next.js 14（App Router）
- **框架**: LangChain（JS）
- **RAG**: 检索增强生成
  - 文档分块：`RecursiveCharacterTextSplitter`
  - 向量化：OpenAI Embeddings（`text-embedding-3-small`）
  - 向量存储：默认内存 `MemoryVectorStore`；配置 `CHROMA_URL` 后使用 **Chroma** 持久化
  - 生成：OpenAI Chat

## 环境要求

- Node.js >= 18.17.0（推荐 20+）
- 环境变量（必填）：
  - `OPENAI_BASE_URL`：OpenAI 兼容 API 网关地址
  - `OPENAI_API_KEY`：API Key
- 可选：`OPENAI_MODEL_MAIN` 指定默认对话模型，不设则用 `gpt-4o-mini`
- 可选：`CHROMA_URL`、`CHROMA_COLLECTION` 使用 Chroma 向量库（持久化，重启无需重新 ingest）

## 快速开始

```bash
# 安装依赖
npm install

# 复制环境变量
cp .env.example .env
# 编辑 .env 填入 OPENAI_BASE_URL 与 OPENAI_API_KEY

# 启动开发服务
npm run dev
```

服务默认运行在 `http://localhost:3000`。

### 1. 建立向量索引（二选一）

首次使用需将内容向量化并写入向量库：

- **从固定目录加载组件代码（推荐）**  
  项目内已提供目录 `component-sources/`，内含示例组件 `Button.tsx`、`Input.tsx`。服务启动后执行：
  ```bash
  curl -X POST http://localhost:3000/api/ingest \
    -H "Content-Type: application/json" \
    -d '{"source": "directory", "path": "component-sources"}'
  ```
  不传 `path` 时默认使用 `component-sources`。支持两种形式：**扁平文件**（如 `Button.tsx`）和**目录形式**（如 `drawer/index.tsx`），目录内 `index.tsx`/`index.ts` 会以目录名（如 `drawer`）作为组件名参与检索；子目录会递归扫描。

- **使用组件文档（示例数据或自定义 JSON）**
  ```bash
  curl -X POST http://localhost:3000/api/ingest
  ```
  不传 body 时使用内置示例组件文档；也可传入 `components` 数组（见下方「扩展」）。

  ![建立向量索引](https://prog77x.github.io/component-qa-agent/docs/images/建立向量索引.png)

### 2. 智能问答

**务必先完成上一步「建立向量索引」**，再调用问答接口。若返回“尚未建立向量索引”或“检索不到相关文档”，请先执行一次 `POST /api/ingest` 再试。

开发模式下，Next.js 重编译可能导致内存中的索引被清空，若突然检索不到文档，重新调用一次 `POST /api/ingest` 即可。

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "Button 组件有哪些 type？"}'
```

返回示例：

```json
{
  "answer": "Button 支持的 type 有：primary、default、dashed、link、text...",
  "sources": [{ "content": "...", "metadata": { "componentName": "Button" } }]
}
```

可选参数：`topK`（检索条数，默认 5）、`model`（OpenAI 模型名）。

![智能问答](https://prog77x.github.io/component-qa-agent/docs/images/智能问答.png)

## 项目结构

```
├── app/
│   ├── api/
│   │   ├── chat/route.ts    # RAG 问答 API
│   │   └── ingest/route.ts  # 向量化存储 API
│   ├── layout.tsx
│   └── page.tsx
├── component-sources/       # 固定目录：组件代码文件（.tsx/.ts/.jsx/.js）
│   ├── Button.tsx           # 示例组件
│   └── Input.tsx            # 示例组件
├── content/
│   └── sample-components.ts # 示例组件文档（文档模式用）
├── lib/
│   ├── embedding.ts           # 嵌入模型封装
│   ├── ingest.ts              # 文档/代码分块与向量化
│   ├── load-component-code.ts # 从固定目录加载组件代码
│   ├── rag.ts                 # RAG 检索与生成
│   └── vector-store.ts        # 向量存储单例
├── scripts/
│   └── ingest.ts            # 命令行 ingest（npm run ingest / npm run ingest -- --dir）
├── .env.example
├── package.json
└── README.md
```

## 扩展：自定义组件数据与目录

- **组件代码**：在 `component-sources/` 下放入更多 `.tsx/.ts/.jsx/.js` 文件，或新建目录并在 ingest 时传 `{"source": "directory", "path": "你的目录"}`。
- **组件文档**：在 `content/sample-components.ts` 中按 `ComponentDoc` 类型增加或修改；或请求 `POST /api/ingest` 时在 body 中传入 `components` 数组，格式：

```json
{
  "components": [
    {
      "name": "组件名",
      "description": "描述",
      "props": "属性说明（可选）",
      "usage": "用法示例（可选）",
      "examples": "示例说明（可选）"
    }
  ]
}
```

## 扩展：Chroma 持久化向量库

未配置 `CHROMA_URL` 时使用内存存储，服务重启后需重新调用 `POST /api/ingest`。

**使用 Chroma 后索引持久化，重启无需重新 ingest：**

1. 启动 Chroma 服务（Docker，数据持久化到 `./chroma_data`）：
   ```bash
   docker run -v ./chroma_data:/data -p 8000:8000 chromadb/chroma
   ```
   或已装 Python 时：pip install chromadb，然后 chroma run --path ./chroma_data，默认也是 8000 端口，保证服务监听 `http://localhost:8000`。

   ![Chroma 服务启动](https://prog77x.github.io/component-qa-agent/docs/images/Chroma服务启动.png)

2. 在 `.env` 中配置：
   ```
   CHROMA_URL=http://localhost:8000
   CHROMA_COLLECTION=component-qa
   ```

3. 启动本项目后调用一次 `POST /api/ingest`，之后数据保存在 Chroma，重启 Next 服务也可直接 `POST /api/chat` 问答。

   ![持久化直接问答](https://prog77x.github.io/component-qa-agent/docs/images/持久化直接问答.png)

## License

MIT
