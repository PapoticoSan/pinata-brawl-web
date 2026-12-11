'use strict';
/* =====================================================================
   PIÑATA BRAWL · i18n.js — Idiomas: Español (original), English, 日本語.
   Los textos del juego están escritos en español; aquí se traducen al vuelo:
   - en la página (cada texto que aparece se traduce solo),
   - en el lienzo del combate (strokeText pasa por tr()).
   En japonés los nombres de personajes y movimientos van en katakana.
   ===================================================================== */
const LANGS = [
  { id: 'es', name: 'ESPAÑOL' },
  { id: 'en', name: 'ENGLISH' },
  { id: 'ja', name: '日本語' },
];
// [español, inglés, japonés]
const T_ROWS = [
  ["GRABACIÓN", "RECORDING", "録画"],
  ["BORRAR GRABACIONES", "CLEAR RECORDINGS", "録画を消去"],
  ["NO DISPONIBLE EN TRIALS", "NOT AVAILABLE IN TRIALS", "トライアルでは使用不可"],
  ["VACÍO", "EMPTY", "空"],
  ["Los slots marcados con SÍ se reproducen uno tras otro al azar, en bucle.", "Slots set to YES play one after another at random, looping.", "「はい」のスロットをランダムに順番再生（ループ）。"],
  ["Tras la cuenta atrás controlas al muñeco con tus controles (hasta 10 s). Pulsa PAUSA para terminar y guardar en este slot.", "After the countdown you control the dummy (up to 10 s). Press PAUSE to finish and save to this slot.", "カウント後ダミーを操作（最大10秒）。ポーズで終了しこのスロットに保存。"],
  ["MÚSICA BAJO VOCES", "MUSIC UNDER VOICES", "ボイス中のBGM"], ["NO BAJA", "NO DUCKING", "下げない"], ["Cuánto baja la música mientras suenan golpes, voces y frases de las piñatas. NO BAJA: la música no cambia.", "How much the music lowers while hits, voices and piñata lines play. NO DUCKING: music stays the same.", "打撃音やボイスの間にBGMをどれだけ下げるか。下げない：BGMはそのまま。"],
  ["SALIR", "EXIT", "終了"], ["PRÁCTICA", "PRACTICE", "練習"], ["CONTROLES", "CONTROLS", "操作"],
  ["ENTRENAMIENTO LIBRE", "FREE TRAINING", "フリートレーニング"],
  ["TRIALS", "TRIALS", "トライアル"],
  ["Entrenamiento libre, trials de cada piñata y práctica de Fiestality.", "Free training, piñata trials and Fiestality practice.", "フリートレーニング、キャラ別トライアル、フィエスタリティ練習。"],
  ["Muñeco configurable, grabación de acciones, cambio de escenario, cajas de colisión, historial de entradas y frame data.", "Configurable dummy, action recording, stage select, hitboxes, input history and frame data.", "設定可能なダミー、行動の録画、ステージ変更、当たり判定、入力履歴、フレームデータ。"],
  ["Retos de cada piñata: de los golpes básicos y especiales hasta combos completos.", "Challenges for each fighter: from basic attacks and specials up to full combos.", "各キャラの課題：基本技・必殺技からフルコンボまで。"],
  ["ESCENARIO", "STAGE", "ステージ"],
  ["←/→ elige el escenario. Cambia al salir de la pausa.", "←/→ picks the stage. It changes when you leave the pause.", "←/→でステージを選択。ポーズ解除時に変更。"],
  ["GRABAR MUÑECO", "RECORD DUMMY", "ダミー録画"],
  ["Tras la cuenta atrás controlas al muñeco con tus controles (hasta 10 s). Pulsa PAUSA para terminar.", "After the countdown you control the dummy with your controls (up to 10 s). Press PAUSE to finish.", "カウント後、自分の操作でダミーを動かせます（最大10秒）。ポーズで終了。"],
  ["REPRODUCIR GRABACIÓN", "PLAY RECORDING", "録画を再生"],
  ["SIN GRABACIÓN", "NO RECORDING", "録画なし"],
  ["EN BUCLE", "LOOPING", "ループ"],
  ["APAGADA", "OFF", "オフ"],
  ["▶ REPRODUCIENDO GRABACIÓN", "▶ PLAYING RECORDING", "▶ 録画再生中"],
  ["● REC", "● REC", "● 録画"],
  ["SUGAR COUNTER", "SUGAR COUNTER", "シュガーカウンター"],
  ["SIEMPRE", "ALWAYS", "常に"],
  ["NORMAL", "NORMAL", "ノーマル"],
  ["SIEMPRE: cada golpe al muñeco es SUGAR COUNTER (cámara cerca y cámara lenta). NORMAL: solo al golpear su arranque o castigar un golpe fallado.", "ALWAYS: every first hit on the dummy is a SUGAR COUNTER (close camera and slow motion). NORMAL: only when hitting its startup or punishing a whiff.", "常に：ダミーへの初撃が全てシュガーカウンター（寄りとスロー）。ノーマル：技の出始めを潰すか空振りを確定反撃した時のみ。"],
  ["SUGAR COUNTER!", "SUGAR COUNTER!", "シュガーカウンター！"],
  ["CROSS-UP!", "CROSS-UP!", "めくり！"],
  ["SIGUIENTE TRIAL", "NEXT TRIAL", "次のトライアル"],
  ["TRIAL ANTERIOR", "PREVIOUS TRIAL", "前のトライアル"],
  ["¡LOGRADO!", "CLEARED!", "クリア！"],
  ["Combo especial (target)", "Target combo", "ターゲットコンボ"],
  ["Combo básico", "Basic combo", "基本コンボ"],
  ["Combo con especial", "Combo into special", "必殺技コンボ"],
  ["Combo con súper", "Combo into super", "スーパーコンボ"],
  ["Combo maestro", "Master combo", "マスターコンボ"],
  ["ENTRENAMIENTO · ESC pausa y ajustes · R reinicia posición", "TRAINING · ESC pause & settings · R resets position", "トレーニング · ESC ポーズと設定 · R 位置リセット"],
  ["ENTRENAMIENTO", "TRAINING", "トレーニング"],
  // ---- nombres (katakana en japonés) ----
  ['GRÁFICOS', 'GRAPHICS', 'グラフィック'], ['32 BITS HD', '32-BIT HD', '32ビットHD'], ['32 BITS RETRO', '32-BIT RETRO', '32ビット・レトロ'], ['ALTA DEFINICIÓN', 'HIGH DEFINITION', '高解像度'], ['32 BITS HD: estilo de píxel con más resolución · 32 BITS RETRO: píxel grueso clásico · ALTA DEFINICIÓN: dibujo original sin pixelar.', '32-BIT HD: pixel style at higher resolution · 32-BIT RETRO: classic chunky pixels · HIGH DEFINITION: original art without pixelation.', '32ビットHD：高解像度のドット絵 · 32ビット・レトロ：粗いドット · 高解像度：ドット化なしの原画。'],
  ['MINTY', 'MINTY', 'ミンティ'], ['Estándar', 'Standard', 'スタンダード'], ['Rushdown', 'Rushdown', 'ラッシュダウン'], ['Tricky', 'Tricky', 'トリッキー'], ['Zoner', 'Zoner', 'ゾーナー'], ['Brawler / Grappler', 'Brawler / Grappler', 'ブローラー／投げキャラ'], ['ESTÁNDAR', 'STANDARD', 'スタンダード'], ['PRÁCTICA FIESTALITY', 'FIESTALITY PRACTICE', 'フィエスタリティ練習'], ['REINTENTAR', 'RETRY', 'リトライ'], ['CAMBIAR PIÑATAS', 'CHANGE FIGHTERS', 'キャラ変更'], ['Repite la FIESTALITY con los mismos luchadores.', 'Repeat the FIESTALITY with the same fighters.', '同じキャラでフィエスタリティをもう一度。'], ['El rival empieza aturdido en DALE DALE DALE: practica el remate (↓ ↓ ↓) de cada piñata una y otra vez.', 'The opponent starts dazed in DALE DALE DALE: practice each fighter\'s finisher (↓ ↓ ↓) over and over.', '相手はDALE DALE DALEで気絶状態から開始。各キャラのとどめ（↓↓↓）を何度でも練習。'], ['GRENADE TOSS', 'GRENADE TOSS', 'グレネードトス'], ['BACKSTEP SHOT', 'BACKSTEP SHOT', 'バックステップショット'], ['GUNSLINGER STANCE', 'GUNSLINGER STANCE', 'ガンスリンガー構え'], ['STANCE SHOT', 'STANCE SHOT', '構え撃ち'], ['PHANTOM ARRAY', 'PHANTOM ARRAY', 'ファントムアレイ'], ['Invoca un fantasma detrás de él durante 10 s que repite todo lo que hace: se mueve con él y duplica cada disparo y granada. Recupera más rápido, levanta más en el aire y sus balas ganan a cualquier proyectil. 1 nivel.', 'Summons a phantom behind him for 10 s that copies everything he does: it moves with him and doubles every shot and grenade. Faster recovery, higher juggles, and his bullets beat any projectile. 1 level.', '10秒間、背後に幻影を呼ぶ。動きも射撃も手榴弾もすべて再現。硬直減少・浮かせ強化・弾が全ての飛び道具に勝つ。1ゲージ。'], ['Duelo: recarga todo el revólver y dispara 6 balas invisibles seguidas (no gasta balas). 1 nivel.', 'Duel: fully reloads the revolver and fires 6 invisible bullets in a row (uses no ammo). 1 level.', '決闘：リボルバーを全弾装填し、見えない弾を6連射（弾を消費しない）。1ゲージ。'], ['RELOAD', 'RELOAD', 'リロード'], ['SIN BALAS', 'OUT OF AMMO', '弾切れ'], ['SKY SHOT', 'SKY SHOT', 'スカイショット'], ['GRENADE DROP', 'GRENADE DROP', 'グレネードドロップ'], ['GRENADE ROLL', 'GRENADE ROLL', 'グレネードロール'], ['QUICK DRAW', 'QUICK DRAW', 'クイックドロー'], ['KNEE SHOT', 'KNEE SHOT', 'ニーショット'], ['HIGH NOON', 'HIGH NOON', 'ハイヌーン'], ['DEAD EYE', 'DEAD EYE', 'デッドアイ'], ['LAST BULLET', 'LAST BULLET', 'ラストバレット'], ['Duelo: 6 balas invisibles seguidas, solo se ven los impactos. 1 nivel.', 'Duel: 6 invisible bullets in a row, you only see the impacts. 1 level.', '決闘：見えない弾を6連射、着弾だけが見える。1ゲージ。'], ['Vacía los dos revólveres: 12 disparos rapidísimos de frente. 1 nivel.', 'Empties both revolvers: 12 lightning-fast shots straight ahead. 1 level.', '2丁の拳銃を撃ち尽くす：正面へ12連射。1ゲージ。'], ['Un solo disparo certero que atraviesa la pantalla y derriba. 1 nivel.', 'A single precise shot that crosses the screen and knocks down. 1 level.', '画面を貫く一発必中の弾、ダウンを奪う。1ゲージ。'], ['COLOR J1', 'P1 COLOR', '1Pカラー'], ['COLOR MUÑECO', 'DUMMY COLOR', 'ダミーカラー'], ['TIPO DE CONTROL MUÑECO', 'DUMMY CONTROL TYPE', 'ダミー操作タイプ'], ['ORIGINAL', 'ORIGINAL', 'オリジナル'], ['SELECCIONAR PIÑATAS', 'PIÑATA SELECT', 'キャラクター選択'], ['MEDIDOR DE FRAME DATA', 'FRAME DATA METER', 'フレームデータ表示'], ['Vuelve a la selección para cambiar de piñata, muñeco o color.', 'Return to piñata select to change fighter, dummy, color or controls.', 'キャラ・ダミー・カラー・操作を変更します。'], ['Muestra inicio, activos, recuperación, daño y ventaja del último golpe.', 'Shows startup, active, recovery, damage and advantage of the last hit.', '直前の技の発生・持続・硬直・ダメージ・有利を表示。'], ['BERSERK SWIPES', 'BERSERK SWIPES', 'バーサークスワイプ'], ['TORNADO CLAW', 'TORNADO CLAW', 'トルネードクロー'], ['VALIANT LEAP', 'VALIANT LEAP', 'ヴァリアントリープ'], ['DRILL CLAW', 'DRILL CLAW', 'ドリルクロー'], ['MOON MASK DIVE', 'MOON MASK DIVE', 'ムーンマスクダイブ'], ['DISC GUIDANCE', 'DISC GUIDANCE', 'ディスクガイダンス'], ['BERSERKER FRENZY', 'BERSERKER FRENZY', 'バーサーカーフレンジー'], ['FATAL TORNADO', 'FATAL TORNADO', 'フェイタルトルネード'], ['CEREMONY OF SUGAR', 'CEREMONY OF SUGAR', 'シュガーセレモニー'], ['Se lanza contra el rival con una tormenta de 10 zarpazos. 1 nivel.', 'Lunges at the opponent with a storm of 10 claw strikes. 1 level.', '10連続の爪で相手に飛びかかる。1ゲージ。'], ['Tornado de garras que sube girando con 8 golpes. Invencible al inicio. 1 nivel.', 'A claw tornado that spins upward for 8 hits. Invincible on startup. 1 level.', '回転しながら上昇する爪の竜巻、8ヒット。出だし無敵。1ゲージ。'], ['Agarre ritual: atrapa al rival y lo golpea sin parar antes de estamparlo. No se puede bloquear. 1 nivel.', 'Ritual grab: catches the opponent, pummels them nonstop, then slams them. Unblockable. 1 level.', '儀式の投げ：相手を捕まえ連打し、叩きつける。ガード不能。1ゲージ。'], ['MINT FOXFIRE', 'MINT FOXFIRE', 'ミント狐火'], ['KITSUNE FLIP', 'KITSUNE FLIP', 'キツネフリップ'], ['BRAID LASH', 'BRAID LASH', 'ブレイドラッシュ'], ['NINE TAILS', 'NINE TAILS', '九尾'], ['KITSUNE RUSH', 'KITSUNE RUSH', 'キツネラッシュ'], ['MINT CYCLONE', 'MINT CYCLONE', 'ミントサイクロン'], ['FOX CLAWS', 'FOX CLAWS', 'フォックスクロー'], ['BRAID WHIP', 'BRAID WHIP', 'ブレイドウィップ'], ['Kung-fu', 'Kung fu', 'カンフー'],
  ['Artista marcial con máscara kitsune: zarpazos rápidos, la trenza de papel como látigo y fuego zorro de menta.', 'Kitsune-masked martial artist: quick claws, a paper braid used as a whip and mint foxfire.', '狐面の武術家。素早い爪、紙の三つ編みの鞭、ミントの狐火。'],
  ['Detrás de la máscara solo hay una sonrisa… y tu derrota.', 'Behind the mask there is only a smile… and your defeat.', '面の下にあるのは笑顔…そしてお前の敗北だ。'],
  ['Minty guarda el santuario de los zorros de menta. Dicen que el Golden Candy fue robado de su altar, y viene a recuperarlo.', 'Minty guards the shrine of the mint foxes. They say the Golden Candy was stolen from its altar, and Minty has come to take it back.', 'ミンティはミント狐の社の守り手。黄金のキャンディが祭壇から盗まれたと聞き、取り戻しに来た。'],
  ['Minty devuelve el Golden Candy al santuario. Por primera vez se quita la máscara… y debajo hay otra máscara, igual de sonriente.', 'Minty returns the Golden Candy to the shrine. For the first time the mask comes off… revealing another mask, smiling just the same.', 'ミンティは黄金のキャンディを社に返す。初めて面を外すと…その下にも同じ笑顔の面があった。'],
  ['Nueve llamas de fuego zorro de menta salen disparadas una tras otra. 1 nivel.', 'Nine mint foxfire flames fly out one after another. 1 level.', 'ミントの狐火を9連発。1ゲージ。'],
  ['Cruza la pantalla con una ráfaga de 7 zarpazos y remata con la trenza. 1 nivel.', 'Dashes across the screen with 7 claw strikes and finishes with the braid. 1 level.', '7連続の爪で画面を横切り、三つ編みで締める。1ゲージ。'],
  ['Gira con la trenza extendida como un tornado de papel: 8 golpes que atrapan a quien esté cerca. 1 nivel.', 'Spins with the braid extended like a paper tornado: 8 hits that catch anyone nearby. 1 level.', '三つ編みを伸ばして紙の竜巻のように回転。8ヒット。1ゲージ。'],
  ['LLAMATO', 'LLAMATO', 'ラマト'], ['YOGETTA', 'YOGETTA', 'ヨゲッタ'], ['GATOR-8', 'GATOR-8', 'ゲーター8'], ['LAKA LAKA', 'LAKA LAKA', 'ラカラカ'], ['KARAMERU', 'KARAMERU', 'カラメル'], ['NINJA', 'NINJA', 'ニンジャ'],
  ['CANDY SHURIKEN', 'CANDY SHURIKEN', 'キャンディ手裏剣'], ['KATANA RISING', 'KATANA RISING', 'カタナライジング'], ['SHADOW STEP', 'SHADOW STEP', 'シャドウステップ'], ['KAGE BUNSHIN', 'KAGE BUNSHIN', 'カゲブンシン'], ['SHURIKEN STORM', 'SHURIKEN STORM', 'シュリケンストーム'], ['CANDY LOTUS', 'CANDY LOTUS', 'キャンディロータス'], ['TWIN SLASH', 'TWIN SLASH', 'ツインスラッシュ'], ['IAIGIRI', 'IAIGIRI', 'イアイギリ'],
  ['CROSS-UP!', 'CROSS-UP!', 'めくり！'], ['¡RAGE!', 'RAGE!', 'レイジ！'], ['¡INSULIN!', 'INSULIN!', 'インスリン！'], ['SUGAR GUARD!', 'SUGAR GUARD!', 'シュガーガード！'], ['SUPER ARMOR', 'SUPER ARMOR', 'スーパーアーマー'],
  ['HISTORIA', 'STORY', 'ストーリー'], ['GALERÍA', 'GALLERY', 'ギャラリー'], ['SUPERVIVENCIA', 'SURVIVAL', 'サバイバル'], ['NUEVA PARTIDA', 'NEW GAME', 'ニューゲーム'], ['CAPÍTULOS', 'CHAPTERS', 'チャプター'], ['LOCAL', 'LOCAL', 'ローカル'], ['GUÍA', 'GUIDE', 'ガイド'],
  ['Arcade, modo supervivencia y minijuegos.', 'Arcade, survival mode and mini games.', 'アーケード、サバイバル、ミニゲーム。'],
  ['El modo historia de Piñata Brawl.', 'The Piñata Brawl story mode.', 'ピニャータ・ブロウルのストーリーモード。'],
  ['Combate local (otro jugador o la CPU) u online.', 'Local battles (another player or the CPU) or online.', 'ローカル対戦（プレイヤーまたはCPU）またはオンライン。'],
  ['Práctica libre, trials, práctica de Fiestality, tutorial y guía.', 'Free practice, trials, Fiestality practice, tutorial and guide.', 'フリー練習、トライアル、フィエスタリティ練習、チュートリアル、ガイド。'],
  ['Arte, piñatas y extras del juego.', 'Art, piñatas and extras.', 'アート、キャラクター、おまけ。'],
  ['PERSONAJES', 'CHARACTERS', 'キャラクター'], ['RETRATOS', 'PORTRAITS', 'ポートレート'], ['ESCENARIOS', 'STAGES', 'ステージ'], ['RANGOS ONLINE', 'ONLINE RANKS', 'オンラインランク'], ['RANGOS', 'RANKS', 'ランク'], ['TARJETA DE JUGADOR', 'PLAYER CARD', 'プレイヤーカード'], ['BARRA DE VIDA', 'HEALTH BAR', '体力ゲージ'], ['BARRA DE SÚPER', 'SUPER BAR', 'スーパーゲージ'], ['NÚMEROS', 'NUMBERS', '数字'], ['← → PASAR · ATRÁS PARA SALIR', '← → BROWSE · BACK TO EXIT', '← → めくる · 戻るで終了'],
  ['Las piñatas de Piñata Brawl, como aparecen en la selección de personaje.', 'The Piñata Brawl piñatas, as they appear on character select.', 'キャラクター選択画面のピニャータたち。'],
  ['Retratos de la barra de vida y de los súpers de cada piñata.', 'Health bar and super portraits for every piñata.', '各ピニャータの体力ゲージとスーパーのポートレート。'],
  ['Los escenarios donde se pelea.', 'The stages where the fights happen.', 'バトルのステージ。'],
  ['Emblemas, nombres y tarjetas de los rangos del modo online.', 'Emblems, names and cards of the online ranks.', 'オンラインランクのエンブレム、名前、カード。'],
  ['Barras de vida, barras de súper y letreros de la pelea.', 'Health bars, super bars and fight banners.', '体力ゲージ、スーパーゲージ、バトルの看板。'],
  ['Retrato de la barra de vida.', 'Health bar portrait.', '体力ゲージのポートレート。'], ['Retrato del súper (corte en pantalla).', 'Super portrait (cut-in).', 'スーパーのカットイン。'],
  ['Los cinco rangos del modo online, de menor a mayor.', 'The five online ranks, lowest to highest.', 'オンラインの5つのランク（低い順）。'],
  ['Pelea contra rivales sin fin con una sola barra de vida. (Próximamente)', 'Fight endless rivals with a single life bar. (Coming soon)', '体力ゲージ1本で終わりなき敵と戦う。（近日公開）'],
  ['Empieza la historia desde el principio. (Próximamente)', 'Start the story from the beginning. (Coming soon)', '最初からストーリーを始める。（近日公開）'],
  ['Vuelve a jugar cualquier capítulo que ya hayas superado. (Próximamente)', 'Replay any chapter you have already cleared. (Coming soon)', 'クリアした章を再プレイ。（近日公開）'],
  ['En el mismo equipo: J1 contra J2, contra la CPU o CPU contra CPU.', 'On the same device: P1 vs P2, vs the CPU or CPU vs CPU.', '同じ端末で：1P対2P、CPU対戦、CPU同士。'],
  ['Explicación de los sistemas del juego: parry, súper, Fiestality y más. (Próximamente)', 'How the game systems work: parry, super, Fiestality and more. (Coming soon)', 'パリィ、スーパー、フィエスタリティなどの解説。（近日公開）'],
  ['Completa el inicio de sesión en la ventana de Steam.', 'Finish signing in on the Steam window.', 'Steamのウィンドウでサインインしてください。'], ['NO SE PUDO INICIAR SESIÓN CON STEAM', 'COULD NOT SIGN IN WITH STEAM', 'Steamでサインインできませんでした'],
  ['INICIAR CON GOOGLE', 'SIGN IN WITH GOOGLE', 'Googleでサインイン'], ['CONECTANDO AL SERVIDOR…', 'CONNECTING TO SERVER…', 'サーバーに接続中…'], ['SIN CONEXIÓN', 'NO CONNECTION', '接続できません'], ['CANCELAR', 'CANCEL', 'キャンセル'],
  ['No se pudo conectar con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.', 'Could not connect to the server. Check your internet connection and try again.', 'サーバーに接続できませんでした。インターネット接続を確認して、もう一度お試しください。'],
  ['PIÑATA RANKED', 'RANKED PIÑATA', 'ランク使用キャラ'], ['REPETICIONES DE EJEMPLO', 'SAMPLE REPLAYS', 'リプレイ例'], ['VICTORIA', 'VICTORY', '勝利'], ['DERROTA', 'DEFEAT', '敗北'], ['HOY', 'TODAY', '今日'], ['AYER', 'YESTERDAY', '昨日'], ['SELECCIONAR PIÑATA', 'SELECT PIÑATA', 'ピニャータ選択'], ['VER REPETICIONES', 'WATCH REPLAYS', 'リプレイを見る'], ['CAMBIAR PIÑATA', 'CHANGE PIÑATA', 'ピニャータ変更'], ['SELECCIONA TU PERSONAJE', 'SELECT YOUR CHARACTER', 'キャラクターを選択'], ['ATRÁS', 'BACK', '戻る'], ['ACEPTAR', 'OK', '決定'], ['CALIDAD', 'QUALITY', '画質'], ['FPS DE DIBUJO', 'DRAW FPS', '描画FPS'],
  ['ALTA', 'HIGH', '高'], ['MEDIA', 'MEDIUM', '中'], ['BAJA', 'LOW', '低'], ['PERSONALIZADA', 'CUSTOM', 'カスタム'],
  ['AUTO: empieza en alta y baja sola si el equipo no llega a 60 FPS (ideal en teléfono) · ALTA · MEDIA · BAJA: para teléfonos lentos.', 'AUTO: starts high and lowers itself if the device can\'t hold 60 FPS (ideal on phones) · HIGH · MEDIUM · LOW: for slow phones.', 'AUTO：高画質で始まり、60FPSを保てないと自動で下げます（スマホ向け）· 高 · 中 · 低：遅いスマホ向け。'],
  ['Cuántas veces por segundo se dibuja la pelea. 30 ahorra batería y ayuda a teléfonos lentos; el juego sigue corriendo a 60.', 'How many times per second the fight is drawn. 30 saves battery and helps slow phones; the game still runs at 60.', '対戦を1秒に何回描画するか。30はバッテリーを節約し遅いスマホを助けます。ゲーム自体は60で動きます。'],
  ['KUNAI DIVE (en el aire)', 'KUNAI DIVE (in the air)', 'クナイダイブ（空中）'], ['Remate KAGE BUNSHIN → CANDY LOTUS (con el clon, sin barra)', 'KAGE BUNSHIN → CANDY LOTUS finisher (with the clone, no meter)', '影分身→キャンディロータス（分身中、ゲージ不要）'],
  ['SUGAR PARRY (toca adelante justo antes del golpe; también en el aire)', 'SUGAR PARRY (tap forward right before the hit; also in the air)', 'シュガーパリィ（攻撃直前に前入力・空中でも可）'],
  ['SUGAR GUARD (parry bajo, toca justo antes del golpe)', 'SUGAR GUARD (low parry, tap right before the hit)', 'シュガーガード（下段ブロッキング、攻撃直前に入力）'],
  ['VIDA J1', 'P1 HEALTH', '1P 体力'], ['VIDA MUÑECO', 'DUMMY HEALTH', 'ダミー 体力'], ['BARRA SÚPER J1', 'P1 SUPER BAR', '1P スーパーゲージ'], ['BARRA SÚPER MUÑECO', 'DUMMY SUPER BAR', 'ダミー スーパーゲージ'],
  ['←/→ cambia la vida en pasos de 5 %. Con 35 % o menos se activa INSULIN. Al terminar cada combo se rellena hasta este valor.', '←/→ changes health in 5 % steps. At 35 % or less INSULIN activates. It refills to this value after each combo.', '←/→で体力を5%ずつ変更。35%以下でINSULIN発動。コンボ後この値まで回復。'],
  ['←/→ cambia la barra de súper en medios niveles (desactiva ENERGÍA INFINITA). Se rellena hasta este valor tras cada combo.', '←/→ changes the super bar in half levels (turns off INFINITE ENERGY). It refills to this value after each combo.', '←/→でゲージを半本ずつ変更（無限ゲージはオフ）。コンボ後この値まで回復。'],['KAWARIMI!', 'KAWARIMI!', '変わり身！'], ['ALPHA COUNTER!', 'ALPHA COUNTER!', 'アルファカウンター！'], ['Alpha Counter (al bloquear, 1 nivel)', 'Alpha Counter (while blocking, 1 level)', 'アルファカウンター（ガード中、ゲージ1本）'], ['Correr', 'Run', 'ダッシュ走り'], ['Remolino de katana', 'Katana whirlwind', '回転斬り'],
  ['GIANT SHURIKEN', 'GIANT SHURIKEN', 'ジャイアントシュリケン'], ['Agarre (hacia atrás: lanza atrás)', 'Throw (hold back: throws backward)', '投げ（後ろ入れで後ろ投げ）'], ['Especial EX (½ barra, más daño e invencible al inicio)', 'EX special (½ bar, more damage, invincible startup)', 'EX必殺技（ゲージ半分・威力アップ・出だし無敵）'], ['Agarre aéreo (en el aire)', 'Air throw (in the air)', '空中投げ'], ['Invoca un clon marioneta detrás del rival durante 10 segundos: repite cada golpe que haga Karameru. 1 nivel.', 'Summons a puppet clone behind the opponent for 10 seconds: it copies every attack Karameru makes. 1 level.', '10秒間、相手の背後に分身を呼ぶ。カラメルの攻撃をすべて真似する。1ゲージ。'], ['SHURIKEN BARRAGE', 'SHURIKEN BARRAGE', 'シュリケンバラージ'],
  ['Lanza un shuriken de caramelo gigante que golpea varias veces al atravesar al rival. También en el aire (baja en diagonal). 1 nivel.', 'Throws a giant candy shuriken that hits several times as it passes through. Also in the air (flies diagonally down). 1 level.', '巨大なキャンディ手裏剣を投げ、貫通しながら何度もヒット。空中でも使える（斜め下へ）。ゲージ1本。'], ['Ráfaga de shurikens frontales a toda velocidad. 1 nivel.', 'A full-speed barrage of shuriken straight ahead. 1 level.', '正面へ手裏剣を高速連射。ゲージ1本。'], ['KAWARIMI', 'KAWARIMI', 'カワリミ'], ['SÚPERS (1 NIVEL C/U)', 'SUPERS (1 LEVEL EACH)', 'スーパー（各ゲージ1本）'],
  ['Crea un clon detrás del rival que repite cada golpe de Karameru, como una marioneta. 1 nivel.', 'Creates a clone behind the rival that copies every Karameru attack, like a puppet. 1 level.', '相手の背後に分身を作り、カラメルの攻撃を操り人形のように真似させる。ゲージ1本。'],
  ['Salta y lanza una lluvia de shurikens de dulce desde el aire. 1 nivel.', 'Jumps and throws a rain of candy shuriken from the air. 1 level.', '跳び上がり、空からキャンディ手裏剣の雨を降らせる。ゲージ1本。'],
  ['Corre hacia el rival, lo sube por los aires y lo estampa girando contra el suelo. 1 nivel.', 'Dashes at the rival, carries them into the sky and spins them down into the ground. 1 level.', '相手に駆け寄り、空高く打ち上げて回転しながら地面に叩きつける。ゲージ1本。'], ['Cross-up (saltar por encima)', 'Cross-up (jump over)', 'めくり（飛び越え）'], ['Pegarse a la pared / salto de pared', 'Wall cling / wall jump', '壁張り付き / 三角飛び'],
  ['Tajo medio', 'Medium slash', '中斬り'], ['Katana descendente', 'Overhead katana', '唐竹割り'], ['Katana giratoria', 'Spinning katana', '回転斬り'], ['Tajo bajo', 'Low slash', '下段斬り'], ['Barrida de katana', 'Katana sweep', '足払い斬り'], ['Katana antiaérea', 'Anti-air katana', '対空斬り'], ['Katana aérea', 'Air katana', '空中斬り'], ['Corte aéreo', 'Air cut', '空中切り'], ['Agarre ninja', 'Ninja throw', '忍者投げ'],
  ['Crea un clon de sí mismo que cruza la pantalla dando espadazos. 1 nivel.', 'Creates a clone of himself that crosses the screen slashing. 1 level.', '分身を作り、画面を横切りながら斬りつける。ゲージ1本。'],
  ['Salta y lanza una lluvia de shurikens de dulce desde el aire. 2 niveles.', 'Jumps and throws a rain of candy shuriken from the air. 2 levels.', '跳び上がり、空からキャンディ手裏剣の雨を降らせる。ゲージ2本。'],
  ['Corre hacia el rival, lo sube por los aires y lo estampa girando contra el suelo. 3 niveles.', 'Dashes at the rival, carries them into the sky and spins them down into the ground. 3 levels.', '相手に駆け寄り、空高く打ち上げて回転しながら地面に叩きつける。ゲージ3本。'],
  ['Ninja de caramelo: espadazos de largo alcance, shurikens de dulce y se pega a las paredes para atacar desde arriba.', 'Candy ninja: long-range sword slashes, candy shuriken, and clings to walls to attack from above.', 'キャンディ忍者：リーチの長い斬撃、キャンディ手裏剣、壁に張り付いて上から攻める。'],
  ['Karameru, último ninja del clan Kashi (菓子), busca el Golden Candy para devolverle el dulce a su aldea.', 'Karameru, last ninja of the Kashi (菓子) clan, seeks the Golden Candy to bring sweetness back to his village.', '菓子一族最後の忍者カラメルは、村に甘さを取り戻すためゴールデンキャンディを求める。'],
  ['Karameru deja el Golden Candy en el altar de su aldea y desaparece en una nube de azúcar glas. Solo queda una nota: "Gracias por la fiesta."', 'Karameru leaves the Golden Candy on his village altar and vanishes in a cloud of powdered sugar. Only a note remains: "Thanks for the party."', 'カラメルは村の祭壇にゴールデンキャンディを置き、粉砂糖の煙と共に消えた。残されたのは一枚の手紙。「パーティーをありがとう」'],
  ['PIÑATA BRAWL', 'PIÑATA BRAWL', 'ピニャータ・ブロウル'],
  // ---- menú principal ----
  ['ARCADE', 'ARCADE', 'アーケード'], ['VERSUS', 'VERSUS', 'バーサス'], ['ENTRENAMIENTO', 'TRAINING', 'トレーニング'], ['TUTORIAL', 'TUTORIAL', 'チュートリアル'],
  ['SALIR AL ESCRITORIO', 'QUIT TO DESKTOP', 'デスクトップに戻る'], ['Cierra el juego y vuelve al escritorio.', 'Closes the game and returns to the desktop.', 'ゲームを終了してデスクトップに戻る。'],
  ['OPCIONES', 'OPTIONS', 'オプション'], ['CRÉDITOS', 'CREDITS', 'クレジット'], ['VOLVER', 'BACK', 'もどる'], ['◀ VOLVER', '◀ BACK', '◀ もどる'], ['◀ ATRÁS', '◀ BACK', '◀ もどる'],
  ['Elige una piñata y vence a cinco rivales para ganar el Golden Candy.', 'Pick a piñata and beat five rivals to win the Golden Candy.', 'ピニャータを選び、5人のライバルを倒してゴールデンキャンディを手に入れよう。'],
  ['Combate local: contra otro jugador o contra la CPU.', 'Local match: against another player or the CPU.', 'ローカル対戦：プレイヤー同士、またはCPUと戦う。'],
  ['Practica con un muñeco configurable, cajas de colisión, historial de entradas y frame data.', 'Practice with a configurable dummy, hitboxes, input history and frame data.', '設定できるダミー、当たり判定、入力履歴、フレームデータで練習しよう。'],
  ['Aprende paso a paso: moverte, bloquear, agarrar, especiales, combos y súper.', 'Learn step by step: movement, blocking, throws, specials, combos and supers.', '移動、ガード、投げ、必殺技、コンボ、スーパーを順番に学ぼう。'],
  ['Volumen, anunciador, vibración, accesibilidad, control por defecto y teclas.', 'Volume, announcer, vibration, accessibility, default controls and keys.', '音量、アナウンサー、振動、アクセシビリティ、操作設定、キー設定。'],
  ['J1 VS J2', 'P1 VS P2', '1P VS 2P'], ['J1 VS CPU', 'P1 VS CPU', '1P VS CPU'], ['CPU VS CPU', 'CPU VS CPU', 'CPU VS CPU'], ['VERSUS CPU', 'VERSUS CPU', 'バーサス CPU'],
  ['Dos jugadores en el mismo equipo (teclado compartido o dos mandos).', 'Two players on the same device (shared keyboard or two controllers).', '同じ端末で2人対戦（キーボード共有かコントローラー2台）。'],
  ['MINIJUEGOS', 'MINIGAMES', 'ミニゲーム'],
  ['Juegos extra de Piñata Brawl. El primero: PIÑATA STREETS, un beat \'em up de 8 bits.', 'Piñata Brawl extra games. The first one: PIÑATA STREETS, an 8-bit beat \'em up.', 'ピニャータ・ブロールのおまけゲーム。第1弾は8ビットのベルトスクロールアクション「PIÑATA STREETS」。'],
  ['Beat \'em up de 8 bits: recorre la Calle Dulce a golpes y recupera el Golden Candy que robó la Banda Gomita.', '8-bit beat \'em up: fight your way down Sweet Street and recover the Golden Candy stolen by the Gummy Gang.', '8ビットのベルトスクロールアクション：スイートストリートを殴り進み、グミギャングに盗まれたゴールデンキャンディを取り戻せ。'],
  ['Juega contra la computadora. Eliges su dificultad al escoger al rival.', 'Play against the computer. You pick its difficulty when choosing the opponent.', 'コンピューターと対戦。相手を選ぶときに難易度を決めます。'],
  ['Elige dos luchadores y un escenario, y mira pelear a la computadora contra sí misma.', 'Pick two fighters and a stage, and watch the computer fight itself.', '2人のファイターとステージを選んで、CPU同士の対戦を観戦しよう。'],
  // ---- opciones ----
  ['MÚSICA', 'MUSIC', 'BGM'], ['EFECTOS', 'SOUND FX', '効果音'], ['ANUNCIADOR', 'ANNOUNCER', 'アナウンサー'], ['VIBRACIÓN', 'VIBRATION', '振動'],
  ['REDUCIR DESTELLOS', 'REDUCE FLASHES', 'フラッシュ軽減'], ['REDUCIR MOVIMIENTO', 'REDUCE MOTION', '画面揺れ軽減'], ['HISTORIAL DE ENTRADAS', 'INPUT HISTORY', '入力履歴'],
  ['CONTROL J1', 'P1 CONTROLS', '1P 操作'], ['CONTROL J2', 'P2 CONTROLS', '2P 操作'], ['DIFICULTAD CPU', 'CPU DIFFICULTY', 'CPU 難易度'],
  ['TECLAS J1', 'P1 KEYS', '1P キー設定'], ['TECLAS J2', 'P2 KEYS', '2P キー設定'], ['PRUEBA DE MANDO', 'CONTROLLER TEST', 'コントローラーテスト'],
  ['RESTABLECER', 'RESET', 'リセット'], ['VALORES DE FÁBRICA', 'FACTORY DEFAULTS', '初期設定に戻す'], ['IDIOMA / LANGUAGE', 'LANGUAGE / IDIOMA', '言語 / LANGUAGE'],
  ['SÍ', 'ON', 'オン'], ['NO', 'OFF', 'オフ'], ['FÁCIL', 'EASY', 'イージー'], ['NORMAL', 'NORMAL', 'ノーマル'], ['DIFÍCIL', 'HARD', 'ハード'],
  ['EXPERTO', 'EXPERT', 'エキスパート'], ['MAESTRO', 'MASTER', 'マスター'], ['CAMPEÓN', 'CHAMPION', 'チャンピオン'], ['LEYENDA', 'LEGEND', 'レジェンド'], ['PRO', 'PRO', 'プロ'],
  ['VIDEO', 'VIDEO', 'ビデオ'], ['SONIDO', 'SOUND', 'サウンド'], ['JUEGO', 'GAME', 'ゲーム'], ['CONTROLES', 'CONTROLS', '操作'], ['Gráficos, sombras, anti-aliasing, V-Sync, efectos visuales y contador de FPS.', 'Graphics, shadows, anti-aliasing, V-Sync, visual effects and FPS counter.', 'グラフィック、影、アンチエイリアス、垂直同期、エフェクト、FPS表示。'],
  ['SOMBRAS', 'SHADOWS', '影'], ['COMPLETAS', 'FULL', 'フル'], ['SIMPLES', 'SIMPLE', 'シンプル'], ['ANTI-ALIASING', 'ANTI-ALIASING', 'アンチエイリアス'], ['V-SYNC', 'V-SYNC', '垂直同期'],
  ['EFECTOS VISUALES', 'VISUAL EFFECTS', 'エフェクト品質'], ['ALTOS', 'HIGH', '高'], ['BAJOS', 'LOW', '低'], ['MOSTRAR FPS', 'SHOW FPS', 'FPS表示'],
  ['COMPLETAS: sombra con la forma de la piñata · SIMPLES: mancha bajo los pies (más rápido) · NO: sin sombras.', 'FULL: shadow shaped like the fighter · SIMPLE: a blob under the feet (faster) · OFF: no shadows.', 'フル：キャラの形の影 · シンプル：足元の丸い影（軽い） · オフ：影なし。'],
  ['Suaviza los bordes de los sprites al escalarlos. Apagado: píxel nítido.', 'Smooths sprite edges when scaled. Off: crisp pixels.', '拡大縮小時にスプライトの縁を滑らかにします。オフ：くっきりしたドット。'],
  ['Sincroniza el dibujo con el monitor: movimiento parejo, sin tirones. Apagado: un poco menos de retraso, pero puede verse menos fluido.', 'Syncs drawing to the monitor: smooth, even motion. Off: slightly less latency, but may look less smooth.', '描画をモニターに同期：なめらかな動き。オフ：遅延がわずかに減るが、なめらかさが落ちることがあります。'],
  ['BAJOS: menos partículas y capas del aura. Para equipos lentos.', 'LOW: fewer particles and aura layers. For slower computers.', '低：パーティクルとオーラの層を減らします。低スペック向け。'],
  ['Contador de cuadros por segundo en la esquina.', 'Frames-per-second counter in the corner.', '画面の隅にFPSを表示します。'],
  ['Nivel de la computadora: 1 (fácil) a 8 (PRO, juega como un profesional).', 'Computer level: 1 (easy) to 8 (PRO, plays like a pro).', 'CPUレベル：1（イージー）〜8（プロ級）。'],
  ['Suaviza los destellos blancos y acorta la pausa del súper.', 'Softens white flashes and shortens the super freeze.', '白いフラッシュを弱め、スーパーの停止時間を短くします。'],
  ['Quita la sacudida de pantalla.', 'Removes screen shake.', '画面の揺れをなくします。'],
  ['Se muestra en Entrenamiento.', 'Shown in Training.', 'トレーニングで表示されます。'],
  ['Modo que aparece marcado al elegir control.', 'Mode pre-selected on the control screen.', '操作選択で最初に選ばれるモード。'],
  ['Comprueba si el navegador ve tu mando PS5 y qué botones pulsas.', 'Checks whether the browser sees your PS5 controller and which buttons you press.', 'ブラウザがPS5コントローラーを認識しているか、押したボタンを確認します。'],
  ['Vuelve a los valores de fábrica.', 'Restores the factory settings.', '初期設定に戻します。'],
  ['PUÑO LIGERO (LP)', 'LIGHT PUNCH (LP)', '弱パンチ (LP)'], ['PUÑO MEDIO (MP)', 'MEDIUM PUNCH (MP)', '中パンチ (MP)'], ['PUÑO FUERTE (HP)', 'HEAVY PUNCH (HP)', '強パンチ (HP)'],
  ['PATADA LIGERA (LK)', 'LIGHT KICK (LK)', '弱キック (LK)'], ['PATADA MEDIA (MK)', 'MEDIUM KICK (MK)', '中キック (MK)'], ['PATADA FUERTE (HK)', 'HEAVY KICK (HK)', '強キック (HK)'],
  ['ESPECIAL AUTO (SP)', 'AUTO SPECIAL (SP)', 'オート必殺技 (SP)'], ['SÚPER AUTO (SU)', 'AUTO SUPER (SU)', 'オートスーパー (SU)'],
  ['ARRIBA', 'UP', '上'], ['ABAJO', 'DOWN', '下'], ['IZQUIERDA', 'LEFT', '左'], ['DERECHA', 'RIGHT', '右'],
  ['Elige una acción y pulsa la nueva tecla (ESC cancela). Los mandos usan su distribución fija.', 'Pick an action and press the new key (ESC cancels). Controllers use a fixed layout.', '動作を選んで新しいキーを押してください（ESCで取消）。コントローラーは固定配置です。'],
  ['PULSA UNA TECLA…', 'PRESS A KEY…', 'キーを押してください…'],
  ['ESTADO', 'STATUS', '状態'], ['CONSEJO', 'TIP', 'ヒント'],
  // ---- créditos ----
  ['Un juego de PUELLOSAN', 'A PUELLOSAN game', 'PUELLOSAN のゲーム'], ['DIRECCIÓN Y DISEÑO', 'DIRECTION & DESIGN', 'ディレクション＆デザイン'], ['PIÑATAS', 'PIÑATAS', 'キャラクター'],
  ['ARTE', 'ART', 'アート'], ['PROGRAMACIÓN', 'PROGRAMMING', 'プログラム'], ['DOCUMENTO DE DISEÑO', 'DESIGN DOCUMENT', 'デザインドキュメント'], ['GRACIAS POR JUGAR', 'THANKS FOR PLAYING', 'プレイしてくれてありがとう'],
  ['Llamato · Yogetta · Gator-8 · Karameru · Minty · Laka Laka', 'Llamato · Yogetta · Gator-8 · Karameru · Minty · Laka Laka', 'ラマト・ヨゲッタ・ゲーター8・ラカラカ（近日登場）'],
  ['Retratos, HUD, escenario del cañón y caramelos: PuelloSan', 'Portraits, HUD, canyon stage and candies: PuelloSan', '肖像画、HUD、渓谷ステージ、キャンディ：PuelloSan'],
  ['PuelloSan con ayuda de Claude (Anthropic)', 'PuelloSan with help from Claude (Anthropic)', 'PuelloSan（Claude / Anthropic 協力）'],
  ['Pistas temporales solo para pruebas', 'Temporary tracks for testing only', 'テスト用の仮BGM'], ['(reemplazar antes de publicar)', '(replace before release)', '（公開前に差し替え）'],
  ['GDD Piñata Brawl', 'Piñata Brawl GDD', 'ピニャータ・ブロウル GDD'], ['¡Dale, dale, dale!', 'Dale, dale, dale!', 'ダレ・ダレ・ダレ！'],
  // ---- título ----
  ['INICIAR CON GOOGLE PLAY', 'SIGN IN WITH GOOGLE PLAY', 'GOOGLE PLAYでログイン'], ['INICIAR CON STEAM', 'SIGN IN WITH STEAM', 'STEAMでログイン'], ['CONTINUAR COMO INVITADO', 'CONTINUE AS GUEST', 'ゲストで続ける'], ['PRÓXIMAMENTE', 'COMING SOON', '近日公開'],
  ['PRESS ANY BUTTON', 'PRESS ANY BUTTON', 'PRESS ANY BUTTON'], ['CARGANDO…', 'LOADING…', 'ロード中…'],
  ['🔊 PRIMERA PULSACIÓN: ACTIVA EL SONIDO', '🔊 FIRST PRESS: TURNS SOUND ON', '🔊 最初のボタンでサウンドON'],
  ['🎮 ¿MANDO PS5? PULSA UN BOTÓN DEL MANDO PARA ACTIVARLO', '🎮 PS5 CONTROLLER? PRESS ANY BUTTON ON IT TO ACTIVATE', '🎮 PS5コントローラー？ ボタンを押して有効化'],
  ['🎮 EL NAVEGADOR BLOQUEA LOS MANDOS EN ESTA VISTA · EL TECLADO SÍ FUNCIONA', '🎮 THE BROWSER BLOCKS CONTROLLERS HERE · KEYBOARD STILL WORKS', '🎮 この画面ではコントローラーが使えません · キーボードは使えます'],
  ['🎮 MANDO DESCONECTADO', '🎮 CONTROLLER DISCONNECTED', '🎮 コントローラー切断'],
  ['🎮 ¿TU MANDO PS5 NO RESPONDE? ABRE EL JUEGO EN UNA PESTAÑA PROPIA', '🎮 PS5 CONTROLLER NOT WORKING? OPEN THE GAME IN ITS OWN TAB', '🎮 PS5コントローラーが反応しない？ 別タブでゲームを開く'],
  ['ELIGE TU IDIOMA', 'CHOOSE YOUR LANGUAGE', '言語を選んでください'],
  // ---- ayudas de botones ----
  ['elegir · ', 'select · ', '選択 · '], ['cambiar · ', 'change · ', '変更 · '], ['aceptar · ', 'confirm · ', '決定 · '], ['confirmar · ', 'confirm · ', '決定 · '],
  ['volver · ratón', 'back · mouse', 'もどる · マウス'], ['volver · ratón o mando PS5/Xbox', 'back · mouse or PS5/Xbox controller', 'もどる · マウス・PS5/Xboxコントローラー'], ['volver', 'back', 'もどる'], ['continuar', 'continue', 'つづける'],
  [' elegir · ', ' select · ', ' 選択 · '], [' volver · ratón o mando PS5/Xbox', ' back · mouse or PS5/Xbox controller', ' もどる · マウス・PS5/Xbox'], [' cambiar · ', ' change · ', ' 変更 · '], [' confirmar · ', ' confirm · ', ' 決定 · '], [' aceptar · ', ' confirm · ', ' 決定 · '], [' volver · ratón', ' back · mouse', ' もどる · マウス'], [' volver', ' back', ' もどる'], [' continuar', ' continue', ' つづける'],
  // ---- selección ----
  ['MODELO PROVISIONAL', 'PLACEHOLDER MODEL', '仮モデル'], ['PRÓXIMAMENTE', 'COMING SOON', '近日登場'], ['¡LISTO!', 'READY!', 'OK!'],
  ['MUÑECO', 'DUMMY', 'ダミー'], [' · J1 ELIGE TAMBIÉN AL MUÑECO', ' · P1 ALSO PICKS THE DUMMY', ' · 1Pがダミーも選ぶ'], [' · J1 ELIGE AL RIVAL', ' · P1 PICKS THE RIVAL', ' · 1Pが相手を選ぶ'], [' · J1 ELIGE A LOS DOS', ' · P1 PICKS BOTH', ' · 1Pが両方選ぶ'],
  ['J1 ELIGE TAMBIÉN AL MUÑECO', 'P1 ALSO PICKS THE DUMMY', '1Pがダミーも選ぶ'], ['J1 ELIGE AL RIVAL', 'P1 PICKS THE RIVAL', '1Pが相手を選ぶ'], ['J1 ELIGE A LOS DOS', 'P1 PICKS BOTH', '1Pが両方選ぶ'],
  ['VEL', 'SPD', '速さ'], ['ALC', 'RNG', 'リーチ'], ['DAÑO', 'DMG', '攻撃力'],
  ['EQUILIBRADO', 'BALANCED', 'バランス'], ['PRESIÓN', 'PRESSURE', 'ラッシュ'], ['GRAPPLER MMA', 'MMA GRAPPLER', 'MMAグラップラー'], ['DISTANCIA', 'ZONER', '遠距離'],
  ['BAJA', 'LOW', '低'], ['MEDIA', 'MEDIUM', '中'], ['MEDIA-ALTA', 'MEDIUM-HIGH', '中〜高'],
  // ---- super art / control / escenario ----
  ['SUPER ART', 'SUPER ART', 'スーパーアーツ'], ['MODO DE CONTROL', 'CONTROL MODE', '操作モード'], ['ESCENARIO', 'STAGE', 'ステージ'], ['AL AZAR', 'RANDOM', 'ランダム'],
  ['La CPU elige su Super Art al empezar.', 'The CPU picks its Super Art at the start.', 'CPUは開始時にスーパーアーツを選びます。'],
  ['Elige el súper que llevarás al combate. Cada súper gasta 1 nivel de la barra de caramelo.', 'Choose the super you will take into battle. Each super uses 1 level of the candy gauge.', '試合で使うスーパーを選ぼう。スーパー1回でキャンディゲージを1本使います。'],
  ['El modo AUTO hace menos daño para compensar su facilidad (GDD §5).', 'AUTO mode deals less damage to balance its ease of use (GDD §5).', 'AUTOモードは簡単な分、ダメージが少なくなります（GDD §5）。'],
  ['CONFIGURABLE', 'CONFIGURABLE', '設定可能'],
  ['Cambia su comportamiento desde la pausa: de pie, agachado, salta, ataca o CPU; y si bloquea.', 'Change its behaviour from the pause menu: standing, crouching, jumping, attacking or CPU, and whether it blocks.', 'ポーズメニューで動作（立ち・しゃがみ・ジャンプ・攻撃・CPU）とガードを変更できます。'],
  ['Usa las mismas reglas que un jugador AUTO. Cambia la dificultad en Opciones.', 'Uses the same rules as an AUTO player. Change the difficulty in Options.', 'AUTOプレイヤーと同じルールで戦います。難易度はオプションで変更。'],
  ['Especiales con un botón: SP, →+SP, ↓+SP. Súper con SU. Pulsa LP varias veces para un combo automático.', 'One-button specials: SP, →+SP, ↓+SP. Super with SU. Tap LP repeatedly for an auto combo.', 'ワンボタン必殺技：SP、→+SP、↓+SP。スーパーはSU。LP連打でオートコンボ。'],
  ['Daño: especiales 80% · combo automático 85%', 'Damage: specials 80% · auto combo 85%', 'ダメージ：必殺技 80% · オートコンボ 85%'],
  ['6 botones (3 puños y 3 patadas). Comandos clásicos: ↓↘→ / →↓↘ / ↓↙← + puño. Cadenas ligero → medio → fuerte. Súper: ↓↘→↓↘→ + puño.', '6 buttons (3 punches, 3 kicks). Classic motions: ↓↘→ / →↓↘ / ↓↙← + punch. Chains light → medium → heavy. Super: ↓↘→↓↘→ + punch.', '6ボタン（パンチ3・キック3）。コマンド：↓↘→ / →↓↘ / ↓↙← + パンチ。弱→中→強のチェーン。スーパー：↓↘→↓↘→ + パンチ。'],
  ['Daño completo: 100%', 'Full damage: 100%', 'フルダメージ：100%'],
  ['PUENTE DEL CAÑÓN', 'CANYON BRIDGE', 'キャニオンブリッジ'], ['Fortaleza sobre las cascadas del cañón de caramelo.', 'A fortress above the waterfalls of the candy canyon.', 'キャンディ渓谷の滝の上にある砦。'],
  ['TRAINING STAGE', 'TRAINING STAGE', 'トレーニングステージ'], ['Sala de pruebas con cuadrícula, al estilo clásico.', 'Classic grid test room.', 'クラシックなグリッドの練習部屋。'],
  ['FIESTA PLAZA', 'FIESTA PLAZA', 'フィエスタ・プラザ'], ['MOONLIT CARNIVAL', 'MOONLIT CARNIVAL', 'ムーンライト・カーニバル'], ['CANDY HALL', 'CANDY HALL', 'キャンディ・ホール'], ['LLAMA DOJO', 'LLAMA DOJO', 'リャマ道場'], ['El dojo de Llamato: tatami, katanas, papel picado y piñatas.', "Llamato's dojo: tatami, katanas, papel picado and piñatas.", 'リャマトの道場：畳、刀、パペルピカド、ピニャータ。'], ['Feria nocturna con noria, carrusel y montaña rusa bajo las estrellas.', 'Night fair with Ferris wheel, carousel and roller coaster under the stars.', '星空の観覧車とメリーゴーランドの夜祭り。'], ['Salón de fiesta con pastel gigante, globos y guirnaldas de luces.', 'Party hall with a giant cake, balloons and string lights.', '巨大ケーキと風船のパーティーホール。'], ['Plaza nocturna con papel picado, luces y puestos de feria.', 'Night plaza with papel picado, lights and fair stalls.', 'パペルピカドと灯りと屋台の夜の広場。'],
  ['BIRTHDAY BASH', 'BIRTHDAY BASH', 'バースデー・バッシュ'], ['Fiesta gigante con globos, regalos, pastel y piñatas al fondo.', 'A huge party with balloons, presents, cake and piñatas.', '風船、プレゼント、ケーキ、ピニャータの大パーティー。'],
  ['CANDY FACTORY', 'CANDY FACTORY', 'キャンディ工場'], ['Cintas transportadoras, tuberías y máquinas de dulces.', 'Conveyor belts, pipes and candy machines.', 'ベルトコンベアとパイプとお菓子マシン。'],
  ['SUGAR DOJO', 'SUGAR DOJO', 'シュガー道場'], ['Sala de entrenamiento con bastones de caramelo y linternas.', 'Training hall with candy canes and lanterns.', 'キャンディケーンと提灯の道場。'],
  ['¡FELIZ CUMPLE!', 'HAPPY BIRTHDAY!', 'ハッピーバースデー！'],
  // ---- relato ----
  ['El torneo del Golden Candy está por comenzar: cinco rivales te esperan.', 'The Golden Candy tournament is about to begin: five rivals await.', 'ゴールデンキャンディ大会が始まる。5人のライバルが待っている。'],
  ['Llamato entrenó todo el año en el Sugar Dojo con una sola meta: demostrar que la disciplina vence al azúcar.', 'Llamato trained all year at the Sugar Dojo with one goal: to prove that discipline beats sugar.', 'ラマトは一年中シュガー道場で修行した。目標はただ一つ、鍛錬が砂糖に勝つと証明すること。'],
  ['Llamato alza el Golden Candy… y lo parte en pedazos para compartirlo con todos sus rivales. "El verdadero premio es la fiesta", dice. Nadie le cree, pero todos comen.', 'Llamato raises the Golden Candy… and breaks it to share with all his rivals. "The real prize is the party," he says. Nobody believes him, but everyone eats.', 'ラマトはゴールデンキャンディを掲げ…砕いてライバル全員と分け合った。「本当の賞品はパーティーだ」誰も信じないが、みんな食べた。'],
  ['Yogetta llega desde el carnaval del sur, con su bufanda de papel de china y prisa por ganar antes de que acabe la canción.', 'Yogetta arrives from the southern carnival, with her tissue-paper scarf and in a hurry to win before the song ends.', 'ヨゲッタは南のカーニバルから、紙のスカーフをなびかせてやって来た。曲が終わる前に勝つために。'],
  ['Yogetta gana tan rápido que el jurado tarda tres canciones en darse cuenta. Usa el Golden Candy como pisapapeles para su colección de bufandas.', 'Yogetta wins so fast the judges need three songs to notice. She uses the Golden Candy as a paperweight for her scarf collection.', 'ヨゲッタの勝利は速すぎて、審判が気づくのに3曲かかった。ゴールデンキャンディはスカーフコレクションの文鎮になった。'],
  ['Gator-8, campeón invicto del octágono del pantano, entra al torneo para probar que derribos y puños valen más que cualquier truco.', 'Gator-8, undefeated champion of the swamp octagon, enters the tournament to prove that takedowns and fists beat any trick.', '沼のオクタゴン無敗王者ゲーター8。テイクダウンと拳がどんな小細工にも勝つと証明するため参戦。'],
  ['Gator-8 levanta el Golden Candy como un cinturón de campeón y se lo ata a la cintura. No le queda, pero nadie se atreve a decírselo.', 'Gator-8 lifts the Golden Candy like a champion belt and ties it around his waist. It doesn\'t fit, but nobody dares to tell him.', 'ゲーター8はゴールデンキャンディをチャンピオンベルトのように腰に巻いた。サイズは合わないが、誰も言えない。'],
  ['Laka Laka viene del Día de Muertos con su sombrero, su abrigo dorado y dos lanzadores cargados de gomitas.', 'Laka Laka comes from the Day of the Dead with his hat, golden coat and two launchers full of gummies.', 'ラカラカは死者の日からやって来た。帽子と金のコート、グミを詰めた2丁のランチャーと共に。'],
  ['Laka Laka coloca el Golden Candy en su ofrenda, entre flores de cempasúchil. "Para los que ya no pueden venir a la fiesta", susurra.', 'Laka Laka places the Golden Candy on his ofrenda among marigolds. "For those who can no longer come to the party," he whispers.', 'ラカラカはマリーゴールドの祭壇にゴールデンキャンディを供えた。「もうパーティーに来られない者たちへ」とささやく。'],
  // ---- combate ----
  ['K.O.!', 'K.O.!', 'K.O.!'], ['DOBLE K.O.', 'DOUBLE K.O.', 'ダブルK.O.'], ['¡TIEMPO!', 'TIME!', 'タイム！'], ['EMPATE', 'DRAW', '引き分け'], ['PERFECT!', 'PERFECT!', 'パーフェクト！'],
  ['FIESTALITY!', 'FIESTALITY!', 'フィエスタリティ！'], ['FIESTALITY:  ↓  ↓  ↓', 'FIESTALITY:  ↓  ↓  ↓', 'フィエスタリティ：  ↓  ↓  ↓'],
  ['COUNTER!', 'COUNTER!', 'カウンター！'], ['SUGAR PARRY!', 'SUGAR PARRY!', 'シュガーパリィ！'], ['ALPHA!', 'ALPHA!', 'アルファ！'],['PUNISH!', 'PUNISH!', 'パニッシュ！'], ['SWEET COMBO!', 'SWEET COMBO!', 'スウィートコンボ！'], ['TARGET COMBO!', 'TARGET COMBO!', 'ターゲットコンボ！'],
  ['AUTO COMBO x5!', 'AUTO COMBO x5!', 'オートコンボ x5！'], ['¡ESCAPE!', 'TECH!', '投げ抜け！'], ['¡CHOQUE!', 'CLASH!', '相殺！'], ['¡SÚPER LISTO!', 'SUPER READY!', 'スーパーOK！'],
  ['CANDY SUPER', 'CANDY SUPER', 'キャンディスーパー'], ['▶ REPETICIÓN', '▶ REPLAY', '▶ リプレイ'], ['¡BIEN HECHO!', 'WELL DONE!', 'よくできました！'], ['¡TUTORIAL COMPLETO!', 'TUTORIAL COMPLETE!', 'チュートリアル完了！'], ['¡COMPLETADO!', 'COMPLETE!', 'クリア！'],
  ['ENTRENAMIENTO · ESC pausa y ajustes · R reinicia posición', 'TRAINING · ESC pause & settings · R resets position', 'トレーニング · ESC ポーズと設定 · R 位置リセット'],
  ['FRAME DATA', 'FRAME DATA', 'フレームデータ'], ['Golpea al muñeco', 'Hit the dummy', 'ダミーを攻撃しよう'],
  ['Palanca: moverte · LP MP HP puños · LK MK HK patadas · SUGAR BLOCK · ESP · SÚPER · AGARRE · II pausa', 'Stick: move · LP MP HP punches · LK MK HK kicks · SUGAR BLOCK · SP · SUPER · THROW · II pause', 'スティック：移動 · LP MP HP パンチ · LK MK HK キック · SUGAR BLOCK · 必殺 · スーパー · 投げ · II ポーズ'],
  ['🎮 □ LP · △ MP · R1 HP · ✕ LK · ○ MK · R2 HK · L1 ESPECIAL · L2 SÚPER · LP+LK AGARRE · OPTIONS pausa', '🎮 □ LP · △ MP · R1 HP · ✕ LK · ○ MK · R2 HK · L1 SPECIAL · L2 SUPER · LP+LK THROW · OPTIONS pause', '🎮 □ LP · △ MP · R1 HP · ✕ LK · ○ MK · R2 HK · L1 必殺技 · L2 スーパー · LP+LK 投げ · OPTIONS ポーズ'],
  ['🎮 X LP · Y MP · RB HP · A LK · B MK · RT HK · LB ESPECIAL · LT SÚPER · START pausa', '🎮 X LP · Y MP · RB HP · A LK · B MK · RT HK · LB SPECIAL · LT SUPER · START pause', '🎮 X LP · Y MP · RB HP · A LK · B MK · RT HK · LB 必殺技 · LT スーパー · START ポーズ'],
  ['AGARRE', 'THROW', '投げ'], ['ESP', 'SP', '必殺'], ['SÚPER', 'SUPER', 'スーパー'],
  ['mover', 'move', '移動'], ['puños', 'punches', 'パンチ'], ['patadas', 'kicks', 'キック'], ['ESC pausa', 'ESC pause', 'ESC ポーズ'],
  // ---- pausa ----
  ['PAUSA', 'PAUSE', 'ポーズ'], ['CONTINUAR', 'RESUME', 'つづける'], ['LISTA DE MOVIMIENTOS', 'MOVE LIST', '技表'], ['MOVIMIENTOS', 'MOVE LIST', '技表'],
  ['BLOQUEO', 'BLOCK', 'ガード'], ['RECUPERAR VIDA', 'HEALTH REFILL', '体力回復'], ['ENERGÍA INFINITA', 'INFINITE METER', 'ゲージ無限'], ['CAJAS DE COLISIÓN', 'HITBOXES', '当たり判定'],
  ['POSICIÓN AL REINICIAR', 'RESET POSITION', 'リセット位置'], ['REINICIAR POSICIÓN', 'RESET POSITION NOW', '位置をリセット'], ['SALTAR LECCIÓN', 'SKIP LESSON', 'レッスンをスキップ'],
  ['REINICIAR COMBATE', 'RESTART MATCH', '試合をやり直す'], ['OPCIONES DE SONIDO', 'SOUND OPTIONS', 'サウンド設定'], ['SALIR AL MENÚ', 'QUIT TO MENU', 'メニューへ'],
  ['DE PIE', 'STANDING', '立ち'], ['AGACHADO', 'CROUCHING', 'しゃがみ'], ['SALTANDO', 'JUMPING', 'ジャンプ'], ['ATACA', 'ATTACKS', '攻撃'], ['NUNCA', 'NEVER', 'しない'], ['SIEMPRE', 'ALWAYS', 'する'],
  ['TRAS EL 1er GOLPE', 'AFTER 1ST HIT', '1発目の後'], ['CENTRO', 'CENTER', '中央'], ['ESQUINA IZQ.', 'LEFT CORNER', '左端'], ['ESQUINA DER.', 'RIGHT CORNER', '右端'],
  ['En combate: R o CREATE reinicia; mantén ←/→ para elegir esquina.', 'In battle: R or CREATE resets; hold ←/→ to pick a corner.', '試合中：R か CREATE でリセット、←/→ で端を選択。'],
  ['←/→ cambia el volumen de efectos. La música se ajusta en Opciones.', '←/→ changes the SFX volume. Music volume is in Options.', '←/→で効果音の音量を変更。BGMはオプションで。'],
  // ---- lista de movimientos ----
  ['Puño ligero', 'Light punch', '弱パンチ'], ['Puño medio', 'Medium punch', '中パンチ'], ['Puño fuerte', 'Heavy punch', '強パンチ'],
  ['Patada ligera', 'Light kick', '弱キック'], ['Patada media', 'Medium kick', '中キック'], ['Patada fuerte', 'Heavy kick', '強キック'],
  ['Puño ligero agachado', 'Crouching light punch', 'しゃがみ弱パンチ'], ['Puño medio agachado', 'Crouching medium punch', 'しゃがみ中パンチ'], ['Gancho antiaéreo', 'Anti-air uppercut', '対空アッパー'],
  ['Patada baja ligera', 'Crouching light kick', 'しゃがみ弱キック'], ['Patada baja media', 'Crouching medium kick', 'しゃがみ中キック'], ['Barrida', 'Sweep', '足払い'], ['Barrida (derriba)', 'Sweep (knockdown)', '足払い（ダウン）'],
  ['Golpes en el aire', 'Air attacks', '空中攻撃'], ['Agarre', 'Throw', '投げ'], ['Agarre hacia atrás', 'Back throw', '後ろ投げ'], ['Derribo', 'Takedown', 'テイクダウン'],
  ['Combo automático', 'Auto combo', 'オートコンボ'], ['Avance / retroceso rápido', 'Dash / back dash', 'ダッシュ / バックダッシュ'], ['Bloqueo alto / bajo', 'High / low block', '立ちガード / しゃがみガード'],
  ['Escapar de agarre', 'Throw tech', '投げ抜け'], ['FIESTALITY (en DALE DALE DALE)', 'FIESTALITY (during DALE DALE DALE)', 'フィエスタリティ（ダレダレダレ中）'],
  ['COMBOS', 'COMBOS', 'コンボ'], ['ESPECIALES', 'SPECIALS', '必殺技'], ['SISTEMA', 'SYSTEM', 'システム'],
  ['Jab', 'Jab', 'ジャブ'], ['Cross', 'Cross', 'ストレート'], ['Overhand', 'Overhand', 'オーバーハンド'], ['Leg kick', 'Leg kick', 'ローキック'], ['Body kick', 'Body kick', 'ミドルキック'], ['Head kick', 'Head kick', 'ハイキック'],
  ['Jab bajo', 'Low jab', 'しゃがみジャブ'], ['Golpe al cuerpo', 'Body blow', 'ボディブロー'], ['Uppercut', 'Uppercut', 'アッパー'], ['Calf kick', 'Calf kick', 'カーフキック'], ['Patada baja', 'Low kick', '下段キック'],
  ['Codazo aéreo', 'Air elbow', '空中エルボー'], ['Rodilla aérea', 'Air knee', '空中ニー'], ['Martillo aéreo', 'Air hammer', '空中ハンマー'], ['Patada aérea', 'Air kick', '空中キック'], ['Rodillazo volador', 'Flying knee', '飛び膝蹴り'], ['Patada voladora', 'Flying kick', '飛び蹴り'],
  ['Puño ligero en el aire', 'Jumping light punch', 'ジャンプ弱パンチ'], ['Puño medio en el aire', 'Jumping medium punch', 'ジャンプ中パンチ'], ['Puño fuerte en el aire', 'Jumping heavy punch', 'ジャンプ強パンチ'],
  ['Patada ligera en el aire', 'Jumping light kick', 'ジャンプ弱キック'], ['Patada media en el aire', 'Jumping medium kick', 'ジャンプ中キック'], ['Patada fuerte en el aire', 'Jumping heavy kick', 'ジャンプ強キック'],
  // nombres de técnicas (katakana en japonés)
  ['SUGAR BALL', 'SUGAR BALL', 'シュガーボール'], ['CANDY UPPERCUT', 'CANDY UPPERCUT', 'キャンディアッパー'], ['SUGAR RUSH', 'SUGAR RUSH', 'シュガーラッシュ'], ['SWEET DRAGON', 'SWEET DRAGON', 'スウィートドラゴン'],
  ['CANDY DASH', 'CANDY DASH', 'キャンディダッシュ'], ['SUGAR KICK', 'SUGAR KICK', 'シュガーキック'], ['LOLLIPOP SPIN', 'LOLLIPOP SPIN', 'ロリポップスピン'], ['SUGAR STORM', 'SUGAR STORM', 'シュガーストーム'],
  ['CLINCH & KNEES', 'CLINCH & KNEES', 'クリンチ＆ニー'], ['CROC BITE', 'CROC BITE', 'クロック・バイト'], ['GATOR SNAP', 'GATOR SNAP', 'ゲイター・スナップ'], ['F-U SUPLEX', 'F-U SUPLEX', 'F-Uスープレックス'], ['WALL CRUSHER', 'WALL CRUSHER', 'ウォール・クラッシャー'], ['GIGA CANDY', 'GIGA CANDY', 'ギガ・キャンディ'], ['KNOCKOUT ELBOW', 'KNOCKOUT ELBOW', 'ノックアウト・エルボー'],
  ['SÚPER MÁXIMO (solo en MODO INSULIN) · → ← ↓ → + cualquier golpe. Gasta las 3 barras. Agarre que no se puede bloquear: lo carga sobre los hombros, gira con él y lo estampa de espaldas. 3 niveles.', 'MAX SUPER (INSULIN MODE only) · → ← ↓ → + any attack. Spends all 3 bars. Unblockable grab: shoulders him, spins and slams him on his back. 3 levels.', '最大スーパー（インスリンモード限定）· → ← ↓ → + 任意の攻撃。ゲージ3本消費。ガード不能の投げ：肩に担いで回転し、背中から叩きつける。3レベル。'],
  ['DOUBLE LEG', 'DOUBLE LEG', 'ダブルレッグ'], ['FLYING KNEE', 'FLYING KNEE', 'フライングニー'], ['SUPERMAN PUNCH', 'SUPERMAN PUNCH', 'スーパーマンパンチ'], ['GROUND & POUND', 'GROUND & POUND', 'グラウンド＆パウンド'],
  ['CANDY SHOT', 'CANDY SHOT', 'キャンディショット'], ['SUGAR BARRAGE', 'SUGAR BARRAGE', 'シュガーバラージ'], ['CONFETTI TRAP', 'CONFETTI TRAP', 'コンフェッティトラップ'], ['SWEET SHOWDOWN', 'SWEET SHOWDOWN', 'スウィートショーダウン'],
  ['PIÑATA TORNADO', 'PIÑATA TORNADO', 'ピニャータトルネード'], ['CANDY CANNON', 'CANDY CANNON', 'キャンディキャノン'], ['LOLLIPOP CYCLONE', 'LOLLIPOP CYCLONE', 'ロリポップサイクロン'], ['CONFETTI RAIN', 'CONFETTI RAIN', 'コンフェッティレイン'],
  ['KNOCKOUT FLURRY', 'KNOCKOUT FLURRY', 'ノックアウトフラリー'], ['GUILLOTINE', 'GUILLOTINE', 'ギロチン'], ['MARIACHI RUSH', 'MARIACHI RUSH', 'マリアッチラッシュ'], ['BOOM CANDY', 'BOOM CANDY', 'ブームキャンディ'],
  ['DRAGON TAIL', 'DRAGON TAIL', 'ドラゴンテイル'], ['CANDY FINISHER', 'CANDY FINISHER', 'キャンディフィニッシャー'], ['SPIN KICK', 'SPIN KICK', 'スピンキック'], ['SCARF WHIP', 'SCARF WHIP', 'スカーフウィップ'],
  ['CARNIVAL FINISH', 'CARNIVAL FINISH', 'カーニバルフィニッシュ'], ['ONE-TWO', 'ONE-TWO', 'ワンツー'], ['HEAD KICK FINISH', 'HEAD KICK FINISH', 'ハイキックフィニッシュ'], ['BUTT STRIKE', 'BUTT STRIKE', 'バットストライク'], ['POINT BLANK', 'POINT BLANK', 'ポイントブランク'],
  ['Uppercut dragón de 6 golpes que sube al cielo. Invencible al inicio. Mucho daño, 1 nivel.', '6-hit dragon uppercut that rises to the sky. Invincible at startup. Big damage, 1 level.', '天まで昇る6ヒットのドラゴンアッパー。発生無敵。高威力、ゲージ1本。'],
  ['Giro de cuerpo completo que arrastra al rival. Bueno para cerrar combos. 2 niveles.', 'Full-body spin that drags the rival along. Great combo ender. 2 levels.', '相手を巻き込む全身回転。コンボの締めに最適。ゲージ2本。'],
  ['Ráfaga de bolas de azúcar a distancia. Menos daño, hasta 3 niveles.', 'Long-range barrage of sugar balls. Less damage, up to 3 levels.', '遠距離からシュガーボールを連射。威力は低め、最大3本。'],
  ['Embestida de 6 golpes que cruza la pantalla. Invencible al inicio. 1 nivel.', '6-hit rush that crosses the screen. Invincible at startup. 1 level.', '画面を横切る6ヒット突進。発生無敵。ゲージ1本。'],
  ['Remolino ascendente que sirve de antiaéreo. 2 niveles.', 'Rising whirlwind that works as an anti-air. 2 levels.', '対空にも使える上昇旋風。ゲージ2本。'],
  ['Lluvia de caramelos frente a ella para presionar. 3 niveles.', 'A rain of candies in front of her to keep pressure. 3 levels.', '目の前にキャンディの雨を降らせて攻める。ゲージ3本。'],
  ['Derribo y lluvia de puños en el suelo. No se puede bloquear. El daño más alto del juego. 1 nivel.', 'Takedown into a storm of punches on the ground. Unblockable. Highest damage in the game. 1 level.', 'テイクダウンから地上でパンチの嵐。ガード不能。ゲーム最高の威力。ゲージ1本。'],
  ['Avanza con una ráfaga de puños y rodillas de 6 golpes. 2 niveles.', 'Advances with a 6-hit flurry of punches and knees. 2 levels.', 'パンチと膝の6ヒット連打で前進。ゲージ2本。'],
  ['Llave de estrangulación rápida a corta distancia. 3 niveles.', 'Fast close-range choke hold. 3 levels.', '近距離の素早い絞め技。ゲージ3本。'],
  ['Duelo de disparos de 6 balas. 1 nivel.', '6-shot gunfight. 1 level.', '6発の早撃ち。ゲージ1本。'], ['Carga con golpes de guitarra. 2 niveles.', 'Charge with guitar strikes. 2 levels.', 'ギターで殴りながら突進。ゲージ2本。'], ['Un caramelo explosivo de largo alcance. 3 niveles.', 'A long-range exploding candy. 3 levels.', '遠くまで届く爆発キャンディ。ゲージ3本。'],
  // ---- tutorial ----
  ['MOVERSE', 'MOVING', '移動'], ['SALTAR', 'JUMPING', 'ジャンプ'], ['AGACHARSE', 'CROUCHING', 'しゃがみ'], ['AVANCE RÁPIDO', 'DASHING', 'ダッシュ'], ['PUÑOS Y PATADAS', 'PUNCHES & KICKS', 'パンチとキック'],
  ['BLOQUEAR', 'BLOCKING', 'ガード'], ['BLOQUEO BAJO', 'LOW BLOCK', 'しゃがみガード'], ['ESPECIAL', 'SPECIAL', '必殺技'], ['COMBO', 'COMBO', 'コンボ'],
  ['Camina hacia el rival y luego aléjate.', 'Walk toward the rival, then walk away.', '相手に近づいて、それから離れよう。'],
  ['Salta tres veces (arriba, o arriba + adelante/atrás).', 'Jump three times (up, or up + forward/back).', '3回ジャンプしよう（上、または上＋前/後）。'],
  ['Mantén abajo un momento para agacharte.', 'Hold down for a moment to crouch.', '下をしばらく押してしゃがもう。'],
  ['Toca dos veces adelante (→→) y dos veces atrás (←←).', 'Tap forward twice (→→) and back twice (←←).', '前を2回（→→）、後ろを2回（←←）入力しよう。'],
  ['Golpea al muñeco con un golpe ligero, uno medio y uno fuerte (puño o patada).', 'Hit the dummy with a light, a medium and a heavy attack (punch or kick).', 'ダミーに弱・中・強の攻撃を当てよう（パンチかキック）。'],
  ['El rival atacará. Mantén ATRÁS para bloquear 3 golpes.', 'The rival will attack. Hold BACK to block 3 hits.', '相手が攻撃してくる。後ろを押して3回ガードしよう。'],
  ['Ahora barre. Mantén ABAJO + ATRÁS para bloquear 2 barridas.', 'Now it sweeps. Hold DOWN + BACK to block 2 sweeps.', '今度は足払い。下＋後ろで2回ガードしよう。'],
  ['Acércate y pulsa PUÑO LIGERO + PATADA LIGERA (LP + LK) a la vez.', 'Get close and press LIGHT PUNCH + LIGHT KICK (LP + LK) together.', '近づいて弱パンチ＋弱キック（LP＋LK）を同時押し。'],
  ['↓ ↘ → + puño. Haz un especial.', 'Do a special: ↓ ↘ → + punch.', '↓ ↘ → ＋パンチ。必殺技を出そう。'],
  ['Ligero → medio → fuerte. Logra 3 golpes seguidos.', 'Light → medium → heavy. Land 3 hits in a row.', '弱 → 中 → 強。3ヒット決めよう。'],
  ['Tu barra de caramelo está llena: ↓↘→↓↘→ + puño.', 'Your candy gauge is full: ↓↘→↓↘→ + punch.', 'キャンディゲージは満タン：↓↘→↓↘→ ＋パンチ。'],
  ['Avanza y retrocede', 'Forward and back', '前進と後退'], ['Mantén abajo', 'Hold down', '下を押し続ける'], ['Avance y retroceso rápido', 'Dash and back dash', 'ダッシュとバックダッシュ'],
  ['Ligero, medio y fuerte', 'Light, medium and heavy', '弱・中・強'], ['Bloqueos', 'Blocks', 'ガード'], ['Bloqueos bajos', 'Low blocks', 'しゃがみガード'], ['Combo de 3', '3-hit combo', '3ヒットコンボ'], ['Súper', 'Super', 'スーパー'],
  // ---- resultados ----
  ['FIN DE LA REPETICIÓN', 'END OF REPLAY', 'リプレイ終了'], ['REVANCHA', 'REMATCH', '再戦'], ['CAMBIAR LUCHADOR', 'CHANGE FIGHTER', 'キャラ変更'], ['VER REPETICIÓN', 'WATCH REPLAY', 'リプレイを見る'],
  ['MENÚ PRINCIPAL', 'MAIN MENU', 'メインメニュー'], ['SIGUIENTE COMBATE', 'NEXT FIGHT', '次の試合'], ['VER FINAL', 'SEE ENDING', 'エンディングを見る'], ['Repite este combate.', 'Retry this fight.', 'この試合をもう一度。'],
  ['Reproduce el combate a partir de las entradas guardadas y comprueba que el resultado sea idéntico.', 'Replays the match from the saved inputs and checks the result is identical.', '保存した入力から試合を再生し、結果が同じか確認します。'],
  ['Rondas ganadas', 'Rounds won', '勝利ラウンド'], ['Daño causado', 'Damage dealt', '与ダメージ'], ['Combo máximo', 'Max combo', '最大コンボ'], ['Súpers', 'Supers', 'スーパー'], ['Especiales', 'Specials', '必殺技'],
  ['Counters', 'Counters', 'カウンター'], ['Punish', 'Punishes', 'パニッシュ'], ['Agarres', 'Throws', '投げ'],
  // ---- FIESTALITY por personaje, clon KAGE y pausa de entrenamiento reorganizada ----
  ['SÚPER 1 · Shoryureppa: 3 uppercuts de dragón que suben al cielo; el último, con la cámara encima (↓↘→↓↘→ + puño). Invencible al inicio. 1 nivel.', 'SUPER 1 · Shoryureppa: 3 dragon uppercuts that climb to the sky; the last one with the camera up close (↓↘→↓↘→ + punch). Invincible at the start. 1 level.', 'スーパー1・昇龍裂破：天へ昇る龍のアッパー3連打。最後の一撃はアップ演出（↓↘→↓↘→＋パンチ）。発生時は無敵。ゲージ1本。'],
  ['SÚPER 1 hacia atrás · Tatsumaki Senpukyaku: tornado de patadas que avanza girando (↓↙←↓↙← + puño). 1 nivel.', 'SUPER 1 backwards · Tatsumaki Senpukyaku: a tornado of kicks that advances spinning (↓↙←↓↙← + punch). 1 level.', 'スーパー1（後ろ）・竜巻旋風脚：回転しながら進む蹴りの竜巻（↓↙←↓↙←＋パンチ）。ゲージ1本。'],
  ['NIVEL 2 · Tres golpes en secuencia: cada impacto deja al rival paralizado con la cámara encima, y el tercero lo lanza contra la pared (WALL SPLAT). ↓↘→↓↘→ + patada. 2 niveles.', 'LEVEL 2 · Three hits in sequence: every impact freezes the rival with the camera right on top, and the third sends them into the wall (WALL SPLAT). ↓↘→↓↘→ + kick. 2 levels.', 'レベル2・3連撃：各ヒットで相手を硬直させカメラが寄り、3発目で壁へ吹き飛ばす（ウォールスプラット）。↓↘→↓↘→＋キック。ゲージ2本。'],
  ['SÚPERS (1 NIVEL, SALVO INDICADO)', 'SUPERS (1 LEVEL, UNLESS STATED)', 'スーパー（指定がなければ1ゲージ）'],
  ['Espadazo', 'Sabre slash', '刀斬り'], ['SELLOS KAGE', 'KAGE SEALS', '影の印'], ['GRANADA Y TIRO', 'GRENADE & SHOT', 'グレネード＆ショット'], ['BOLA DE DULCE', 'CANDY BALL', 'キャンディボール'], ['RÁFAGA', 'FLURRY', '連打'],
  ['ZARPAZO KITSUNE', 'KITSUNE CLAWS', '狐の爪'], ['TERREMOTO', 'EARTHQUAKE', '地震'], ['PIÑATA DRIVER GIGANTE', 'GIANT PIÑATA DRIVER', 'ジャイアント・ピニャータドライバー'],
  ['¡KAGE: SUJETADO!', 'KAGE: HELD!', '影：拘束！'],
  ['PLAYER 1', 'PLAYER 1', 'プレイヤー1'], ['PLAYER 2', 'PLAYER 2', 'プレイヤー2'], ['PAUSA', 'PAUSE', 'ポーズ'], ['MUÑECO', 'DUMMY', 'ダミー'], ['VIDA Y BARRA', 'LIFE & METER', '体力とゲージ'], ['PANTALLA', 'DISPLAY', '表示'], ['GRABAR', 'RECORD', '録画'], ['JUGADOR', 'PLAYER', 'プレイヤー'],
  ['También en combate: R o CREATE. Mantén ←/→ al reiniciar para ir a una esquina.', 'Also in a fight: R or CREATE. Hold ←/→ while resetting to go to a corner.', '対戦中もR / CREATEで可能。←/→を押しながらで端へ。'],
  ['Dónde aparecen los dos luchadores al reiniciar la posición.', 'Where both fighters appear when the position is reset.', '位置リセット時に2人が現れる場所。'],
  ['Qué hace el muñeco: quieto, agachado, saltando, CPU…', 'What the dummy does: stand, crouch, jump, CPU…', 'ダミーの動作：立ち、しゃがみ、ジャンプ、CPU…'],
  ['Cuándo bloquea el muñeco tus golpes.', 'When the dummy blocks your attacks.', 'ダミーがガードするタイミング。'],
  ['Al terminar cada combo la vida y la barra vuelven a los valores de abajo.', 'After each combo, life and meter go back to the values below.', 'コンボ後、体力とゲージが下の値に戻る。'],
  ['Puños □ △ R1 · Patadas ✕ ○ R2 · Sugar Block L1 · Especial L2 · Súper L3/R3 · OPTIONS pausa.', 'Punches □ △ R1 · Kicks ✕ ○ R2 · Sugar Block L1 · Special L2 · Super L3/R3 · OPTIONS pause.', 'パンチ □ △ R1 · キック ✕ ○ R2 · シュガーブロック L1 · 必殺技 L2 · スーパー L3/R3 · OPTIONSでポーズ。'],
  ['El rival empieza aturdido en DALE DALE DALE: practica el comando de remate propio de cada piñata (aparece abajo, ficha por ficha) una y otra vez.', 'The rival starts dazed in DALE DALE DALE: practice each piñata\'s own finishing command (shown at the bottom, step by step) again and again.', '相手はダレダレダレで気絶状態から開始：各キャラ固有のフィニッシュコマンド（画面下に1つずつ表示）を何度でも練習。'],
  ['Corre hacia el rival, lo sube por los aires y lo estampa girando contra el suelo. Con el clon activo lo agarran los dos y quita 40 % más. 3 niveles.', 'Dashes at the rival, carries them into the sky and spins them down into the ground. With the clone out, both grab them for 40% more damage. 3 levels.', '相手に駆け寄り、空高く打ち上げて回転しながら地面に叩きつける。分身がいると二人で掴み、ダメージ40％増。ゲージ3本。'],
  ['Invoca un clon marioneta detrás del rival durante 6 segundos: repite cada golpe que haga Karameru y se coloca tan lejos o tan cerca como él. El clon es una pared: no puede retroceder ni saltar hacia atrás. 2 niveles.', 'Summons a puppet clone behind the rival for 6 seconds: it repeats every attack Karameru makes and stands as far or as close as Karameru does. The clone is a wall: they can\'t walk or jump back. 2 levels.', '相手の背後に6秒間操り人形の分身を呼ぶ：カラメルの攻撃をすべて真似し、本体と同じ距離に立つ。分身は壁になる：後退も後ろジャンプもできない。ゲージ2本。'],
  ['Invoca un clon marioneta detrás del rival durante 6 segundos: repite cada golpe que haga Karameru. El clon es una pared: no puede retroceder ni saltar hacia atrás. 2 niveles.', 'Summons a puppet clone behind the rival for 6 seconds: it repeats every attack Karameru makes. The clone is a wall: they can\'t walk or jump back. 2 levels.', '相手の背後に6秒間操り人形の分身を呼ぶ：カラメルの攻撃をすべて真似する。分身は壁になる：後退も後ろジャンプもできない。ゲージ2本。'],
];
const T_RULES = [   // textos con números o nombres dentro
  [/^GRABAR SLOT (\d)$/, { en: 'RECORD SLOT $1', ja: 'スロット$1 録画' }],
  [/^REPRODUCIR SLOT (\d)$/, { en: 'PLAY SLOT $1', ja: 'スロット$1 再生' }],
  [/^▶ REPRODUCIENDO SLOT (\d)$/, { en: '▶ PLAYING SLOT $1', ja: '▶ スロット$1 再生中' }],
  [/^TRIAL (\d+) \/ (\d+)  ·  (.+)$/, { en: 'TRIAL $1 / $2  ·  $3', ja: 'トライアル $1 / $2  ·  $3' }],
  [/^Golpe de pie: (.+)$/, { en: 'Standing attack: $1', ja: '立ち攻撃：$1' }],
  [/^Patada media: (.+)$/, { en: 'Medium kick: $1', ja: '中キック：$1' }],
  [/^Barrida: (.+)$/, { en: 'Sweep: $1', ja: '足払い：$1' }],
  [/^Golpe aéreo: (.+) \(salta hacia el muñeco\)$/, { en: 'Air attack: $1 (jump at the dummy)', ja: '空中攻撃：$1（ダミーへジャンプ）' }],
  [/^Especial: (.+)$/, { en: 'Special: $1', ja: '必殺技：$1' }],
  [/^Súper: (.+)$/, { en: 'Super: $1', ja: 'スーパー：$1' }],
  [/^Completados (\d+) \/ (\d+) · ESC: siguiente \/ anterior$/, { en: 'Cleared $1 / $2 · ESC: next / previous', ja: 'クリア $1 / $2 · ESC：次 / 前' }],
  [/^GRABANDO EN (\d+)$/, { en: 'RECORDING IN $1', ja: '録画開始まで $1' }],
  [/^([\d.]+) s \/ 10 s · PAUSA para terminar$/, { en: '$1 s / 10 s · PAUSE to finish', ja: '$1秒 / 10秒 · ポーズで終了' }],
  [/^◀ (.+) ▶$/, { en: '◀ $1 ▶', ja: '◀ $1 ▶' }],
  [/^(\d+) HITS$/, { en: '$1 HITS', ja: '$1 ヒット' }],
  [/^(\d+) DAÑO$/, { en: '$1 DMG', ja: '$1 ダメージ' }],
  [/^(\d+) golpes$/, { en: '$1 hits', ja: '$1 ヒット' }],
  [/^(.+) GANA$/, { en: '$1 WINS', ja: '$1 の勝ち！' }],
  [/^¡(.+) CAMPEÓN!$/, { en: '$1, CHAMPION!', ja: 'チャンピオン $1！' }],
  [/^LECCIÓN (\d+)\/(\d+) · (.+)$/, { en: 'LESSON $1/$2 · $3', ja: 'レッスン $1/$2 · $3' }],
  [/^Saltos (\d+)\/3$/, { en: 'Jumps $1/3', ja: 'ジャンプ $1/3' }],
  [/^Bloqueos (\d+)\/3$/, { en: 'Blocks $1/3', ja: 'ガード $1/3' }],
  [/^Bloqueos bajos (\d+)\/2$/, { en: 'Low blocks $1/2', ja: 'しゃがみガード $1/2' }],
  [/^Adelante (\d+)% · Atrás (\d+)%$/, { en: 'Forward $1% · Back $2%', ja: '前進 $1% · 後退 $2%' }],
  [/^Avance (.) {2}Retroceso (.)$/, { en: 'Dash $1  Back dash $2', ja: 'ダッシュ $1  バック $2' }],
  [/^Inicio (\d+) · Activo (\d+) · Recup\. (\d+)$/, { en: 'Startup $1 · Active $2 · Recovery $3', ja: '発生 $1 · 持続 $2 · 硬直 $3' }],
  [/^Daño base (\d+)$/, { en: 'Base damage $1', ja: '基本ダメージ $1' }],
  [/^Ventaja al bloqueo: (.+)$/, { en: 'On block: $1', ja: 'ガード時 $1' }],
  [/^Ventaja al impacto: (.+)$/, { en: 'On hit: $1', ja: 'ヒット時 $1' }],
  [/^Paso (\d+) · huella (\w+)$/, { en: 'Step $1 · checksum $2', ja: 'ステップ $1 · ハッシュ $2' }],
  [/^NIVELES (.*)$/, { en: 'LEVELS $1', ja: 'ゲージ $1' }],
  [/^SUPER ART (\w+) · 1 NIVEL \(MÁX\. (\d)\)$/, { en: 'SUPER ART $1 · 1 LEVEL (MAX. $2)', ja: 'スーパーアーツ $1 · ゲージ1本（最大$2）' }],
  [/^ · COMBATE (\d+) DE (\d+)$/, { en: ' · FIGHT $1 OF $2', ja: ' · 第$1戦 / 全$2戦' }],
  [/^ · NIVEL (.+)$/, { en: ' · LEVEL $1', ja: ' · レベル $1' }],
  [/^MÚS (\d+)% · EF (\d+)%$/, { en: 'MUS $1% · SFX $2%', ja: 'BGM $1% · SE $2%' }],
  [/^✓ REPETICIÓN VERIFICADA: misma huella (\w+) en el paso (\d+)$/, { en: '✓ REPLAY VERIFIED: same checksum $1 at step $2', ja: '✓ リプレイ一致：ステップ $2 でハッシュ $1' }],
  [/^✗ La repetición no coincide \((.+)\)$/, { en: '✗ Replay does not match ($1)', ja: '✗ リプレイ不一致（$1）' }],
  [/^Huella del combate: (\w+) · (\d+) pasos · semilla (\d+)$/, { en: 'Match checksum: $1 · $2 steps · seed $3', ja: '試合ハッシュ：$1 · $2 ステップ · シード $3' }],
  [/^TECLAS (J\d)$/, { en: '$1 KEYS', ja: '$1 キー設定' }],
  [/^Target: (.+)$/, { en: 'Target: $1', ja: 'ターゲット：$1' }],
  [/^Combo especial: (.+)$/, { en: 'Special combo: $1', ja: 'スペシャルコンボ：$1' }],
  [/^🎮 MANDO CONECTADO: (.+)$/, { en: '🎮 CONTROLLER CONNECTED: $1', ja: '🎮 コントローラー接続：$1' }],
  [/^DIFICULTAD (.+)$/, { en: 'DIFFICULTY $1', ja: '難易度 $1' }],
  [/^(.+) · DIFICULTAD (.+)$/,{ en: '$1 · DIFFICULTY $2', ja: '$1 · 難易度 $2' }],
  [/^(.+) \(contraataque\)$/, { en: '$1 (counter)', ja: '$1（当て身）' }],
  [/^(.+) \(derriba\)$/, { en: '$1 (knockdown)', ja: '$1（ダウン）' }],
  [/^(.+) · (AUTO|NORMAL)$/, { en: '$1 · $2', ja: '$1 · $2' }],
];
// Palabras sueltas que se reemplazan dentro de textos compuestos (nombres en katakana, J1/J2…)
const T_WORDS = { en: [[/\bJ([12])\b/g, 'P$1'], [/MUÑECO/g, 'DUMMY']], ja: [[/\bJ([12])\b/g, '$1P'], [/MUÑECO/g, 'ダミー']] };

const T_MAP = { en: new Map(), ja: new Map() };
for (const [es, en, ja] of T_ROWS) { T_MAP.en.set(es, en); T_MAP.ja.set(es, ja); }
const NAME_WORDS = T_ROWS.filter(r => /^[A-ZÑ0-9 &'-]{4,}$/.test(r[0]) && r[2] !== r[0]).sort((a, b) => b[0].length - a[0].length);
let LANG = 'es';
const T_CACHE = new Map();
function tr(s) {
  if (LANG === 'es' || s == null) return s;
  s = String(s); if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ¡¿]/.test(s)) return s;
  const key = LANG + '|' + s; if (T_CACHE.has(key)) return T_CACHE.get(key);
  const M = T_MAP[LANG]; let out = M.get(s);
  if (out === undefined) {
    const trim = s.trim();
    if (trim !== s && M.has(trim)) out = s.replace(trim, M.get(trim));
  }
  if (out === undefined) for (const [re, rep] of T_RULES) {
    const m = s.match(re); if (!m) continue;
    out = rep[LANG].replace(/\$(\d)/g, (_, i) => tr(m[+i]));
    break;
  }
  if (out === undefined && s.includes(' · ')) {   // texto compuesto: se traduce cada parte
    const parts = s.split(' · ');
    if (parts.length > 1) out = parts.map(p => { const t = p.trim(); return t ? p.replace(t, tr(t)) : p; }).join(' · ');
  }
  if (out === undefined) {
    out = s;
    for (const [re, rep] of T_WORDS[LANG]) out = out.replace(re, rep);
    if (LANG === 'ja') for (const [es, , ja] of NAME_WORDS) if (out.includes(es)) out = out.split(es).join(ja);
  }
  T_CACHE.set(key, out); return out;
}

/* ---------- Traducción automática de la página ---------- */
const T_ORIG = new WeakMap();
function trNode(n) {
  const cur = n.nodeValue, o = T_ORIG.get(n);
  const src = (o && cur === o.out) ? o.src : cur;
  const out = tr(src);
  T_ORIG.set(n, { src, out });
  if (cur !== out) n.nodeValue = out;
}
function trTree(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (n.nodeValue.trim()) trNode(n);
}
const T_OBS = new MutationObserver(list => {
  for (const m of list) {
    if (m.type === 'characterData') { if (m.target.nodeValue.trim()) trNode(m.target); }
    else m.addedNodes.forEach(n => n.nodeType === 3 ? (n.nodeValue.trim() && trNode(n)) : n.nodeType === 1 && trTree(n));
  }
});
function setLang(l) {
  LANG = LANGS.some(x => x.id === l) ? l : 'es';
  SET.lang = LANG; try { saveSettings(); } catch (e) {}
  document.documentElement.lang = LANG;
  T_CACHE.clear(); trTree(document.getElementById('root'));
}
T_OBS.observe(document.getElementById('root'), { childList: true, subtree: true, characterData: true });
LANG = (SET && SET.lang) || 'es'; document.documentElement.lang = LANG;
