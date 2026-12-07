// Switch for outbound side effects (Telegram messages, emails). The seed runner turns it off so
// seeding never sends anything; lib/telegram.ts and lib/mailer.ts (task 01) must check it.
let suppressed = false;

export function suppressOutbound(): void {
  suppressed = true;
}

export function isOutboundSuppressed(): boolean {
  return suppressed;
}
