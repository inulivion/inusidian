const BASE62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
// 256 未満で 62 の倍数の最大値。これ以上のバイトは偏りが出るので捨てる
const LIMIT = 248;

/** 暗号学的に安全な Base62 のランダム ID を生成する */
function generateId(length: number): string {
  let id = "";
  while (id.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length * 2));
    for (const b of bytes) {
      if (b < LIMIT) id += BASE62[b % 62];
      if (id.length === length) break;
    }
  }
  return id;
}

export const newUserId = () => generateId(12);
export const newDeckId = () => generateId(12);
export const newCardId = () => generateId(16);
