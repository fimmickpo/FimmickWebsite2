declare module "@/scripts/v52/generate-kh-hans-pins.mjs" {
  export function assertKhPinPayload(options?: {
    manifestPath?: string;
    pinsPath?: string;
    payloadPath?: string;
    articleIndexPath?: string;
  }): void;
}

declare module "@/scripts/v52/kh-manifest-binding.mjs" {
  export const KH_MANIFEST_SHA256: string;
  export const KH_PIN_COUNT: number;
  export function manifestBindingFailures(pinDoc: { entries?: Array<Record<string, unknown>> }, manifestBytes: Buffer | null): string[];
  export function authorizedPinMap(pinDoc: { entries: Array<Record<string, unknown>> }, manifestBytes: Buffer | null): Map<string, {
    route: string;
    field: string;
    expectedCount: number;
    before: string;
    oldHash: string;
    literal: string;
    newHash: string;
  }>;
}
