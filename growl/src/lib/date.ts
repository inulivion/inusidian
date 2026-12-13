/**
 * 日時ユーティリティ。
 * DB には JST のローカル時刻を "YYYY-MM-DD HH:MM:SS"、日付を "YYYY-MM-DD" の文字列で保存する。
 * JST は夏時間がないため固定オフセットで計算する。
 */
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// 旧 Spring 版のエクスポート（Jackson の ISO_LOCAL_DATE_TIME）も受け付けるよう秒・小数秒は任意
const DATETIME_RE = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2})?(\.\d+)?$/;

/** JST の "YYYY-MM-DD HH:MM:SS" */
export function nowDateTime(now: number = Date.now()): string {
  return new Date(now + JST_OFFSET_MS)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
}

/** JST の今日 "YYYY-MM-DD" */
export function today(now: number = Date.now()): string {
  return nowDateTime(now).slice(0, 10);
}

/** "YYYY-MM-DD" に日数を加算する */
export function addDays(date: string, days: number): string {
  const ms = Date.parse(`${date}T00:00:00Z`) + days * DAY_MS;
  return new Date(ms).toISOString().slice(0, 10);
}

/** 指定年月の初日 "YYYY-MM-01" と翌月初日 */
export function monthRange(
  year: number,
  month: number,
): { start: string; end: string } {
  const start = new Date(Date.UTC(year, month - 1, 1))
    .toISOString()
    .slice(0, 10);
  const end = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  return { start, end };
}

/** DB の "YYYY-MM-DD HH:MM:SS" を API 応答用の "YYYY-MM-DDTHH:MM:SS" に変換する */
export function toApiDateTime(dbDateTime: string): string {
  return dbDateTime.replace(" ", "T");
}

/** API 入力の "YYYY-MM-DDTHH:MM:SS(.fff)" / "YYYY-MM-DD HH:MM:SS" を DB 形式に正規化する */
export function toDbDateTime(input: string): string {
  const m = DATETIME_RE.exec(input);
  if (!m) throw new Error(`Invalid datetime: ${input}`);
  return `${m[1]} ${m[2]}${m[3] ?? ":00"}`;
}

export const isDate = (s: string) => DATE_RE.test(s);
export const isDateTime = (s: string) => DATETIME_RE.test(s);
