import { ActiveView, DailyInfoSubView } from "@/types/flow";

export interface WebMcpToolDeclaration {
  name: string;
  description: string;
  parameters: {
    type: "OBJECT";
    properties: Record<
      string,
      {
        type: "STRING" | "NUMBER" | "BOOLEAN";
        description: string;
        enum?: string[];
      }
    >;
    required?: string[];
  };
}

export const WEBMCP_TOOLS: WebMcpToolDeclaration[] = [
  {
    name: "get_workspace_summary",
    description:
      "Lấy tóm tắt tổng quan hiện tại của người dùng: số dự án, task chưa xong, báo giá, lịch họp, email chưa đọc, lịch gửi mail.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "list_projects",
    description: "Liệt kê danh sách các dự án hiện có cùng khách hàng, giai đoạn và deadline.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "crawl_and_create_project",
    description:
      "Crawl một đường dẫn website (URL) để tự động lấy đầy đủ thông tin (tên dự án, khách hàng, liên hệ, domain, techStack, ngân sách dự kiến, các hạng mục) và tạo dự án mới.",
    parameters: {
      type: "OBJECT",
      properties: {
        url: { type: "STRING", description: "Đường dẫn website (VD: https://tmbpo.com.vn/)" },
        extraNotes: {
          type: "STRING",
          description: "Ghi chú yêu cầu thêm của khách hàng (VD: build themes, SEO từ đầu)",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "create_project",
    description: "Tạo một dự án mới trong Sergio Flow.",
    parameters: {
      type: "OBJECT",
      properties: {
        name: { type: "STRING", description: "Tên dự án" },
        client: { type: "STRING", description: "Tên khách hàng hoặc Cá nhân" },
        projectType: {
          type: "STRING",
          description: "Loại dự án",
          enum: ["website", "landing-page", "ecommerce", "webapp"],
        },
        deadline: { type: "STRING", description: "Hạn chót (VD: 2026-12-15)" },
        budgetVnd: { type: "NUMBER", description: "Ngân sách dự kiến (VND)" },
      },
      required: ["name"],
    },
  },
  {
    name: "add_task",
    description: "Thêm một task Kanban mới vào một dự án.",
    parameters: {
      type: "OBJECT",
      properties: {
        projectId: {
          type: "STRING",
          description: "ID dự án (nếu không rõ có thể bỏ trống để gắn vào dự án đầu tiên)",
        },
        title: { type: "STRING", description: "Tên công việc cần làm" },
        estimateHours: { type: "NUMBER", description: "Số giờ ước tính" },
      },
      required: ["title"],
    },
  },
  {
    name: "create_calendar_event",
    description:
      "Tạo lịch làm việc, focus time hoặc cuộc họp Google Meet mới trên Google Calendar.",
    parameters: {
      type: "OBJECT",
      properties: {
        title: { type: "STRING", description: "Tiêu đề cuộc họp hoặc lịch" },
        date: { type: "STRING", description: "Ngày dạng YYYY-MM-DD (mặc định hôm nay)" },
        startTime: { type: "STRING", description: "Giờ bắt đầu HH:MM (VD: 15:00)" },
        endTime: { type: "STRING", description: "Giờ kết thúc HH:MM (VD: 15:30)" },
        type: {
          type: "STRING",
          description: "Loại sự kiện",
          enum: ["meet", "focus", "deadline"],
        },
      },
      required: ["title", "startTime", "endTime"],
    },
  },
  {
    name: "schedule_email",
    description: "Lên lịch gửi email tự động qua Gmail vào một thời điểm cụ thể.",
    parameters: {
      type: "OBJECT",
      properties: {
        to: { type: "STRING", description: "Địa chỉ email người nhận" },
        subject: { type: "STRING", description: "Tiêu đề email" },
        text: { type: "STRING", description: "Nội dung email" },
        scheduledAt: {
          type: "STRING",
          description: "Thời gian gửi dạng ISO 8601 (VD: 2026-12-01T09:00:00+07:00)",
        },
      },
      required: ["to", "subject", "text", "scheduledAt"],
    },
  },
  {
    name: "send_email_now",
    description: "Gửi email ngay lập tức qua Gmail.",
    parameters: {
      type: "OBJECT",
      properties: {
        to: { type: "STRING", description: "Địa chỉ email người nhận" },
        subject: { type: "STRING", description: "Tiêu đề email" },
        text: { type: "STRING", description: "Nội dung email" },
      },
      required: ["to", "subject", "text"],
    },
  },
  {
    name: "navigate_to",
    description: "Chuyển màn hình sang một phân hệ trong Sergio Flow.",
    parameters: {
      type: "OBJECT",
      properties: {
        view: {
          type: "STRING",
          description: "Tên phân hệ",
          enum: ["home", "projects", "quotes", "calendar", "mail", "repos", "mcp", "settings"],
        },
        subView: {
          type: "STRING",
          description: "Menu con nếu view là repos (Thông tin hằng ngày)",
          enum: ["trending", "favorites", "radar", "news"],
        },
      },
      required: ["view"],
    },
  },
];

export interface WebMcpAction {
  tool: string;
  args: Record<string, unknown>;
}

/**
 * Registers WebMCP tools with the browser's `navigator.modelContext` API when available.
 */
export function registerBrowserWebMcp(
  executeAction: (action: WebMcpAction) => Promise<unknown>
) {
  if (typeof navigator === "undefined") return;
  const nav = navigator as Navigator & {
    modelContext?: {
      provideContext?: (ctx: {
        tools: Array<{
          name: string;
          description: string;
          inputSchema: Record<string, unknown>;
          execute: (args: Record<string, unknown>) => Promise<unknown>;
        }>;
      }) => void;
    };
  };

  if (!nav.modelContext?.provideContext) return;
  try {
    nav.modelContext.provideContext({
      tools: WEBMCP_TOOLS.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.parameters as unknown as Record<string, unknown>,
        execute: (args) => executeAction({ tool: t.name, args }),
      })),
    });
  } catch {
    // Browser WebMCP experimental API not active
  }
}

export type { ActiveView, DailyInfoSubView };
