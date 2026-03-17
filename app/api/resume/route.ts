import { NextResponse } from "next/server";

type ResumeRequest = {
  name: string;
  position: string;
  skills: string;
  experience: string;
};

type GroqResponse = {
  choices?: Array<{
    message?: { content?: string };
  }>;
  error?: { message?: string };
};

const SYSTEM_PROMPT =
  "你是专业的中文简历写作助手。请根据用户提供的信息生成一份结构清晰、措辞专业、真实可信的中文简历。必须包含：个人简介、技能、工作经历、自我评价。输出使用 Markdown，小标题清晰，内容不要夸大，不要编造与输入无关的经历。";

export async function POST(req: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing GROQ_API_KEY" },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const input = body as Partial<ResumeRequest> | null;
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const position =
    typeof input?.position === "string" ? input.position.trim() : "";
  const skills = typeof input?.skills === "string" ? input.skills.trim() : "";
  const experience =
    typeof input?.experience === "string" ? input.experience.trim() : "";

  if (!name || !position || !skills || !experience) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 },
    );
  }

  const userPrompt = [
    `姓名：${name}`,
    `应聘职位：${position}`,
    `技能（逗号分隔）：${skills}`,
    `工作经历描述：${experience}`,
    "",
    "请输出一份中文简历，包含以下模块：",
    "## 个人简介",
    "## 技能",
    "## 工作经历",
    "## 自我评价",
  ].join("\n");

  const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.5,
    }),
  });

  const data = (await upstream.json().catch(() => null)) as GroqResponse | null;

  if (!upstream.ok) {
    const msg =
      data?.error?.message ||
      `Upstream error (${upstream.status} ${upstream.statusText})`;
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    return NextResponse.json(
      { error: "Invalid response from upstream" },
      { status: 502 },
    );
  }

  return NextResponse.json({ resume: content.trim() });
}

