"use client";

import { useEffect, useMemo, useState } from "react";

export default function Home() {
  const PAYMENT_LINK = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK || "";
  const FREE_LIMIT = 3;
  const STORAGE_KEY = "ai_resume_used_count_v1";

  const [usedCount, setUsedCount] = useState<number>(0);
  const [name, setName] = useState("");
  const [position, setPosition] = useState("");
  const [skills, setSkills] = useState("");
  const [experience, setExperience] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resume, setResume] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const remaining = useMemo(
    () => Math.max(0, FREE_LIMIT - usedCount),
    [usedCount],
  );
  const canGenerate = remaining > 0;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const n = raw ? Number(raw) : 0;
      setUsedCount(Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
    } catch {
      setUsedCount(0);
    }
  }, []);

  function bumpUsage() {
    setUsedCount((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  async function generate() {
    if (!canGenerate || loading) return;

    const n = name.trim();
    const p = position.trim();
    const s = skills.trim();
    const e = experience.trim();

    if (!n || !p || !s || !e) {
      setError("请完整填写：姓名、应聘职位、技能、工作经历描述");
      return;
    }

    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const res = await fetch("/api/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: n,
          position: p,
          skills: s,
          experience: e,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | { resume?: string; error?: string }
        | null;

      if (!res.ok) {
        throw new Error(data?.error || "生成失败，请稍后再试");
      }

      const out = data?.resume?.trim();
      if (!out) throw new Error("生成结果为空");

      setResume(out);
      bumpUsage();
    } catch (err) {
      setError(err instanceof Error ? err.message : "发生未知错误");
    } finally {
      setLoading(false);
    }
  }

  async function copyResult() {
    if (!resume) return;
    try {
      await navigator.clipboard.writeText(resume);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
      setError("复制失败：请手动选择文本复制");
    }
  }

  function goPro() {
    if (!PAYMENT_LINK) {
      setError("未配置支付链接：请设置 NEXT_PUBLIC_STRIPE_PAYMENT_LINK");
      return;
    }
    window.location.href = PAYMENT_LINK;
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[420px] bg-gradient-to-b from-indigo-50 via-white to-zinc-50" />

      <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
        <header className="mb-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/70 px-3 py-1 text-sm font-medium text-indigo-700 shadow-sm backdrop-blur">
            简洁专业 · 免费 3 次
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
            AI 简历生成器
          </h1>
          <p className="mt-2 text-sm text-zinc-600">30秒生成专业简历</p>
        </header>

        <section className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-zinc-950">填写信息</p>
              <p className="text-xs text-zinc-600">
                免费版：还剩{" "}
                <span className="font-semibold text-zinc-950">{remaining}</span>{" "}
                次免费机会
              </p>
            </div>

            <div className="mt-4 grid gap-3">
              <div>
                <label className="mb-2 block text-xs font-medium text-zinc-600">
                  姓名
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：张三"
                  className="h-11 w-full rounded-2xl border border-zinc-200 bg-white px-4 text-sm outline-none ring-indigo-500 placeholder:text-zinc-400 focus:ring-2"
                  disabled={loading}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-zinc-600">
                  应聘职位
                </label>
                <input
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="例如：前端工程师 / 产品经理"
                  className="h-11 w-full rounded-2xl border border-zinc-200 bg-white px-4 text-sm outline-none ring-indigo-500 placeholder:text-zinc-400 focus:ring-2"
                  disabled={loading}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-zinc-600">
                  技能（逗号分隔）
                </label>
                <input
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="例如：React, TypeScript, Next.js, Node.js"
                  className="h-11 w-full rounded-2xl border border-zinc-200 bg-white px-4 text-sm outline-none ring-indigo-500 placeholder:text-zinc-400 focus:ring-2"
                  disabled={loading}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-zinc-600">
                  工作经历描述
                </label>
                <textarea
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="例如：在 XX 公司负责…，使用…实现…，结果…（可写 3-8 句）"
                  className="min-h-[140px] w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm leading-6 outline-none ring-indigo-500 placeholder:text-zinc-400 focus:ring-2"
                  disabled={loading}
                />
              </div>
            </div>

            {error ? (
              <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              {canGenerate ? (
                <button
                  type="button"
                  onClick={() => void generate()}
                  disabled={loading}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      正在生成…
                    </span>
                  ) : (
                    "生成简历"
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goPro}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-zinc-900 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800"
                >
                  升级 Pro - ¥29 解锁无限次
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem(STORAGE_KEY);
                  } catch {
                    // ignore
                  }
                  setUsedCount(0);
                }}
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-zinc-200 bg-white px-5 text-sm font-semibold text-zinc-900 shadow-sm transition hover:bg-zinc-50"
              >
                重置次数（测试）
              </button>
            </div>

            <p className="mt-3 text-xs text-zinc-500">
              说明：免费次数记录在本机浏览器 localStorage 中（最多 3 次）。
            </p>
          </div>

          <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-zinc-950">生成结果</p>
              <button
                type="button"
                onClick={() => void copyResult()}
                disabled={!resume}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-900 shadow-sm transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {copied ? "已复制" : "复制"}
              </button>
            </div>

            {loading && !resume ? (
              <div className="mt-4 space-y-3">
                <div className="h-4 w-5/6 animate-pulse rounded-xl bg-zinc-100" />
                <div className="h-4 w-4/6 animate-pulse rounded-xl bg-zinc-100" />
                <div className="h-4 w-3/6 animate-pulse rounded-xl bg-zinc-100" />
                <div className="h-4 w-5/6 animate-pulse rounded-xl bg-zinc-100" />
                <div className="h-4 w-4/6 animate-pulse rounded-xl bg-zinc-100" />
              </div>
            ) : resume ? (
              <div className="mt-4 whitespace-pre-wrap rounded-2xl bg-zinc-50 p-4 text-sm leading-7 text-zinc-800">
                {resume}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-zinc-50 px-4 py-16 text-center text-sm text-zinc-600">
                填写左侧信息后点击“生成简历”。
              </div>
            )}
          </div>
        </section>

        <footer className="mt-8 text-center text-xs text-zinc-500">
          免费 3 次 · Pro 无限次使用
        </footer>
      </main>
    </div>
  );
}
