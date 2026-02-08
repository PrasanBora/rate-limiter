export interface MatchedRuleInfo {
  rule_id: string;
  rule_name: string;
  max_tokens: number;
  remaining: number;
  retry_after_ms: number | null;
}

export interface CheckResponseDto {
  decision: 'allow' | 'deny';
  remaining: number;
  retry_after_ms: number;
  matched_rule: MatchedRuleInfo | null;
  rules_evaluated: number;
  rate_limit_headers: {
    'X-RateLimit-Limit': number;
    'X-RateLimit-Remaining': number;
    'X-RateLimit-Reset': number;
    'Retry-After'?: number;
  };
}
