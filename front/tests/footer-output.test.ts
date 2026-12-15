/**
 * ビルド成果物（dist/index.html）のフッター表示の検証。
 * `npm run build` の後に `npm run test:dist` で実行する。
 * HTML 圧縮の設定（compressHTML）次第でインライン要素間の空白が消えるため、表示テキストで確認する。
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

const DIST_HTML = fileURLToPath(new URL("../dist/index.html", import.meta.url));

let footer: string;
let footerText: string;

beforeAll(() => {
  const html = readFileSync(DIST_HTML, "utf-8");
  footer = html.match(/<footer[\s\S]*<\/footer>/)?.[0] ?? "";
  footerText = footer.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
});

describe("dist/index.html のフッター", () => {
  describe("正常系", () => {
    it("ラベルと最終ビルド時刻が空白で区切られて表示される", () => {
      expect(footerText).toMatch(/^Last built: \d{4}\/\d{2}\/\d{2} \d{2}:\d{2} \(JST\)/);
    });
  });

  describe("準正常系", () => {
    it("表示時刻（JST）が datetime 属性（UTC）と同じ時刻を指す", () => {
      const iso = footer.match(/<time datetime="([^"]+)"/)?.[1] ?? "";
      const [, y, mo, d, h, mi] = footerText.match(/(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}) \(JST\)/) ?? [];
      expect(`${y}-${mo}-${d}T${h}:${mi}`).toBe(
        new Date(Date.parse(iso) + 9 * 60 * 60 * 1000).toISOString().slice(0, 16),
      );
    });
  });

  describe("異常系", () => {
    it("不正な日時（Invalid Date）が表示されていない", () => {
      expect(footerText).toContain("Last built:");
      expect(footerText).not.toContain("Invalid Date");
    });
  });
});
