export type Mood = "calm" | "focused" | "excited" | "anxious" | "fomo" | "tired";

export const MOODS: { value: Mood; label: string; emoji: string }[] = [
  { value: "calm", label: "平静", emoji: "😌" },
  { value: "focused", label: "专注", emoji: "🎯" },
  { value: "excited", label: "亢奋", emoji: "🔥" },
  { value: "anxious", label: "焦虑", emoji: "😰" },
  { value: "fomo", label: "FOMO", emoji: "🤯" },
  { value: "tired", label: "疲惫", emoji: "😴" },
];

export function moodSuggestion(mood: Mood, suitable: boolean): string {
  if (!suitable) return "今日不适合交易，建议空仓观察。";
  switch (mood) {
    case "calm":
      return "情绪平稳，按计划正常执行即可。";
    case "focused":
      return "状态专注，可严格执行交易计划。";
    case "excited":
      return "情绪偏亢奋，建议降低仓位 50%，避免过度交易。";
    case "anxious":
      return "情绪焦虑，建议仅观察、不开新仓。";
    case "fomo":
      return "高 FOMO 风险，今日禁止追涨，已有持仓也勿加码。";
    case "tired":
      return "状态疲惫，注意力下降，建议减少操作。";
  }
}

export function moodLabel(mood: Mood): string {
  return MOODS.find((m) => m.value === mood)?.label ?? mood;
}
