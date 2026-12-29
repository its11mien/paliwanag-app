export interface SecretRedactionResult {
  readonly text: string;
  readonly redactedCount: number;
}

const SECRET_PATTERNS: readonly RegExp[] = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
  /\bsk-(?:ant-|proj-|svcacct-)?[A-Za-z0-9_-]{20,}\b/g,
  /\bAIza[0-9A-Za-z_-]{20,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
];

const REDACTION_PLACEHOLDER = "[REDACTED_SECRET]";

export const redactSecretsInText = (content: string): SecretRedactionResult => {
  let redactedCount = 0;
  let result = content;

  for (const pattern of SECRET_PATTERNS) {
    result = result.replace(pattern, () => {
      redactedCount += 1;
      return REDACTION_PLACEHOLDER;
    });
  }

  return {
    text: result,
    redactedCount,
  };
};
