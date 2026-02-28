import type { ComponentDoc } from "@/lib/ingest";

/**
 * 示例组件文档，用于演示 RAG 向量化与问答。
 * 实际使用时可以改为从 Markdown/JSON 文件或 CMS 加载。
 */
export const sampleComponents: ComponentDoc[] = [
  {
    name: "Button",
    description:
      "按钮用于触发操作。支持主要、次要、虚线、链接等样式，以及禁用、加载状态。",
    props: `type: 'primary' | 'default' | 'dashed' | 'link' | 'text'
size: 'large' | 'middle' | 'small'
disabled: boolean
loading: boolean
danger: boolean
block: boolean
icon: ReactNode`,
    usage: `import { Button } from '@lib/Button';
<Button type="primary">主要按钮</Button>
<Button type="default">默认按钮</Button>
<Button loading>加载中</Button>`,
    examples: "主要按钮、默认按钮、虚线按钮、禁用与加载状态。",
  },
  {
    name: "Input",
    description:
      "输入框用于单行文本输入。支持前缀、后缀、带搜索、字数限制、密码框等。",
    props: `value: string
placeholder: string
disabled: boolean
size: 'large' | 'middle' | 'small'
prefix: ReactNode
suffix: ReactNode
allowClear: boolean
maxLength: number
showCount: boolean
addonBefore: ReactNode
addonAfter: ReactNode`,
    usage: `import { Input } from '@lib/Input';
<Input placeholder="请输入" />
<Input.Password placeholder="密码" />
<Input.Search placeholder="搜索" enterButton="搜索" />`,
    examples: "基础用法、带前后缀、字数限制、搜索框、密码框。",
  },
  {
    name: "Table",
    description:
      "表格展示结构化数据。支持排序、筛选、分页、选择行、树形数据、固定列等。",
    props: `columns: ColumnType[]
dataSource: any[]
pagination: PaginationConfig | false
rowSelection: RowSelection
scroll: { x?: number, y?: number }
loading: boolean
size: 'default' | 'middle' | 'small'`,
    usage: `import { Table } from '@lib/Table';
<Table columns={columns} dataSource={data} pagination={{ pageSize: 10 }} />`,
    examples: "基础表格、带分页、可排序、可筛选、行选择、固定列。",
  },
  {
    name: "Modal",
    description:
      "模态框用于重要信息确认或表单，可配置标题、底部按钮、关闭行为。",
    props: `open: boolean
title: ReactNode
footer: ReactNode
onOk: () => void
onCancel: () => void
closable: boolean
maskClosable: boolean
width: number | string
destroyOnClose: boolean`,
    usage: `import { Modal } from '@lib/Modal';
<Modal open={visible} title="标题" onOk={handleOk} onCancel={handleCancel}>
  内容
</Modal>`,
    examples: "基础弹窗、确认对话框、异步关闭、自定义 footer。",
  },
  {
    name: "Select",
    description:
      "下拉选择器，支持单选、多选、搜索、分组、远程加载选项。",
    props: `options: Option[]
value: string | string[]
mode: 'multiple' | 'tags'
placeholder: string
disabled: boolean
allowClear: boolean
showSearch: boolean
filterOption: (input, option) => boolean
onSearch: (value: string) => void
loading: boolean`,
    usage: `import { Select } from '@lib/Select';
<Select options={options} placeholder="请选择" />
<Select mode="multiple" options={options} />`,
    examples: "单选、多选、搜索、分组选项、远程搜索。",
  },
];
