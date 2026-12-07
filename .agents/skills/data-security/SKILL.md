---
name: data-security
description: ローカル保存、バックアップ、データ移行、プライバシーを扱うときに使用する。
---

# Data and Security

## 基本方針
- データは利用者の端末内にのみ保存し、サーバーやクラウドへ送信しない。
- UIコンポーネントから保存先やデータベースの詳細に直接依存させない。
- データの取得・保存はストアのアクションとサービス層を経由させる。
- 保存先の実装を差し替えても画面全体を書き換えずに済む構造を目指す。

## 現在の保存構成
- `packages/core/src/storage.ts` の `StorageAdapter` を境界にする。
- Webは `src/services/storage.ts` から `localStorage`（キー `tasmate:state:v1`）を使う。旧キー `study-quest:state:v1` からの移行を壊さない。
- Nativeは `apps/mobile/src/stores/appStore.ts` で `createAsyncStorageAdapter(AsyncStorage)` を使う。
- 保存はデバウンスされる。クラッシュや終了時に失われる可能性を前提に、状態の復元処理を確認する。
- 読み込み時は `parseStoredAppState` でJSONと形式を検証し、`normalizeAppState` で不足フィールドを補完する。壊れたデータを黙って初期化せず、利用者へエラーを表示する。
- 永続データと一時的な画面状態を区別し、同じデータを重複管理しない。

## バックアップと復元
- バックアップ形式と上限は `packages/core/src/backup.ts` を正とする。上限は5MB（`MAX_BACKUP_FILE_BYTES`）。
- Webはダウンロードとファイル選択、Nativeは `expo-file-system` と `expo-sharing` を使う。
- 復元時は形式・サイズ・必須フィールドを検証し、失敗時は現在の状態を上書きしない。
- バックアップの仕様変更は `docs/04_data_design.md` と `docs/privacy-policy.md` に反映する。

## セキュリティとプライバシー
- サービスロールキー、APIキー、パスワードなどの秘密情報をソースコードへ記述しない。
- ビルド時に埋め込まれる環境変数へ秘密情報を含めない。
- `.env` などの秘密情報をGitへコミットしない。`.env.example` には値ではなく必要な変数名と説明を記載する。
- `.env.example` と実際に参照する環境変数の整合を確認する。
- プライバシーポリシーの本文は `packages/core/src/legal/privacyPolicy.ts` と `docs/privacy-policy.md` を正とし、保存先の変更時に両方を更新する。
- エラーログに保存データ全文や個人情報を出さない。

## テスト
- `tests/appState.test.ts`、`tests/backup.test.ts`、`tests/privacyPolicy.test.ts`
- `tests/settingsStore.test.ts`、`tests/undoDeletion.test.ts`
- 保存形式・移行・破損データ・サイズ上限・復元失敗を確認する。
