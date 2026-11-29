import { ProjectStage, ProjectType, SOPItem } from "@/types/flow";

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  website: "Website doanh nghiệp",
  "landing-page": "Landing Page",
  ecommerce: "Web bán hàng",
  webapp: "Web App / Dashboard",
};

export const STAGE_LABELS: Record<ProjectStage, string> = {
  survey: "Khảo sát",
  quote: "Báo giá",
  design: "Thiết kế",
  dev: "Phát triển",
  test: "Kiểm thử",
  handover: "Bàn giao",
};

export const STAGE_ORDER: ProjectStage[] = [
  "survey",
  "quote",
  "design",
  "dev",
  "test",
  "handover",
];

export function createDefaultSopTemplate(prefix: string): SOPItem[] {
  return [
    { id: `${prefix}-s1`, label: "Tiếp nhận & chốt yêu cầu đầu bài", done: false, stage: "survey" },
    { id: `${prefix}-s2`, label: "Lập báo giá & xác nhận phạm vi", done: false, stage: "quote" },
    { id: `${prefix}-s3`, label: "Thiết kế giao diện & luồng người dùng", done: false, stage: "design" },
    { id: `${prefix}-s4`, label: "Phát triển tính năng cốt lõi", done: false, stage: "dev" },
    { id: `${prefix}-s5`, label: "Kiểm thử & tối ưu hiệu năng", done: false, stage: "test" },
    { id: `${prefix}-s6`, label: "Bàn giao, hướng dẫn & nghiệm thu", done: false, stage: "handover" },
  ];
}
