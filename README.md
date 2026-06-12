# 非公式真冬ちゃん集会 ナンバリング画像ジェネレーター

VRChatグループ「非公式真冬ちゃん集会」のステッカーへ、開催回数などの文字を合成する静的Webサイトです。

入力内容はブラウザ内のCanvasで処理され、背景が透明な1024 x 1024 PNGとしてダウンロードできます。画像や入力内容を外部サーバーへ送信する処理はありません。

## 機能

- 任意の1行文字列をステッカー右上の白帯へ表示
- `#`の自動付与を切り替え
- 文字をSN Pro Boldで時計回りに11.25度回転
- 長い文字列を白帯に収まるよう自動縮小
- 「余白なし」と「余白あり」の出力を切り替え
- 1024 x 1024の透過PNGを即時プレビュー
- 生成したPNGをブラウザからダウンロード
- PC・スマートフォン向けのレスポンシブ表示

## 余白モード

| モード | 動作 |
| --- | --- |
| 余白なし（初期値） | 元PNGの透明領域を除き、ステッカー本体を縦横比を維持したまま最大表示します。 |
| 余白あり | 元PNGの透明領域を含む1667 x 1250全体を、拡大・切り抜きせず1024 x 1024内へ縮小して中央配置します。 |

どちらのモードも出力キャンバス自体は透明な1024 x 1024です。

## 技術構成

- React 19
- TypeScript
- Vite 8
- MUI 9 / Emotion
- Vitest
- Canvas 2D API
- [SN Pro - Google Fonts](https://fonts.google.com/specimen/SN%2BPro)

## 必要環境

Vite 8の要件に合わせ、次のいずれかのNode.jsを使用してください。

- Node.js `^20.19.0`
- Node.js `>=22.12.0`

開発確認にはNode.js 22.13.0とnpm 11.4.2を使用しています。

## 開発手順

依存関係をインストールします。

```bash
npm ci
```

開発サーバーを起動します。

```bash
npm run dev
```

Viteが表示したURLをブラウザで開きます。

## テストとビルド

```bash
# 単体テスト
npm test

# 単体テストを監視モードで実行
npm run test:watch

# ESLint
npm run lint

# 型チェックとプロダクションビルド
npm run build

# ビルド結果をローカルで確認
npm run preview
```

ビルド成果物は`dist/`へ出力されます。

## GitHub Pagesへのデプロイ

`.github/workflows/deploy-pages.yml`により、`main`ブランチへのpush時にLint、テスト、ビルドを実行し、成功した`dist/`をGitHub Pagesへデプロイします。

初回のみGitHubリポジトリの「Settings」>「Pages」>「Build and deployment」>「Source」で「GitHub Actions」を選択してください。Actionsタブから手動実行することもできます。

`vite.config.ts`の`base`は`./`に設定されているため、プロジェクトPagesのサブパスでもアセットを読み込めます。

## ネットワーク依存

SN ProはGoogle Fontsから実行時に取得します。初回表示時にフォントを取得できない場合、誤ったフォントで画像を生成しないようダウンロードを無効化してエラーを表示します。

SN Proに収録されていない文字は、ブラウザの`system-ui`または`sans-serif`フォントで描画されます。

## 設計資料

Canvasの座標や画像変換、文字フィット処理の詳細は[docs/design.md](docs/design.md)を参照してください。

## 免責

このサイトはVRChatグループ「非公式真冬ちゃん集会」のための非公式ツールです。
