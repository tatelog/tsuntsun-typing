# つんつんタイピング

とりに ごはんを あげながら おぼえる、こども向けのタイピング練習ゲームです。ブラウザで開くだけで遊べます。

- **ひよこ**（はじめて）… キーボードの配列と手の絵で、どの指でどこを押すかを1文字ずつ案内。12ステップ
  - 声は設定で「なきごえ」（最初の設定）と「おしゃべり」を切り替えられます
- 文字は設定で「ひらがな」「ふりがな」（漢字＋ふりがな、最初の設定）「漢字」から選べます
- **キンカチョウ**（やさしい）… 30秒、短いことば
- **セキセイインコ**（ふつう）… 30秒、少し長いことば
- **ニワトリ**（むずかしい）… 30秒、文章

正しく打つと餌が増えて鳥が食べ、単語が終わると喜びます。間違えると突かれます。食べた数が増えると仲間の鳥が飛んできて、最大5羽になります（スマホは3羽）。
ローマ字のお手本はヘボン式（`shi` `chi` `tsu` `fu` `ji`）です。`si` `ti` `tu` などの打ち方でも正解になります。

PC・タブレット・スマホ対応。一度開けばオフラインでも動きます。記録は端末のブラウザの中だけに保存され、外部には送信しません。

## しくみ

- 鳥は three.js で描画。体の形から羽を1枚ずつ生やし、骨格で動かしています（`source/src/species.js` `bird.js` `actor.js`）
- 背景は Blender（Cycles）でレンダリング（`source/bg.py`）。ゲームのカメラと同じ画角で撮り、影だけリアルタイムで重ねています
- 効果音と音楽は WebAudio でその場で合成。鳴き声は実際の録音（セキセイインコのみ合成）。`source/voices.py` で切り出し

## なおすとき

```
cd source
npm install
node build.mjs      # source/dist/site に公開用一式ができる
```

出題することばは `source/src/words.js` にあります。

## 使用しているもの

three.js（MIT）、Zen Maru Gothic・Dela Gothic One（SIL Open Font License 1.1）

鳴き声の録音：

- キンカチョウ … [AVN](https://github.com/theresekoch/avn) のサンプル録音（MIT、© 2025 Therese Koch）
- ニワトリ … Freesound の cocoricosound「Cock-a-doodle-doo」（208021）、eksaa「Polish hen cackling.wav」（232495）、いずれもCC0
- ひよこ … Freesound の Barbamiz「Rooster and chicks.mp3」（116135）、CC0
- ひよこモードの読み上げ … [chibi-tts](https://github.com/simulacra-inc/chibi-tts)（声：mio、Apache-2.0）で生成。モデルは [chibi-tts-mimi](https://github.com/imaminet/chibi-tts-mimi) の同梱版を使用
- Freesound の3点は [ESC-50](https://github.com/karolpiczak/ESC-50) 収録の切り出しを使用
