---
name: Tasmate
description: 現実の勉強とタスクをクエストに変える、空光の勉強広場デザインシステム
colors:
  sky-current: "#1aa3df"
  harbor-blue: "#0a6892"
  deep-harbor: "#064e70"
  sky-mist: "#c9efff"
  pale-sky: "#e8f9ff"
  on-primary: "#ffffff"
  mint-breeze: "#25c6b3"
  mint-mist: "#d6fbf3"
  twilight-violet: "#8b7cff"
  violet-mist: "#ece8ff"
  sunlit-gold: "#ffc247"
  sunlit-cream: "#fff4d2"
  sunset-orange: "#ff9b5a"
  blossom-pink: "#ff7fb4"
  cloud-wash: "#e7f5ff"
  sky-wash: "#cfeaff"
  cloud-white: "#ffffff"
  foam-white: "#f0faff"
  ice-blue: "#ddf3ff"
  midnight-ink: "#14294d"
  slate-blue: "#405a7c"
  mist-blue: "#4c6688"
  pale-aqua: "#c6e9fa"
  aqua-line: "#8ed8f4"
  leaf-green: "#12a878"
  mint-cream: "#d9f8ec"
  success-ink: "#0a6b4d"
  success-border: "#a9ecd1"
  success-border-strong: "#075a40"
  amber-ink: "#c47a0a"
  honey-cream: "#fff1d3"
  warning-ink: "#8a5600"
  warning-border: "#f4d28b"
  coral-rose: "#e04669"
  rose-cream: "#ffe4ea"
  danger-ink: "#a32743"
  danger-border: "#f5b5c4"
  danger-border-strong: "#f2a9ba"
  accent-ink: "#5b49d6"
  accent-border: "#cfc7ff"
  gold-ink: "#7a4b00"
  gold-border: "#f0d18c"
  gold-border-strong: "#d99716"
  pink-ink: "#a52f61"
  pink-border: "#ffc3da"
  harbor-shadow: "#0d4a70"
  glass-white: "rgba(255, 255, 255, 0.84)"
  glass-white-strong: "rgba(255, 255, 255, 0.94)"
  harbor-veil: "rgba(9, 38, 64, 0.45)"
typography:
  display:
    fontFamily: "'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: "40px"
    letterSpacing: "0em"
  title:
    fontFamily: "'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: "32px"
    letterSpacing: "0em"
  heading:
    fontFamily: "'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "28px"
    letterSpacing: "0em"
  body:
    fontFamily: "'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "26px"
    letterSpacing: "0em"
  body-small:
    fontFamily: "'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "22px"
    letterSpacing: "0em"
  label:
    fontFamily: "'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "20px"
    letterSpacing: "0.01em"
  caption:
    fontFamily: "'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "18px"
    letterSpacing: "0em"
  mono:
    fontFamily: "ui-monospace, 'Cascadia Code', Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "18px"
    letterSpacing: "0em"
rounded:
  sm: "10px"
  md: "14px"
  lg: "20px"
  xl: "26px"
  xxl: "32px"
  pill: "999px"
spacing:
  xxs: "2px"
  xs: "4px"
  tight: "6px"
  sm: "8px"
  snug: "10px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.harbor-blue}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: "9px 18px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.deep-harbor}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: "9px 18px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.cloud-white}"
    textColor: "{colors.harbor-blue}"
    rounded: "{rounded.md}"
    padding: "9px 18px"
    height: "44px"
  button-danger:
    backgroundColor: "{colors.rose-cream}"
    textColor: "{colors.danger-ink}"
    rounded: "{rounded.md}"
    padding: "9px 18px"
    height: "44px"
  input:
    backgroundColor: "{colors.foam-white}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.md}"
    padding: "9px 12px"
    height: "44px"
  card:
    backgroundColor: "{colors.cloud-white}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
  badge:
    backgroundColor: "{colors.ice-blue}"
    textColor: "{colors.slate-blue}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  segmented-control:
    backgroundColor: "{colors.foam-white}"
    textColor: "{colors.slate-blue}"
    rounded: "{rounded.lg}"
    padding: "4px"
---

# Design System: Tasmate

## Overview

**Creative North Star: "Skylit Study Commons"**

Tasmate の画面は、空の光が差し込む勉強広場であり、仲間と暮らすシェアハウスのような場所である。現実の勉強やタスクを「クエスト」として扱うが、業務管理の無機質さは持ち込まない。空色の光、白い紙面、丸みのある道具、結晶や星屑の小さなきらめきが、毎日の作業に「始めるきっかけ」と「帰ってくる場所」を与える。

情報密度は中程度。タスク名・時間・状態は一目で読めることを優先し、装飾は背景の淡い光とカードの縁に限定する。画面の主役は常にクエストとタイマーであり、ゲーム要素はそれらを応援する位置に留まる。

避ける印象は、灰色の管理画面や重い枠線が並ぶ無機質な業務システム感。休息・中断・再挑戦を責めず、明るくやわらかな冒険心で次の一歩を支える。

**Key Characteristics:**
- 空色の光と白い面を基調にした、明るく風通しのよい画面
- 丸みのある角と、淡い紺の影による「柔らかく浮かぶ」奥行き
- 主要アクションとご褒美だけが放つ、選択的なグロー
- ツヤと押し込みで手触りを伝える、タクタイルでポップな操作部品
- 勉強管理の明快さを守りながら、結晶・星屑・シェアハウスの世界観を添える

## Colors

空と光を基調に、白い紙面と紺の文字で読みやすさを支えるパレット。彩度の高い色はアクセントと状態表示に限定する。

### Primary
- **Sky Current** (`{colors.sky-current}`): ブランドと装飾・フォーカス・グラデーションの中心色。`primary` トークンとして、または文字色・白文字を載せる面には使わない。
- **Harbor Blue** (`{colors.harbor-blue}`): Web の主要ボタンの既定色、リンク、選択中のナビゲーション文字。Sky Current より深く、ソフト面・白背景のどちらでも文字コントラストを保つ。
- **Deep Harbor** (`{colors.deep-harbor}`): 主要ボタンのホバー面・縁取りと、最も深い強調。通常の背景面全体には使わない。
- **On Primary** (`{colors.on-primary}`): Harbor Blue の塗りに載せる文字・アイコン専用の白。
- **Sky Mist** (`{colors.sky-mist}`): 選択中の面、チップの背景、ホバー時の淡い強調。
- **Pale Sky** (`{colors.pale-sky}`): パネルの内側に置くごく淡い光。背景の代替として使う。

### Secondary
- **Mint Breeze** (`{colors.mint-breeze}`): 成功・稼働・回復の方向を示す補助色。主要アクションの青と競合させない。
- **Mint Mist** (`{colors.mint-mist}`): 成功状態の面とバッジ背景。

### Tertiary
- **Twilight Violet** (`{colors.twilight-violet}`): 星屑、休息、特別なご褒美のアクセント。
- **Violet Mist** (`{colors.violet-mist}`): 紫アクセントの淡い面。
- **Sunlit Gold** (`{colors.sunlit-gold}`): 通貨、達成、ご褒美の光。画面内で最も「うれしい」色として希少に使う。
- **Sunlit Cream** (`{colors.sunlit-cream}`): ゴールド系のバッジ背景と通貨チップの面。
- **Sunset Orange** (`{colors.sunset-orange}`): 暖かい強調とグラデーションの終端。単独の主要色にはしない。
- **Blossom Pink** (`{colors.blossom-pink}`): 星属性や親しみのある強調。広い面積には使わない。

### Neutral
- **Cloud Wash** (`{colors.cloud-wash}`): アプリ全体の背景。空の光を含む淡い青。
- **Sky Wash** (`{colors.sky-wash}`): 背景の深い段階。グラデーションや沈んだ面に使う。
- **Cloud White** (`{colors.cloud-white}`): カード、シート、入力欄のフォーカス面。情報の紙面。
- **Foam White** (`{colors.foam-white}`): 入力欄の既定面、カード内の控えめな区画、ナビゲーションの非選択面。
- **Ice Blue** (`{colors.ice-blue}`): 中立バッジと代替面。白と Foam White の次に使う。
- **Midnight Ink** (`{colors.midnight-ink}`): 本文と見出しの基本文字色。純黒は使わない。
- **Slate Blue** (`{colors.slate-blue}`): 補助文字、ラベル、非選択のナビゲーション。ライト面の指定背景で 4.5:1 以上を保つ。
- **Mist Blue** (`{colors.mist-blue}`): 注釈・メタ情報の最も弱い文字。4.5:1 以上を保つ範囲で使う。
- **Pale Aqua** (`{colors.pale-aqua}`): カード・入力・区画の標準境界線。
- **Aqua Line** (`{colors.aqua-line}`): 入力欄の境界線、選択状態の縁、より強い区切り。
- **Leaf Green** (`{colors.leaf-green}`): 成功・完了の面・線・ドット用。文字には **Success Ink** (`{colors.success-ink}`) を使う。
- **Mint Cream** (`{colors.mint-cream}`): 成功状態の背景。
- **Amber Ink** (`{colors.amber-ink}`): 注意・中断の面・線・ドット用。文字には **Warning Ink** (`{colors.warning-ink}`) を使う。
- **Honey Cream** (`{colors.honey-cream}`): 注意状態の背景。
- **Coral Rose** (`{colors.coral-rose}`): 危険・失敗の面・線・ドット用。文字には **Danger Ink** (`{colors.danger-ink}`) を使う。
- **Rose Cream** (`{colors.rose-cream}`): 危険操作の背景。文字は Danger Ink。
- **Success Ink / Warning Ink / Danger Ink / Accent Ink / Gold Ink / Pink Ink**: それぞれの soft 背景や淡い面に置く文字・アイコン専用の濃色。4.5:1 以上をコントラストテストで固定する。
- **Success / Warning / Danger / Accent / Gold / Pink Border**: それぞれの soft 背景の境界線。バッジ・状態チップ・通知面には `*Border`、danger / success / gold の塗りボタンには `*BorderStrong` を使い、画面コードに直書きしない。
- **Harbor Shadow** (`{colors.harbor-shadow}`): 影の基調色。黒ではなく紺の影を作る。
- **Glass White** (`{colors.glass-white}`): 常設サイドバーの半透明面。
- **Glass White Strong** (`{colors.glass-white-strong}`): HUD とモーダルシートの半透明面。
- **Harbor Veil** (`{colors.harbor-veil}`): モーダル背後の暗幕。背景を完全に隠さない。

### Named Rules
**The Skylight Rule.** 空色は画面の主役ではなく、光の差す方向を示すために使う。主要アクション、選択中、フォーカスのいずれかに限定し、装飾のためだけに面を青く塗らない。

**The Paper-First Rule.** 情報を読む面は Cloud White と Foam White を基本とする。背景の Cloud Wash と淡い装飾は、紙面を引き立てるために背後へ下げる。

**The Ink-on-Soft Rule.** `success` / `warning` / `danger` / `accent` / `gold` / `pink` の生の色は面・線・装飾専用とし、soft 背景に置く文字には対応する `*Ink` トークンを使う。文字のコントラストを下げる `opacity` も使わない。

**The Filled-Action Rule.** 白文字を載せる塗り面は Harbor Blue（`primaryDark`）とし、文字は On Primary を使う。Sky Current（`primary`）は明るい装飾色であり、文字色や白文字の背景にしない。

## Typography

**Display Font:** Hiragino Kaku Gothic ProN, Hiragino Sans, Noto Sans JP, Yu Gothic UI, system-ui, sans-serif（Native はシステムフォント）
**Body Font:** Display Font と同じ
**Label/Mono Font:** ui-monospace, 'Cascadia Code', Consolas, monospace

**Character:** 日本語の読みやすさを優先した、システム寄りのゴシック体。本文は 400 で落ち着かせ、見出し・ラベル・ボタンは 700〜900 の太字で明確な強弱をつける。数字は等幅数字（tabular-nums）で桁揃えする。

### Hierarchy
- **Display** (`{typography.display}`): 画面最上位の見出し。主に Web の画面タイトル。
- **Title** (`{typography.title}`): モーダルや大きなセクションの見出し。
- **Heading** (`{typography.heading}`): カード・パネルの見出し。
- **Body** (`{typography.body}`): 説明文と主要な本文。
- **Body Small** (`{typography.body-small}`): 補助説明、リスト項目、フォームの入力値。
- **Label** (`{typography.label}`): ボタン、タブ、フォームラベル。必要に応じて 700〜900 まで上げる。
- **Caption** (`{typography.caption}`): バッジ、メタ情報、注釈。
- **Mono** (`{typography.mono}`): ライセンス本文やコード表示のみ。

実装では `@tasmate/design-tokens` の `typography` 7 ロール（display / title / heading / body / bodySmall / label / caption）を唯一の型スケールとし、Web は `--font-display` 〜 `--font-caption`、Native は `typography.<role>.fontSize` を使う。画面ごとに生の `font-size` / `fontSize` 数値を書かず、12px 未満の文字サイズを使わない。

### Named Rules
**The Heavy-Label Rule.** 操作と状態のラベルは本文より明確に重くする。ボタン・バッジ・フォームラベルは 600〜900、本文は 400 を基本とし、中間の曖昧な強さを増やさない。

**The 12px Floor Rule.** バッジ・注釈・メタ情報を含め、文字サイズは 12px（Caption）を下回らない。読みやすさのために縮めるのではなく、情報量や余白で収める。

## Layout

Web は 480 / 768 / 1024px を基準に段階を変える。768px 未満は左ドロワー、768px 以上は幅 248px の常設サイドバーに切り替える。HUD は高さ 56px を目安に上部へ置き、本文は最大 1200px で中央に寄せる。1024px 以上では 2 カラムのページグリッドを使えるが、タスクとタイマーの列は詰め込みすぎない。

Native はタブレットでも 1 カラム最大 720px とし、セーフエリアの内側に収める。縦向き固定はせず、横向き・タブレットでは左右セーフエリアを HUD・本文・下部ナビ・サイドバー・ドロワー・モーダルに反映する。Native の 768px 未満では、上部 HUD の下に本文、画面下端に下部ナビゲーションを置き、ドロワーは「メニュー」から開く。モーダルシートは最大 600px で中央寄せし、スマートフォンでは全幅のボトムシートを保つ。タッチ領域は 44px 以上、入力欄は 48px、ナビゲーション項目は 48px を基本寸法とする。画面余白は 16px、セクション間は 16〜24px、ページ上下は 24px / 32px を目安にする。

余白は `{spacing.xxs}` から `{spacing.xxl}` の 9 段階のみを使う。`xxs`・`xs`・`tight`・`sm`・`snug` はバッジやチップの内部専用とし、ページ余白とセクション間隔には `md` 以上を使う。

### Named Rules
**The 44px Floor Rule.** 押せるものは Web・Native ともに 44px 以上のタッチ領域を確保する。見た目のアイコンが 40px でも、当たり判定は 44px を下回らない。

**The Calm Column Rule.** 本文領域を広げるより、1 カラムあたりの情報量を絞る。デスクトップでも 2 カラムは 1024px 以上に限り、タスク名・残り時間・主要操作の視線移動を短く保つ。

## Elevation & Depth

基本はフラットで、面の色差と 1px の境界線で区画を作る。カードは淡い紺の影で「柔らかく浮かせ」、モーダルとドロワーはより深い影で前面へ出す。半透明の面は HUD・常設サイドバー・モーダルシートに限定し、通常のカードには使わない。背景ぼかし（`backdrop-filter`）はモーダル背景やトーストなど一時表示のオーバーレイだけに使い、常時表示される面では使わない。主要ボタンとご褒美の要素だけがグローで光り、影の強さで順位を競わせない。

### Shadow Vocabulary
- **Soft** (`box-shadow: 0 4px 12px rgba(13, 74, 112, 0.07)`): 小さなカード、二次ボタン、控えめな浮き。
- **Card** (`box-shadow: 0 10px 24px rgba(13, 74, 112, 0.10)`): 標準カード、パネル、HUD。
- **Floating** (`box-shadow: 0 16px 34px rgba(13, 74, 112, 0.18)`): モーダル、ドロワー、前面のシート。
- **Glow** (`box-shadow: 0 8px 20px rgba(26, 163, 223, 0.30)`): 主要ボタン、ブランドマーク。
- **Gold** (`box-shadow: 0 8px 20px rgba(255, 194, 71, 0.30)`): ご褒美、通貨、達成の強調。
- **Accent** (`box-shadow: 0 8px 20px rgba(139, 124, 255, 0.28)`): 星屑、特別なアクセント。

### Named Rules
**The Glass-Only Rule.** 半透明の面は、HUD・常設サイドバー・モーダルシートの 3 箇所だけに使う。通常のカードをガラス化して、情報の紙面を曇らせない。背景ぼかし（`backdrop-filter`）はモーダル背景やトーストなど一時表示のオーバーレイに限定し、HUD や常設サイドバーなど常時表示される面では使わない。

**The Reward Glow Rule.** グローは主要アクションとご褒美に限定する。すべてのカードやバッジに光を足すと、どこが大切なのかが失われる。

## Shapes

角は「柔らかいが、ゆるすぎない」を基本とする。小さな部品は 10px、標準のボタンと入力は 14px、カードは 20px、パネルとシートは 26〜32px、バッジとチップは完全なピル形状を使う。Native では連続した角（continuous corner）を優先し、同じ丸みを物理的に自然に見せる。

境界線は 1px の淡いアクアを標準とし、選択中とフォーカス時だけ Aqua Line か Sky Current に強める。パネルやクエストカードには 4px の左アクセントレールを置けるが、面全体を太い枠で囲わない。背景には大きな円形の淡い光、細いリング、小さな点と菱形のきらめきを使い、角丸の面と対比させる。

### Named Rules
**The Soft-Corner Rule.** 角丸はトークンの 6 段階から選び、画面ごとに新しい半径を発明しない。ピル形状はバッジ・チップ・リソース表示に限定し、カードやモーダルには使わない。

## Components

### Buttons
- **Shape:** 標準は 14px の角丸（`{rounded.md}`）、高さ 44px 以上。Native の主要ボタンは下辺を 3px 厚くし、押し込みを感じさせる。
- **Primary:** Web は Harbor Blue の面に Cloud White の文字、Deep Harbor の縁、Soft の影。ホバーで Sky Current に明るくなり、1px 浮く。Native は Sky Current の面に白文字、上部に細いハイライト、押下時に 0.97 倍へ縮む。
- **Hover / Focus:** Web はホバーで 1px 浮き、押下で 1px 沈む。フォーカスは 2px の Sky Current アウトラインを 2px 外側に出す。Native は押下時に不透明度 0.86 と縮小で応答する。
- **Secondary / Ghost / Danger:** Secondary は Cloud White の面に Harbor Blue の文字と Aqua Line の縁。Ghost は Pale Sky の面に Harbor Blue の文字。Danger は Rose Cream の面に Coral Rose の文字で、影を持たない。

### Chips / Badges
- **Style:** ピル形状、1px の淡い縁、12px（Caption）の太字ラベル。中立は Ice Blue、主要は Sky Mist、成功は Mint Cream、注意は Honey Cream、危険は Rose Cream を面に使う。
- **State:** 状態バッジは 5px のドットを持てる。選択チップは Sky Mist の面と Sky Current の縁、下辺 2px の厚みで選択を示す。

### Cards / Containers
- **Corner Style:** 標準カードは 20px（`{rounded.lg}`）、パネルは 26px（`{rounded.xl}`）。Native のパネルは 26px を基本とする。
- **Background:** Cloud White。カード内の操作列や補助区画は Foam White。
- **Shadow Strategy:** 標準は Card、小さなカードは Soft。前面のシートだけ Floating。
- **Border:** 1px の Pale Aqua。パネルは左に 4px のアクセントレールを持てる。
- **Internal Padding:** カードは 24px、パネルは 16px。モバイルのクエストカードは 12px 前後まで詰めてよい。

### Inputs / Fields
- **Style:** 高さ 44px 以上（Native は 48px）、Foam White の面、Aqua Line の 1px 境界線、14px の角丸。ラベルは本文より太く、入力値の直上に置く。
- **Focus:** 境界線を Sky Current に変え、面を Cloud White に戻す。Web では 3px の淡い Sky Current リングを足す。
- **Error / Disabled:** エラーは Rose Cream の面と Coral Rose の文字。無効時は不透明度 0.44 に落とし、影を消す。

### Navigation
- **Style:** 項目は高さ 48px、14px の角丸、左に 34px のアイコン枠、右にラベルと 1 行の補足を置く。非選択は Slate Blue の文字と Foam White のアイコン枠。
- **Active:** 選択中の項目は Sky Mist の面、Aqua Line の縁、Harbor Blue の文字。左端に 3px の Sky Current バーを置き、アイコン枠を Sky Current で塗る。
- **Responsive:** Web は 768px 未満でドロワー、以上で常設サイドバー。Native は 768px 未満で下部ナビゲーションと「メニュー」から開くドロワー、768px 以上で常設サイドバーを使い、タップ領域を 48px 確保する。
- **Bottom Navigation (Native compact):** 表示設定の先頭最大4項目と「メニュー」の計5枠を下部に固定する。面は Foam White の不透明面にし、上端は Aqua Line の 1px 境界線、上角は 20px 以上の丸み、Card 影で本文と区切る（Glass-Only Rule のため半透明面は使わない）。項目は最小高 48px、選択中はサイドバーと同じく Sky Mist の面・Aqua Line の縁・Harbor Blue のラベルで示し、装飾グリフは `DECORATIVE_GLYPH_MAX_FONT_SCALE` に限定する。ラベルは折り返しを許し、`numberOfLines` を使わない。
- **Back:** Native は Android の予測戻るジェスチャーを有効化し、ドロワー・モーダルを戻る操作で閉じる。OS 標準の予測プレビュー表示は現行の React Native / react-native-screens では未対応で、将来の依存更新で対応する。

### Quest Card
- **Character:** クエストの内容・時間・状態・開始操作を 1 枚にまとめる、このプロダクトの署名コンポーネント。
- **Structure:** 左端にカテゴリ色の 4px レール、左上に 48px の宝石アイコン、中央にタイトル・予定・メタチップ・説明、下部に Foam White の操作列を置く。
- **Actions:** 編集は Ghost、開始は Primary。開始ボタンを編集より広く取り、主要操作を明確にする。
- **Color:** カテゴリ色はレール、宝石、カテゴリチップに限定し、カード全体の背景には使わない。

### HUD Resource Chip
- **Character:** Native の HUD では常時表示する資源を通貨 1 種に絞り、星屑・結晶のかけらは「かばん」や合成・育成の文脈で確認する。Web は従来どおり通貨・星屑・結晶のかけらを並べられる。
- **Structure:** 18〜20px のグリフ枠と数値を横並びにし、桁揃えの等幅数字を使う。通貨は Sunlit Cream の面と Sunlit Gold の縁で強調し、Native では「かばん」へ移動できる行き先として右端にシェブロンを添える。
- **Behavior:** 読み上げでは「ラベル + 数値」を 1 つのまとまりとして扱い、タップできる通貨チップはボタンとして読み上げる。装飾のグリフは読み上げから外す。

### Segmented Control
- **Style:** Foam White の外枠に 4px の内側余白、14px の角丸のボタンを並べる。非選択は透明の面と Slate Blue の文字。
- **State:** 選択中は Sky Mist の面、Aqua Line の縁、Harbor Blue の太字。ホバーで文字を Harbor Blue に寄せる。

## Do's and Don'ts

### Do:
- **Do** 色・余白・角丸・文字・影は `@tasmate/design-tokens` の共有トークンから選び、Web と Native で同じ意味に使う。文字サイズは `typography` のロールを指定し、12px 未満を使わない。
- **Do** 情報の面は Cloud White と Foam White、文字は Midnight Ink を基本にし、空色は光の方向を示すために使う。
- **Do** 主要アクションとご褒美だけにグローを使い、通常のカードには淡い Soft か Card の影に留める。
- **Do** 押せるものは 44px 以上のタッチ領域を確保し、フォーカスを 2px の Sky Current アウトラインで示す。
- **Do** ボタン・バッジ・ラベルは 600〜900 の太字、本文は 400 で強弱をつけ、数字は等幅数字で揃える。
- **Do** モーションを減らす設定（`prefers-reduced-motion` や OS のアニメーション無効化）では、移動・拡大を止めて即時またはクロスフェードに切り替える。3D拠点では揺れ・回転・点滅を止め、静的発光と選択状態を保つ。
- **Do** 到着のイージングは減速カーブを使い、`@tasmate/design-tokens` の `easing.smooth` / `--ease-smooth` と `easing.pop` / `--ease-pop`（Nativeは同じ制御点の `easingBezier.pop`）を共有する。ポップにオーバーシュートするバウンド曲線は使わない。
- **Do** Native は OS の文字サイズ拡大（Font Scale / Dynamic Type）に追従し、拡大時も主要な文字情報を省略・切り詰めない。見出し・バッジ・日付チップ・並列カードは折り返すか縦積みにし、固定枠に収まる装飾グリフだけを `maxFontSizeMultiplier` で抑制する。拡大判定は `apps/mobile/src/theme/largeText.ts` のしきい値（1.3）を共有する。

### Don't:
- **Don't** 灰色の管理画面、密な表、重い枠線、ゲーム性のないダッシュボードのような無機質な業務システム感を持ち込まない。
- **Don't** HUD・常設サイドバー・モーダルシート以外の面に半透明の面を使わない。HUD や常設サイドバーなど常時表示される面でも、背景ぼかし（`backdrop-filter`）は使わない。
- **Don't** 画面コードに生の HEX 値や場当たりの余白・角丸・文字サイズを増やさない。既存トークンにない値が必要なら、共有トークンへ追加してから使う。
- **Don't** 黒に近い重い影、金属的なベベル、暗く重厚なファンタジー風の装飾を使わない。
- **Don't** 彩度の高い色を広い背景に塗らない。Sky Current・Twilight Violet・Sunlit Gold はアクセントと状態表示に限定する。
- **Don't** ゲームの装飾やアニメーションのために、タスク名・残り時間・開始操作の読みやすさを損なわない。
- **Don't** 意味のあるテキストに `numberOfLines`、`allowFontScaling={false}`、`maxFontSizeMultiplier` を適用しない。文字拡大時に主要情報を固定高・`overflow: hidden`・1行省略で切らない。
