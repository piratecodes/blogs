import crypto from "crypto";

export function computeMd5(content = "") {
  return crypto.createHash("md5").update(String(content || ""), "utf8").digest("hex");
}

export function getTextStats(content = "") {
  const str = String(content || "");
  const bytes = Buffer.byteLength(str, "utf8");
  const lines = str ? str.split(/\r?\n/).length : 0;
  const words = str.trim() ? str.trim().split(/\s+/).length : 0;
  const md5 = computeMd5(str);
  return { bytes, lines, words, md5 };
}
