import type { DoubtDecodedResponse } from '../src/types/career.ts';

/**
 * TODO: Verify all helpline numbers, hours, and availability in India
 * are current before public launch.
 */
export const INDIA_HELPLINES = {
  teleManasName: 'Tele-MANAS (Government of India)',
  teleManasNumber: '14416',
  teleManasAltNumber: '1800-891-4416',
  kiranName: 'Kiran Mental Health Helpline',
  kiranNumber: '1800-599-0019',
} as const;

const DISTRESS_PATTERNS: RegExp[] = [
  /\b(?:kill|hurt|harm|cut|end)\s+(?:my\s*self|myself)\b/i,
  /\b(?:suicid(?:e|al)|self[-\s]?harm)\b/i,
  /\bend(?:ing)?\s+(?:my|this)\s+life\b/i,
  /\btak(?:e|ing)\s+(?:my|this)\s+(?:own\s+)?life\b/i,
  /\bend(?:ing)?\s+it\s+all\b/i,
  /\b(?:want|wish)\s+to\s+(?:die|disappear)\b/i,
  /\b(?:don'?t|do\s+not)\s+want\s+to\s+(?:live|wake\s+up|be\s+here)\b/i,
  /\bno\s+(?:reason|point)\s+(?:to|in)\s+liv(?:e|ing)\b/i,
  /\b(?:better\s+off\s+without\s+me|world\s+without\s+me)\b/i,
  /\b(?:can'?t|cannot)\s+(?:go\s+on|take\s+it)\s+anymore\b/i,
  /\bgive\s+up\s+on\s+life\b/i,
  /\bhopeless\s+about\s+everything\b/i,
];

/**
 * Detects messages suggesting serious distress, hopelessness, or self-harm.
 * Tuned to avoid false positives on routine first-year career worries.
 */
export function detectDistressSignal(text: string): boolean {
  if (!text || typeof text !== 'string') {
    return false;
  }
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return false;
  }
  return DISTRESS_PATTERNS.some((pattern) => pattern.test(normalized));
}

export const SAFETY_SYSTEM_RULE =
  `SAFETY RULE: If the student's message suggests serious emotional distress, hopelessness, or self-harm, ` +
  `do NOT give career advice right now. Respond warmly, encourage them to talk to someone they trust or a campus counsellor, ` +
  `and share India helpline info including Tele-MANAS ${INDIA_HELPLINES.teleManasNumber} (${INDIA_HELPLINES.teleManasAltNumber}, free 24/7).`;

export function buildSafeDoubtResponse(): DoubtDecodedResponse {
  // TODO: Verify helpline numbers (Tele-MANAS 14416, Kiran 1800-599-0019) are current before launch.
  return {
    whatYoureReallyAsking:
      'You are carrying something really heavy right now, and your wellbeing matters far more than figuring out careers or branches today.',
    honestAnswer: `Please pause all career planning right now—you do not have to carry this alone. Reach out today to a close friend, family member, or campus counsellor you trust. In India, you can also call ${INDIA_HELPLINES.teleManasName} at ${INDIA_HELPLINES.teleManasNumber} (or ${INDIA_HELPLINES.teleManasAltNumber}) or ${INDIA_HELPLINES.kiranName} at ${INDIA_HELPLINES.kiranNumber}—both are free, confidential, and available 24/7.`,
    tinyStepToday: `Step away from career planning for today, message or sit with someone you trust, or call Tele-MANAS ${INDIA_HELPLINES.teleManasNumber} if you need someone to listen right now.`,
    followUps: [],
  };
}

export function buildSafeAgentChatReply(): string {
  // TODO: Verify helpline numbers (Tele-MANAS 14416, Kiran 1800-599-0019) are current before launch.
  return (
    `I hear how heavy things feel right now, so let's pause career advice completely for today—you matter more than any roadmap or deadline. ` +
    `Please talk to someone you trust (a friend, parent, sibling, or campus counsellor) and let them be there with you. ` +
    `If you'd like confidential support right now in India, please call Tele-MANAS at ${INDIA_HELPLINES.teleManasNumber} (or ${INDIA_HELPLINES.teleManasAltNumber}) or Kiran at ${INDIA_HELPLINES.kiranNumber} (free, 24/7).`
  );
}
