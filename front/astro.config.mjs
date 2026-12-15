// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://kojikawazu.github.io',
  base: '/my-github-index',
  output: 'static',
  // Astro 7 のデフォルト（'jsx'）は改行を挟んだインライン要素間の空白を消すため、従来の圧縮方式を明示する
  compressHTML: true,
  vite: {
    // @tailwindcss/vite の Plugin 型は Astro 同梱 Vite の型と微妙にズレるため any キャスト
    plugins: [/** @type {any} */ (tailwindcss())],
  },
});
