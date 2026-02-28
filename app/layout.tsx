export const metadata = {
  title: "Component QA Agent",
  description: "组件库智能问答 Agent API",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
