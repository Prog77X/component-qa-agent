export default function Home() {
  return (
    <main style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h1>组件库智能问答 Agent</h1>
      <p>纯后端 API 服务，基于 Next.js + LangChain RAG。</p>
      <h2>接口说明</h2>
      <ul>
        <li>
          <strong>POST /api/ingest</strong>：向量化。body <code>{"{ \"source\": \"directory\", \"path\": \"component-sources\" }"}</code> 表示从固定目录加载组件代码；不传或传 <code>components</code> 表示使用文档数据。
        </li>
        <li>
          <strong>POST /api/chat</strong>：问答。请求体 <code>{"{ \"question\": \"你的问题\" }"}</code>
        </li>
      </ul>
      <p>首次使用请先调用 <code>POST /api/ingest</code>（推荐 <code>source: &quot;directory&quot;</code> 使用 <code>component-sources/</code> 下代码）建立索引，再调用 <code>POST /api/chat</code> 提问。</p>
    </main>
  );
}
