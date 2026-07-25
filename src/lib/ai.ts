import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, Output, stepCountIs, streamText, tool } from "ai";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { assignTaskIds } from "@/lib/ids";
import { extractJson, isCapabilityError } from "@/lib/json";
import { buildPlanPrompt, buildRefinePrompt, SYSTEM_PROMPT } from "@/lib/prompts";
import { calculateStudySchedule } from "@/lib/schedule";
import { studyPlanSchema, type PlanInput, type StudyPlan } from "@/lib/schemas";

export type PlanStreamEvent =
  | { type: "status"; message: string }
  | { type: "partial"; plan: unknown }
  | { type: "complete"; plan: StudyPlan; planId: string; revision?: number; draftId?: string; changeSummary?: unknown }
  | { type: "error"; message: string };

interface StreamPlanOptions {
  input: PlanInput;
  current?: StudyPlan;
  instruction?: string;
  onComplete: (plan: StudyPlan) => Promise<{ planId: string; revision?: number; draftId?: string; changeSummary?: unknown }>;
}

const encoder = new TextEncoder();
const encode = (event: PlanStreamEvent) => encoder.encode(`${JSON.stringify(event)}\n`);

function createModel(supportsStructuredOutputs: boolean) {
  const env = getServerEnv();
  const provider = createOpenAICompatible({
    name: "learnpilot-provider",
    apiKey: env.AI_API_KEY,
    baseURL: env.AI_BASE_URL,
    supportsStructuredOutputs,
  });
  return provider(env.AI_MODEL);
}

function promptFor(options: StreamPlanOptions, withSchedule: boolean) {
  const schedule = withSchedule ? calculateStudySchedule(options.input) : undefined;
  return options.current && options.instruction
    ? buildRefinePrompt(options.input, options.current, options.instruction, schedule)
    : buildPlanPrompt(options.input, schedule);
}

async function fullGeneration(
  options: StreamPlanOptions,
  emit: (event: PlanStreamEvent) => void,
) {
  const schedule = calculateStudySchedule(options.input);
  const result = streamText({
    model: createModel(true),
    system: SYSTEM_PROMPT,
    prompt: promptFor(options, false),
    output: Output.object({
      schema: studyPlanSchema,
      name: "study_plan",
      description: "一份完整、可执行、时间约束明确的学习计划",
    }),
    tools: {
      calculateStudySchedule: tool({
        description: "获取服务端计算的周计划日期、可用星期、专注时间与复习时间。生成计划前必须调用一次。",
        inputSchema: z.object({ reason: z.string().optional() }),
        execute: async () => schedule,
      }),
    },
    stopWhen: stepCountIs(4),
    timeout: { totalMs: 90_000, stepMs: 45_000 },
  });

  for await (const partial of result.partialOutputStream) {
    emit({ type: "partial", plan: partial });
  }
  return studyPlanSchema.parse(await result.output);
}

async function textGeneration(
  options: StreamPlanOptions,
  emit: (event: PlanStreamEvent) => void,
) {
  emit({ type: "status", message: "正在使用兼容模式生成计划…" });
  const result = streamText({
    model: createModel(false),
    system: `${SYSTEM_PROMPT}\n只输出符合要求的 JSON 对象，不要使用 Markdown 代码围栏。`,
    prompt: `${promptFor(options, true)}\n\nJSON Schema：${JSON.stringify(z.toJSONSchema(studyPlanSchema))}`,
    timeout: { totalMs: 90_000, chunkMs: 30_000 },
  });

  let text = "";
  for await (const chunk of result.textStream) text += chunk;

  try {
    return studyPlanSchema.parse(extractJson(text));
  } catch {
    emit({ type: "status", message: "正在校正模型输出格式…" });
    const repaired = await generateText({
      model: createModel(false),
      system: "你是 JSON 修复器。只输出修复后的 JSON，不增删语义内容。",
      prompt: `请依据此 Schema 修复内容：\n${JSON.stringify(z.toJSONSchema(studyPlanSchema))}\n\n待修复内容：\n${text}`,
      timeout: 45_000,
    });
    return studyPlanSchema.parse(extractJson(repaired.text));
  }
}

export function streamPlan(options: StreamPlanOptions) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      const emit = (event: PlanStreamEvent) => controller.enqueue(encode(event));

      void (async () => {
        try {
          const mode = getServerEnv().AI_MODE;
          emit({ type: "status", message: "正在分析目标与时间约束…" });
          let generated: StudyPlan;

          if (mode === "text") {
            generated = await textGeneration(options, emit);
          } else {
            try {
              generated = await fullGeneration(options, emit);
            } catch (error) {
              if (mode !== "auto" || !isCapabilityError(error)) throw error;
              emit({ type: "status", message: "当前模型不支持完整工具链，正在自动降级…" });
              generated = await textGeneration(options, emit);
            }
          }

          const plan = assignTaskIds(generated, options.current);
          const saved = await options.onComplete(plan);
          emit({ type: "complete", plan, ...saved });
        } catch (error) {
          emit({
            type: "error",
            message: error instanceof Error ? error.message : "生成失败，请稍后重试",
          });
        } finally {
          controller.close();
        }
      })();
    },
  });
}

export function demoPlanStream(
  plan: StudyPlan,
  planId: string,
  completion: { revision?: number; draftId?: string; changeSummary?: unknown } = {},
) {
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encode({ type: "status", message: "正在分析目标与时间约束…" }));
      await new Promise((resolve) => setTimeout(resolve, 180));
      controller.enqueue(encode({ type: "partial", plan: { title: plan.title, summary: plan.summary } }));
      await new Promise((resolve) => setTimeout(resolve, 180));
      controller.enqueue(encode({ type: "partial", plan: { ...plan, weeks: plan.weeks.slice(0, 3) } }));
      await new Promise((resolve) => setTimeout(resolve, 180));
      controller.enqueue(encode({ type: "complete", plan, planId, ...completion }));
      controller.close();
    },
  });
}

export const planStreamHeaders = {
  "Content-Type": "application/x-ndjson; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  "X-Content-Type-Options": "nosniff",
};
