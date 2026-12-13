/**
 * 復習間隔の計算（旧 CardService#calcNextReviewInterval と同一仕様）
 * 復習間隔 = round((2 × 成功回数 − 1 + 現在の復習間隔) × 難易度係数)
 */
export function nextReviewInterval(
  successCount: number,
  currentInterval: number,
  answerTime: number,
): number {
  return Math.round(
    (2 * successCount - 1 + currentInterval) * difficulty(answerTime),
  );
}

/** 回答時間（秒）から難易度係数を求める */
function difficulty(answerTime: number): number {
  if (answerTime < 5) return 1.0;
  if (answerTime < 10) return 0.9;
  if (answerTime < 15) return 0.8;
  return 0.7;
}
