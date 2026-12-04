export function middle(xs: number[]): number;
export function judgeAgainstBase(input: { head: number[]; base: number[]; floor: number; tolerance: number }): {
  ok: boolean;
  headMedian: number;
  baseMedian: number;
  detail: string;
};
