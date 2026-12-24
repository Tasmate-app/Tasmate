# データ設計のたたき台

> これは実装言語やデータベースを決める前の概念モデル。フィールドや型は案であり、確定仕様ではない。

## 1. 設計方針

- タスクの記録とゲーム内報酬の記録を分ける。
- キャラクターや施設の定義データと、プレイヤーが所有する状態データを分ける。
- 報酬の付与内容は、アプリ側で検証してから確定する。
- 報酬の付与・消費は履歴として残し、二重付与や残高不整合を防ぐ。
- 時刻は保存時にタイムゾーンの扱いを統一する。表示はユーザーのローカル時刻に合わせる。

## 2. 主なエンティティ

### PlayerProfile

プレイヤーの基本情報。

| フィールド案 | 意味 |
|---|---|
| id | プレイヤー ID |
| createdAt | 作成日時 |
| settings | アプリ設定（バックアップ日時など） |
| currentCurrency | 通貨残高（別の台帳から算出する設計も可） |

### Task

現実で取り組むタスクや勉強内容。

| フィールド案 | 意味 |
|---|---|
| id | タスク ID |
| title | タスク名 |
| description | 詳細 |
| category | カテゴリ名。カテゴリ未選択は「未分類」 |
| subject | 勉強科目（任意） |
| estimatedMinutes | 予定時間。ストップウォッチは 0（予定時間なし） |
| timerMode | estimate / stopwatch（任意。未指定は estimate 相当） |
| scheduledAt | 予定日時（任意、旧データ互換） |
| scheduledDate | 予定日（ローカル日付キー）。stopwatch でも任意で設定可能 |
| startTime / endTime | 同日の開始・終了時刻（任意）。estimate は両方必要。stopwatch は開始時刻のみでもよい |
| recurrenceId | 生成元の繰り返しルール ID（任意） |
| originalScheduledDate | 日付移動前のルール上の予定日（任意） |
| isRoutine | ルーティン予定（任意参加の繰り返し）か（任意） |
| archivedAt | 論理削除日時（任意） |
| archiveReason | アーカイブ理由。user / rule / routine（任意） |
| status | planned / active / interrupted / completed / cancelled / failed |
| dropsSettledAt | 結晶・素材ドロップの抽選を確定した日時（任意）。報酬履歴の保持上限で切り捨てられても再抽選を防ぐ |
| createdAt | 作成日時 |
| updatedAt | 更新日時 |

`timerMode` は予定時間の扱いだけを表し、予定日・時刻の有無とは独立している。stopwatch でも `scheduledDate` / `startTime` / `endTime` を保持でき、週間カレンダーや次のクエストに表示される。stopwatch は `startTime` のみでもよく、`endTime` は任意とする。estimate で時刻を指定する場合、開始時刻と `estimatedMinutes` から終了時刻を自動算出し、ユーザーが手動で上書きすることもできる。保存時は estimate では開始・終了の両方が揃い、終了が開始より後であることを検証する。stopwatch で終了時刻を指定する場合も、終了は開始より後でなければならない。

カテゴリ未選択（`categoryId` なし）のタスクは `category` を「未分類」とし、暗黙に既定カテゴリ（勉強など）へ割り当てない。新規入力では先頭の有効カテゴリを初期選択するが、ユーザーが「未分類」を選んだ場合はその選択を保持する。

`isRoutine` が true の予定は任意参加のルーティン予定として扱う。予定日を過ぎても `status` が `planned` のままなら、次回の週次判定・予定生成時に `archivedAt` と `archiveReason: 'routine'` を設定して自動で片付ける。中断中・進行中・完了済み・失敗済みの予定は自動削除しない。旧データや false の値は未設定として読み込む。

`status: 'failed'` はユーザーが予定または中断中のクエストを失敗にした状態を表す。失敗時は対応する `interruptedQuests` を削除し、確定済みの報酬・`sessionHistory`・`dropsSettledAt` は変更しない。失敗状態は保存・バックアップ復元で維持し、`updateTask` による他の状態への変更を拒否する。旧保存データに `failed` は含まれないが、読み込み時の状態検証では受け入れる。

### Category / SubCategory

タスクの分類。カテゴリはキーワード判定の設定を持つ。サブカテゴリは名前のみを持ち、キーワード設定は今回の対象外。

| フィールド案 | 意味 |
|---|---|
| id | カテゴリ ID |
| name | カテゴリ名 |
| order | 表示順 |
| archivedAt | 論理削除日時（任意） |
| keywords | ユーザー設定キーワード（任意。最大20件、1件24文字） |
| defaultCrystalType | 既定の結晶タイプ（任意） |
| createdAt / updatedAt | 作成・更新日時 |

`keywords` はカンマ・読点・改行区切りで入力し、NFKC正規化・小文字化・重複排除して保存する。`defaultCrystalType` が未設定の場合はカテゴリ名から推定し、推定できない場合は `knowledge_crystal` とする。どちらも任意項目のため、旧保存データは未設定として読み込み、状態の `version` は上げない。

結晶タイプの判定優先順位は、ユーザーキーワード一致、組み込みキーワードのスコアリング、カテゴリ既定タイプ、`knowledge_crystal` の順とする。組み込みキーワードは一致数、最長一致長、定義順で決定する。サブカテゴリ名は判定材料に含めるが、サブカテゴリ側のキーワード設定は行わない。

### RecurrenceRule

毎週の予定を生成するルール。

| フィールド案 | 意味 |
|---|---|
| id | ルール ID |
| title / description | 予定名・内容 |
| category / subject | カテゴリ・科目 |
| estimatedMinutes | 予定時間。ストップウォッチは 0（予定時間なし） |
| timerMode | estimate / stopwatch（任意。未指定は estimate 相当） |
| frequency | 現状は weekly |
| daysOfWeek | 繰り返す曜日（1=月〜7=日） |
| startTime / endTime | 同日の時刻（任意）。estimate は両方必要。stopwatch は開始時刻のみでもよい |
| effectiveFrom / effectiveUntil | 適用開始日・終了日 |
| isActive | 有効状態 |
| isRoutine | ルーティン予定として生成する（任意。未設定は通常の繰り返し） |
| createdAt / updatedAt | 作成・更新日時 |

`timerMode` は生成される予定へ引き継ぐ。stopwatch の場合は `estimatedMinutes` を 0 として扱い、開始時刻のみでもよく、終了時刻は任意とする。estimate のときだけ開始時刻と予定時間から終了時刻を自動算出する。旧データや未設定は estimate として読み込む。

`isRoutine` の変更は、完了・アーカイブ済み・失敗済みの予定を除く今後の予定へ反映する。ルーティンとして生成された予定も `recurrenceId` と予定日で重複を判定する。

### WorkSession

タスクに取り組んだ一回分の記録。

| フィールド案 | 意味 |
|---|---|
| id | セッション ID |
| taskId | 対象タスク ID |
| startedAt | 開始日時 |
| endedAt | 終了日時（任意） |
| elapsedSeconds | 経過時間 |
| activeSeconds | 実際に作業した時間の扱い（定義要） |
| result | completed / interrupted など |
| timerMode | estimate / stopwatch（開始時点のスナップショット） |
| carriedSeconds | 中断から再開した場合の、過去セグメントの累計作業秒数（任意。表示専用） |
| destinationId | 選択した戦闘先 ID |
| assignedCharacterIds | 派遣キャラクター ID 一覧 |

中断・再開では1回の再開を新しい `WorkSession` として記録する。報酬・作業時間の集計対象は各セグメントの実作業時間のみで、`carriedSeconds` は表示用の累計時間として扱う。

出撃の取り消し（`cancelSession`）は進行中セッションを終了扱いにせず、`sessionHistory`・報酬・`appliedRewardSessionIds` に追加しない。対象タスクが進行中なら予定に戻す。

履歴からの削除は `sessionHistory` から対象を取り除き、作業時間の集計から除外する。確認ダイアログでキャンセルした場合は何も変更しない。確定済みの報酬・タスク状態・週次評価・`appliedRewardSessionIds` は変更しない。削除直後は `lastDeletion` に復元情報を保持し、取り消しトーストから元の位置へ戻せる。`lastDeletion` は保存対象に含めない。

完了クエストのタイトル・説明・カテゴリー・サブカテゴリーを更新した場合、対象タスクの `sessionHistory` のスナップショット（`taskTitleSnapshot`、`categoryIdSnapshot`、`categoryNameSnapshot`、`subCategoryIdSnapshot`、`subCategoryNameSnapshot`）も同じ値へ更新する。同期は変更された項目だけを対象とし、カテゴリーマスタの改名・削除ではスナップショットを変更しない。報酬記録の `inputSummary` や `taskRewards` は確定時点の記録として維持する。

履歴の日別内訳は `sessionHistory` から都度算出し、専用の永続フィールドは追加しない。日付キーはローカル時刻の `YYYY-MM-DD` とし、その日の `WorkSession` を開始日時で絞り込んで合計・カテゴリー別・サブカテゴリー別を求める。

### InterruptedQuest

中断して保持しているクエスト。再開すると新しい `WorkSession` を開始し、`elapsedSeconds` を `carriedSeconds` として引き継ぐ。

| フィールド案 | 意味 |
|---|---|
| id | 中断クエスト ID |
| taskId | 対象タスク ID |
| elapsedSeconds | これまでの累計作業秒数 |
| timerMode | estimate / stopwatch |
| destinationId | 中断時の戦闘先 ID |
| assignedCharacterIds | 中断時の派遣キャラクター ID 一覧 |
| taskTitleSnapshot など | 再開時の表示に使うスナップショット |
| firstStartedAt | 最初に開始した日時 |
| interruptedAt | 最後に中断した日時 |
| lastSessionId | 最後に報酬を確定したセッション ID（任意） |

### RestSession

作業後の休憩。直近1件を保存し、再読み込み後も残り時間を復元する。

| フィールド案 | 意味 |
|---|---|
| id | 休憩 ID |
| startedAt | 休憩開始日時 |
| plannedMinutes | プレイヤーが設定した休憩時間（分） |
| sourceSessionId | 休憩のきっかけになった作業セッション ID（任意） |
| state | active / completed |
| endedAt | 休憩完了日時（任意） |

### SupportEvent

連続作業や長時間作業、休憩完了時に表示するキャラクターの応援イベント。

| フィールド案 | 意味 |
|---|---|
| id | イベント ID |
| kind | consecutive-work / long-work / rest-complete |
| characterId | 声をかけたキャラクター ID |
| message | 表示するセリフ |
| workSessionId | 関連する作業セッション ID（任意） |
| createdAt | 発生時刻 |
| seen | プレイヤーが確認済みか |

### AppSettings

アプリ全体のユーザー設定。バックアップ状態、初回チュートリアルの完了状態、Native版の通知設定を持つ。

| フィールド案 | 意味 |
|---|---|
| lastBackupAt | 最後にバックアップを書き出した日時（ISO 8601）。未実施は null |
| tutorialCompletedAt | 初回チュートリアルを完了した日時（ISO 8601）。未完了は null |
| navigationItems | Native版サイドバーの表示項目と並び順。Web版では使用しない |
| notifications | Native版の予定クエスト通知設定。Web版では使用しない |

`notifications` の内訳:

| フィールド | 意味 |
|---|---|
| enabled | 通知全体の有効・無効。初期値は true |
| taskStartEnabled | 開始予定時刻になったときの通知（#44） |
| incompleteReminderEnabled | 開始時刻を過ぎても未完了のときの通知（#45） |
| defaultStartTime | 開始時刻がない予定に使う既定時刻（ローカル HH:mm、初期値 09:00） |
| incompleteDelayMinutes | 未完了通知までの猶予（分、初期値 10、1〜1440） |

### RewardRecord

タスクや作業セッションから発生した報酬の記録。

| フィールド案 | 意味 |
|---|---|
| id | 報酬記録 ID |
| workSessionId | 対象セッション ID |
| inputSummary | 報酬計算に使った入力の要約 |
| proposedReward | 確定前の報酬案 |
| baseReward | ルーティン補正・週間倍率を適用する前の確定報酬（任意） |
| rewardMultiplier | 適用した週間継続倍率（任意・旧データは1） |
| routineRewardFactor | ルーティン予定に適用した報酬係数（任意・通常予定は未設定） |
| finalReward | 検証後に確定した報酬 |
| reason | 報酬理由 |
| createdAt | 確定日時 |
| status | pending / approved / rejected など |

### WeeklyProgress

週間継続の現在状態。ランクと倍率は保存せず、`currentStreak` から算出する。

| フィールド案 | 意味 |
|---|---|
| userId | 対象ユーザー（固定値 `local-user`） |
| trackingStartedWeek | 集計を開始した週の月曜日 |
| currentStreak | 現在の連続達成週数 |
| totalSuccessfulWeeks | 累計達成週数 |
| highestStreak | 最高連続達成週数 |
| lastEvaluatedWeekStart | 最後に判定した週 |
| updatedAt | 更新日時 |

### WeeklyEvaluation

1週間ごとの判定履歴。`weekStart` は一意。

| フィールド案 | 意味 |
|---|---|
| id / userId | 判定 ID・対象ユーザー |
| weekStart / weekEnd | 対象週の開始日（月曜）と終了日（翌週月曜） |
| status | achieved / missed / pending / rest |
| eligibleTaskCount / completedTaskCount | 分母の対象数・実効完了数（通常完了＋ルーティン完了） |
| routineCompletedTaskCount | 完了したルーティン予定の数（分母には含めない・任意） |
| completionRate | 達成率（対象0件は null、最大1） |
| streakBefore / streakAfter | 判定前後の連続週数 |
| multiplierBefore / multiplierAfter | 判定前後の報酬倍率 |
| evaluatedAt | 判定日時 |
| ruleVersion | 判定ルールのバージョン |
| taskIds | 判定対象タスク ID |

休息週は `restWeeks` に週開始日を保持する。週次判定は未判定の過去週を古い順に処理し、同じ週を再判定しない。

ルーティン予定は `eligibleTaskCount` の分母に含めない。完了したルーティンは `routineCompletedTaskCount` に記録し、`completedTaskCount` と達成率の分子に加算する。分母が0件の場合はルーティン完了があっても `completionRate` は null、判定は `pending` のままとする。

### CharacterDefinition / OwnedCharacter

キャラクターの定義情報と、プレイヤーが所有する状態を分ける。

| フィールド案 | 意味 |
|---|---|
| id | キャラクター ID |
| name | 表示名 |
| attribute | 属性 |
| baseEfficiency | 基本収集効率 |
| ownedLevel | 所有キャラクターのレベル |
| experience | 経験値 |
| unlockedCostumes | 解禁済みコスチューム |

実際の設計では、定義データと所有状態を別テーブル・別 JSON などに分ける。

### Destination

素材収集先・戦闘先の定義。

| フィールド案 | 意味 |
|---|---|
| id | 戦闘先 ID |
| name | 表示名 |
| availableMaterials | 入手可能素材と確率・比率 |
| materialCharacterId | キャラクター専用素材の抽選対象キャラクター ID（任意。未設定時は派遣メンバーの先頭） |
| baseEfficiency | 基本収集効率 |
| recommendedAttributes | 相性のよい属性 |
| unlockCondition | 解禁条件 |

### FacilityDefinition / OwnedFacility

施設の定義情報と、プレイヤーが所有する施設状態。

| フィールド案 | 意味 |
|---|---|
| id | 施設 ID |
| type | currency / material / synthesis など |
| level | 施設レベル（生産効率） |
| maxProductionLevel | 最大生産量レベル（未設定は1。通貨生成施設の1セッション通貨上限を引き上げる） |
| productionRate | 基本生産量 |
| upgradeCost | 強化コスト |
| enabled | 利用可能状態 |

施設の定義データと所有状態は分ける。作業中だけ稼働する条件や生産の確定方法はゲーム仕様に合わせて決める。`OwnedFacility.maxProductionLevel` は未設定・不正値を読み込み時に1へ正規化する。

### InventoryItem / CurrencyLedger

所持素材・アイテムと、通貨・素材の増減履歴。

| フィールド案 | 意味 |
|---|---|
| itemId | アイテム ID |
| quantity | 所持数 |
| source | 入手元 |
| reason | 増減理由 |
| relatedSessionId | 関連セッション（任意） |
| createdAt | 記録日時 |

残高だけでなく、可能であれば増減履歴を記録する。報酬の再処理時に二重付与しないため、各付与処理に一意な ID を持たせる。

結晶合成のレシピ（結晶タイプごとのかけら、レアリティ別の必要数・硬貨）は `packages/core/src/inventory/crystalSynthesis.ts` で定義する。合成時の消費・付与はストアの `synthesizeCrystal` で行い、`itemHistory` の `reason` には `synthesis` を記録する。専用の永続フィールドや旧 `Inventory` の構造変更は行わない。

星屑の合成レシピ（星のかけら10個から星屑1個）は `packages/core/src/inventory/stardustSynthesis.ts` で定義する。合成時の消費・付与はストアの `synthesizeStardust` で行い、`itemHistory` の `reason` には `synthesis` を記録する。星屑は `itemInventory` のみで管理し、旧 `Inventory` には追加しない。

### Furniture / Costume / GiftRecipe

拠点アイテム、コスチューム、プレゼント合成レシピの定義データ。購入・所持・配置・解禁状態はプレイヤーごとの所有データとして管理する。

## 3. エンティティ間の関係（概念）

- `Task` 1件に対して、複数の `WorkSession` が存在し得る。
- `WorkSession` は1つの `Destination` を参照し、複数キャラクターを派遣できる。
- `WorkSession` から `RewardRecord` が生成される。
- 報酬や収集結果は `InventoryItem` / `CurrencyLedger` に反映される。
- `OwnedCharacter` はキャラクター定義を参照し、レベルや経験値を持つ。
- `OwnedFacility` は施設定義を参照し、レベルや稼働状態を持つ。

## 4. タスク評価・報酬決定の入出力（実装済み）

### 入力

- タスク名・説明・カテゴリ・サブカテゴリ
- カテゴリのユーザーキーワードと既定結晶タイプ
- 勉強科目（該当する場合）
- 予定時間と実作業時間
- 完了・中断などの結果

### 出力

- 結晶タイプ（`materialType`）
- 難易度（`difficulty`）
- 判定理由と信頼度（`reason` / `confidence`）
- 確定した報酬（通貨・経験値・星屑・結晶・派遣先に対応するキャラクター専用素材）

### 検証ルール

- 存在しない結晶タイプや範囲外の難易度は採用しない。
- 同じセッションへの二重報酬付与を防ぐ。
- 結晶・素材の抽選結果は保存し、同じタスクでは再抽選しない。判定は `taskRewards` の保持上限に依存せず、タスクの `dropsSettledAt` も使う。
- キャラクター専用素材の抽選対象は派遣先の `materialCharacterId` で決まり、派遣メンバーの並び順に依存しない。未設定・不明な派遣先のみ先頭キャラクターへフォールバックする。

## 5. 未決定事項

- アプリを閉じている間のタイマー進行と報酬確定の扱い

### 実装済みの AppState 拡張

| フィールド | 意味 |
|---|---|
| itemInventory | 全キャラクター共通のアイテム所持数 |
| interruptedQuests | 中断して保持しているクエスト（複数可） |
| itemHistory | アイテム増減履歴（上限500件） |
| taskRewards | タスク完了報酬の抽選結果（上限500件） |
| stardustCarry | 星屑の端数（分） |
| OwnedCharacter.ascensionStage | レベル上限解放の段階（0〜5） |
| settings | アプリ設定（`lastBackupAt` / `tutorialCompletedAt` / `navigationItems` / `notifications`） |

既存の `Inventory`（currency / shard_*）は互換維持のため残し、`itemInventory` の通貨・旧素材と同期する。旧保存データは `inventory` から `itemInventory` を補完する。`settings` がない旧データはバックアップ未実施・チュートリアル未完了・既定のサイドバー・通知初期値（有効、開始通知ON、未完了通知ON、既定時刻 09:00、猶予10分）を補完する。カテゴリの `keywords` / `defaultCrystalType` がない旧データは未設定として扱う。

## 6. ローカル保存とバックアップ

- Web は `localStorage`（キー `tasmate:state:v1`）、Native は同じキー・JSON 構造を `AsyncStorage` に保存する。
- 作業履歴は単一JSONの巨大化を避けるため、月単位に分割して保存する。
  - `tasmate:state:v1`：直近3か月（今月＋過去2か月）の `sessionHistory` / `rewards` / `appliedRewardSessionIds` と、それ以外の全状態。
  - `tasmate:history:v1:month:YYYY-MM`：それより古い月の `sessionHistory` / `rewards` / `appliedRewardSessionIds`。
  - `tasmate:history:v1:index`：退避済みの月一覧（目次）。
- 月の判定は `firstStartedAt`（無ければ `startedAt`）のローカル月とする。`rewards` は `createdAt`、`appliedRewardSessionIds` は対応セッションの月に合わせる。日付不正や対応不明の要素は失わないようメインに残す。
- 読み込み時はメインと目次・全チャンクを結合し、メモリ上は従来どおり全履歴として扱う。目次が無い・壊れている場合は実キーから復元する。
- 目次に載っている月チャンクが読めない場合も、履歴の欠落を防ぐため読み込み失敗として扱う。
- 書き込み順は「チャンク → 目次 → メイン」。削除を伴う場合は「メイン → 目次 → チャンク」。途中で失敗しても古い履歴を失わないようにする。
- 旧形式の保存データは初回保存時に自動で分割される。専用の移行操作は不要。
- リセット・バックアップ復元時は、新しい状態に存在しない月のチャンクと目次を削除する。
- 分割しても保存できる総容量は増えない。Webの `localStorage` は概ね5MBが上限のため、長期利用では IndexedDB などへの移行を別途検討する。
- バックアップはメモリ上の全履歴を単一JSONに含むため、履歴が長期化すると5MB上限に近づく。形式は従来どおりで、次の形で書き出す。
- 保存データの読み込みに失敗した場合、または保存データが破損している場合は、既存データを上書きしないよう、その起動中は自動保存と終了時（`beforeunload` / `pagehide`）の保存を停止する。バックアップの復元に成功した場合は保存を再開する。

```json
{
  "format": "tasmate-backup",
  "formatVersion": 1,
  "exportedAt": "2026-11-12T09:30:00.000Z",
  "state": { "...AppState..." }
}
```

- 生の `AppState` JSON も復元入力として受け付ける。
- バックアップと復元では `activeSession` / `restSession` を破棄する。`interruptedQuests` は再開可能な進行状態として保持する。復元は現在の状態を上書きし、形式付きバックアップの場合は `lastBackupAt` に `exportedAt` を記録する。生の `AppState` は保存されている設定を正規化して使う。
- ファイルサイズの上限は 5MB。形式・`version`・主要フィールドを検証し、不正なデータは状態へ反映しない。
- データリセットは確認入力「リセット」を必要とし、`AppState` を初期状態へ戻す。
