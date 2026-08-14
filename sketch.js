/*
 * Coffee Music / p5.js
 * 3:4 高留白画布、45°俯视宝蓝咖啡杯、黑胶液面与勺形唱针。
 * 视觉关键词：细线、半透明、微粒、轻微蓝光、克制的编辑排版。
 *
 * 调参方式：
 * 1. 直接修改下方 PARAMS 的 value；
 * 2. 在页面右侧拖动实时滑杆。
 */

const PARAMS = {
  tilt:       { label: "俯视压扁", value: 0.42, min: 0.42, max: 0.82, step: 0.01 },
  recordSize: { label: "唱片大小", value: 0.91, min: 0.62, max: 0.91, step: 0.01 },
  coverSize:  { label: "封面大小", value: 0.72, min: 0.35, max: 0.82, step: 0.01 },
  spinSpeed:  { label: "唱片转速", value: -1.20, min: -1.2, max: 1.2, step: 0.01 },
  cupScale:   { label: "杯子大小", value: 0.45, min: 0.35, max: 1.25, step: 0.01 },
  handleSize: { label: "杯把大小", value: 1.08, min: 0.78, max: 1.35, step: 0.01 },
  spoonAngle: { label: "勺柄角度", value: -46, min: -68, max: -25, step: 1 },
  tonearmX:   { label: "唱针右移", value: 68, min: 0, max: 130, step: 1 },
  blueHue:    { label: "杯身蓝色", value: 224, min: 200, max: 245, step: 1 },
  threads:    { label: "声线密度", value: 34, min: 4, max: 34, step: 1 },
  noteCount:  { label: "音符数量", value: 24, min: 0, max: 80, step: 1 },
  noteSpeed:  { label: "飘动速度", value: 1.00, min: 0.20, max: 3.00, step: 0.05 },
  glow:       { label: "蓝光强度", value: 0.34, min: 0, max: 0.8, step: 0.01 },
  grain:      { label: "纸张颗粒", value: 0.80, min: 0, max: 0.8, step: 0.01 }
};

const W = 750;
const H = 1000;
let albumCover;
let nativeAlbumCover;
let paperGrain;
let spin = 0;
let spinning = true;
let controls = {};
let musicNotes = [];

function preload() {
  // 将用户提供的专辑图放在项目根目录，作为唱片中心封面。
  albumCover = loadImage(
    "album-cover.jpg",
    () => {},
    () => console.warn("未找到 album-cover.jpg，将显示蓝色占位封面。")
  );
}

function setup() {
  const cnv = createCanvas(W, H);
  cnv.parent("canvas-wrap");
  pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
  angleMode(DEGREES);
  colorMode(HSB, 360, 100, 100, 1);
  imageMode(CENTER);
  strokeCap(ROUND);
  strokeJoin(ROUND);

  // 原生 <img> 可在直接打开 HTML 时提供更稳定的本地图片来源。
  nativeAlbumCover = document.querySelector("#album-cover-source");

  createControls();
  createPaperGrain();
}

function draw() {
  readControls();
  background(45, 4, 97); // 接近白色的暖灰纸张

  drawBackdrop();
  drawSoundThreads();

  // 整组杯具放在画面偏下位置，保留海报式负空间。
  push();
  translate(W * 0.50, H * 0.59);
  scale(PARAMS.cupScale.value);
  drawCupShadow();
  drawHandleBack();
  drawCupBody();
  drawRecordSurface();
  drawSpoonTonearm();
  drawCupRimHighlight();
  pop();

  // 音符从黑胶表面飘出，并在上方展开成倒三角。
  updateAndDrawMusicNotes();

  // 纸张颗粒最后叠加，让矢量图形也带有印刷质感。
  tint(0, 0, 100, PARAMS.grain.value);
  image(paperGrain, W / 2, H / 2);
  noTint();

  if (spinning) spin += PARAMS.spinSpeed.value;
}

function drawBackdrop() {
  // 极淡的坐标线使画面接近生成艺术手稿，而不是实体桌面。
  noFill();
  stroke(220, 14, 52, 0.055);
  strokeWeight(0.7);
  line(48, 171, W - 48, 171);
  line(48, H - 70, W - 48, H - 70);
  line(48, 171, 48, H - 70);

  // 右上角仅保留一个近乎消失的蓝色圆雾。
  noStroke();
  for (let r = 340; r > 40; r -= 18) {
    fill(PARAMS.blueHue.value, 35, 100, 0.0018 * PARAMS.glow.value);
    ellipse(W * 0.79, H * 0.23, r, r);
  }

  // 杯底周围的同心声波使用极细线，不再画厚重桌面阴影。
  noFill();
  for (let i = 0; i < 7; i++) {
    stroke(PARAMS.blueHue.value, 35, 58, 0.045 - i * 0.0045);
    strokeWeight(0.65);
    ellipse(W * 0.50, H * 0.80, 420 + i * 42, 105 + i * 11);
  }
}

function drawSoundThreads() {
  // 从唱片背后向上生长的纤细声线，呼应参考图中的节点网络与羽毛线稿。
  push();
  translate(W * 0.50, H * 0.59);
  noFill();

  const count = floor(PARAMS.threads.value);
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const baseX = map(i, 0, max(1, count - 1), -185, 195);
    const phase = i * 29.7;
    const warm = i % 5 === 0;
    stroke(warm ? 350 : PARAMS.blueHue.value, warm ? 28 : 48, warm ? 72 : 80, 0.11);
    strokeWeight(i % 4 === 0 ? 0.9 : 0.55);

    beginShape();
    for (let j = 0; j <= 14; j++) {
      const t = j / 14;
      const x = baseX * (1 - t * 0.70)
        + side * sin(phase + t * 310 + frameCount * 0.08) * (8 + 24 * t);
      const y = -125 - t * (135 + (i % 6) * 12);
      curveVertex(x, y);
      if (j > 3 && (j + i) % 7 === 0) {
        push();
        noStroke();
        fill(warm ? 350 : PARAMS.blueHue.value, 45, 82, 0.22);
        ellipse(x, y, 2.4, 2.4);
        pop();
      }
    }
    endShape();
  }
  pop();
}

function updateAndDrawMusicNotes() {
  const targetCount = floor(PARAMS.noteCount.value);

  // 参数增加时立即补足粒子；首次载入使用错开的进度，避免逐个等待生成。
  while (musicNotes.length < targetCount) {
    musicNotes.push(createMusicNote(random(0, 0.96)));
  }
  if (musicNotes.length > targetCount) {
    musicNotes.length = targetCount;
  }

  // 起点与当前杯子大小联动，始终落在黑胶液面附近。
  const originX = W * 0.50;
  const originY = H * 0.59 - 92 * PARAMS.tilt.value * PARAMS.cupScale.value;
  const maxSpread = 215 * PARAMS.cupScale.value;
  const riseDistance = 365;
  const dt = min(deltaTime || 16.67, 40) / 16.67;

  push();
  textAlign(CENTER, CENTER);
  textFont("Georgia");

  for (const note of musicNotes) {
    // 只有唱片处于播放状态时，音符才继续上升。
    if (spinning) {
      note.progress += 0.0027 * PARAMS.noteSpeed.value * dt * note.speedRatio;
    }
    if (note.progress >= 1) resetMusicNote(note);

    const t = note.progress;
    const spread = pow(t, 0.88); // 越往上，横向展开得越明显。
    const sway = sin(note.phase + t * 520) * (3 + 12 * t);
    const x = originX + note.side * maxSpread * spread + sway;
    const y = originY - t * (riseDistance + note.extraLift);

    // 刚出现时很小，随高度持续放大；顶部轻柔消散。
    const size = lerp(6, 38 + note.sizeOffset, pow(t, 0.78));
    const fadeIn = constrain(t / 0.10, 0, 1);
    const fadeOut = constrain((1 - t) / 0.22, 0, 1);
    const alpha = 0.84 * fadeIn * fadeOut;

    push();
    translate(x, y);
    rotate(note.rotation + sin(note.phase + t * 180) * 7);
    noStroke();
    fill(PARAMS.blueHue.value, 88, 91, alpha);
    textSize(size);
    text(note.glyph, 0, 0);

    // 极淡的蓝色光晕保持宝蓝音符的清亮感。
    fill(PARAMS.blueHue.value - 5, 42, 100, alpha * PARAMS.glow.value * 0.18);
    textSize(size + 2.5);
    text(note.glyph, 0, 0);
    pop();
  }
  pop();
}

function createMusicNote(initialProgress = 0) {
  const note = {};
  resetMusicNote(note);
  note.progress = initialProgress;
  return note;
}

function resetMusicNote(note) {
  const glyphs = ["♪", "♫", "♩", "♬"];
  note.progress = 0;
  note.side = random(-1, 1);
  note.phase = random(360);
  note.rotation = random(-18, 18);
  note.extraLift = random(-22, 42);
  note.sizeOffset = random(-5, 8);
  note.speedRatio = random(0.82, 1.18);
  note.glyph = random(glyphs);
}

function drawCupShadow() {
  noStroke();

  // 只有一层轻到几乎不可见的蓝灰阴影，保持高亮留白。
  for (let i = 11; i >= 0; i--) {
    fill(220, 25, 36, 0.003 + i * 0.0018);
    ellipse(22, 230, 395 + i * 13, 72 + i * 5);
  }
}

function drawHandleBack() {
  // 杯把向右充分展开，确保不会被杯身遮没。
  push();
  translate(282, 82);
  rotate(-5);
  scale(PARAMS.handleSize.value);

  // 两个连接耳位于杯身后方，让杯把与杯体连成完整结构。
  noStroke();
  fill(PARAMS.blueHue.value + 2, 88, 78);
  ellipse(-88, -43, 82, 42);
  ellipse(-88, 43, 82, 42);

  // 不透明宝蓝外形与干净内孔组成明确的 C 形杯把。
  fill(PARAMS.blueHue.value, 82, 92);
  ellipse(0, 0, 224, 142);

  // 高明度蓝色内圈制造清透釉面，而不是透明材质。
  fill(PARAMS.blueHue.value - 5, 52, 100);
  ellipse(-4, -2, 172, 101);
  fill(45, 4, 97);
  ellipse(-9, -4, 145, 79);

  noFill();
  stroke(PARAMS.blueHue.value, 70, 92, 0.13);
  strokeWeight(12);
  arc(-2, 0, 199, 120, 202, 338);
  stroke(PARAMS.blueHue.value - 8, 32, 100, 0.72);
  strokeWeight(2.5);
  arc(-3, -5, 207, 126, 202, 326);
  pop();
}

function drawCupBody() {
  const hue = PARAMS.blueHue.value;

  // 杯体使用完全不透明的高明度宝蓝；“通透”来自釉面色阶，而非透明度。
  noStroke();
  fill(hue, 82, 92);
  beginShape();
  vertex(-255, -30);
  bezierVertex(-250, 88, -210, 212, -135, 248);
  bezierVertex(-42, 290, 89, 284, 174, 238);
  bezierVertex(229, 207, 254, 83, 255, -30);
  endShape(CLOSE);

  // 左侧深蓝釉色建立实体体积。
  fill(hue + 5, 94, 67);
  beginShape();
  vertex(-255, -28);
  bezierVertex(-245, 88, -210, 218, -126, 250);
  bezierVertex(-74, 270, -34, 276, 8, 276);
  bezierVertex(-110, 202, -129, 72, -116, -48);
  endShape(CLOSE);

  // 右侧亮带以浅蓝实色叠加，保持陶瓷表面的清亮感。
  fill(hue - 8, 50, 100, 0.72);
  beginShape();
  vertex(109, -55);
  bezierVertex(178, 6, 193, 139, 137, 231);
  bezierVertex(170, 213, 208, 181, 224, 112);
  bezierVertex(243, 33, 239, -11, 230, -43);
  endShape(CLOSE);

  // 细密杯壁经线只作为釉面纹理，不会透出背景。
  noFill();
  for (let i = 0; i <= 34; i++) {
    const x = map(i, 0, 34, -242, 242);
    const edge = abs(x) / 242;
    const bottomX = x * (0.60 + 0.14 * edge);
    const bottomY = 246 + 30 * (1 - edge * edge);
    stroke(hue + (i % 3 - 1) * 3, 50, 100, 0.10 + (i % 5 === 0 ? 0.07 : 0));
    strokeWeight(i % 5 === 0 ? 0.9 : 0.48);
    bezier(x, -29, x * 1.02, 80, bottomX * 1.04, 205, bottomX, bottomY);
  }

  // 杯身外轮廓与杯底只用极细蓝线收口。
  stroke(hue, 84, 70, 0.62);
  strokeWeight(1.25);
  noFill();
  beginShape();
  vertex(-255, -30);
  bezierVertex(-250, 88, -210, 212, -135, 248);
  bezierVertex(-42, 290, 89, 284, 174, 238);
  bezierVertex(229, 207, 254, 83, 255, -30);
  endShape();
  arc(13, 222, 310, 74, 4, 176);
}

function drawRecordSurface() {
  const flatten = PARAMS.tilt.value;
  const discR = 236 * PARAMS.recordSize.value;

  push();
  scale(1, flatten);

  // 杯口是完全不透明的实体陶瓷环。
  noStroke();
  fill(PARAMS.blueHue.value + 3, 90, 74);
  ellipse(0, -80, 530, 530);

  // 浅蓝内层是釉面色阶，不使用透明度。
  fill(PARAMS.blueHue.value - 6, 54, 100);
  ellipse(0, -81, 510, 510);

  // 内缘再用深宝蓝收口，让杯壁厚度清晰可见。
  fill(PARAMS.blueHue.value + 4, 94, 56);
  ellipse(0, -79, 479, 479);

  noFill();
  stroke(PARAMS.blueHue.value - 8, 36, 100);
  strokeWeight(3.5);
  ellipse(0, -80, 526, 526);
  stroke(PARAMS.blueHue.value - 8, 40, 100);
  strokeWeight(4.5);
  arc(0, -83, 510, 510, 190, 345);

  // 咖啡仅露出一道细褐线，避免抢走黑胶主体。
  noFill();
  stroke(24, 58, 24, 0.36);
  strokeWeight(4);
  ellipse(0, -79, discR * 2 + 18, discR * 2 + 18);

  push();
  translate(0, -79);
  rotate(spin);

  // 黑胶本体。
  noStroke();
  fill(225, 18, 7, 0.94);
  ellipse(0, 0, discR * 2);

  // 交替明暗弧线表现密集沟槽。
  noFill();
  for (let r = discR - 7; r > discR * 0.44; r -= 6.5) {
    const light = 14 + 7 * sin(r * 0.17 + spin * 0.6);
    stroke(220, 16, light, 0.56);
    strokeWeight(0.72);
    ellipse(0, 0, r * 2);
  }

  // 随唱片旋转的柔和高光。
  noStroke();
  fill(PARAMS.blueHue.value, 45, 92, 0.05 + PARAMS.glow.value * 0.10);
  arc(0, 0, discR * 1.86, discR * 1.86, 205, 283, PIE);
  fill(0, 0, 100, 0.025);
  arc(0, 0, discR * 1.72, discR * 1.72, 20, 72, PIE);

  // 黑胶中心直接展示用户提供的专辑封面，尺寸可实时调节。
  drawAlbumLabel(discR * PARAMS.coverSize.value);
  pop();
  pop();
}

function drawAlbumLabel(radius) {
  // 使用 Canvas clipping 将方形图片裁成圆形专辑标签。
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  if (nativeAlbumCover?.complete && nativeAlbumCover.naturalWidth > 1) {
    // 优先绘制原生图片：本地 file:// 与 http:// 预览均可使用。
    const srcRatio = nativeAlbumCover.naturalWidth / nativeAlbumCover.naturalHeight;
    const size = radius * 2;
    let dw = size;
    let dh = size;
    if (srcRatio > 1) dw = size * srcRatio;
    else dh = size / srcRatio;
    ctx.drawImage(nativeAlbumCover, -dw / 2, -dh / 2, dw, dh);
  } else if (albumCover && albumCover.width > 1) {
    // p5 图片作为服务端预览时的第二重兜底。
    const srcRatio = albumCover.width / albumCover.height;
    const size = radius * 2;
    let dw = size;
    let dh = size;
    if (srcRatio > 1) dw = size * srcRatio;
    else dh = size / srcRatio;
    image(albumCover, 0, 0, dw, dh);
  } else {
    noStroke();
    fill(218, 90, 58);
    rect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();

  // 明显的浅色标签边框将蓝色封面与黑胶、蓝杯分隔开。
  noFill();
  stroke(45, 7, 98, 0.92);
  strokeWeight(5);
  ellipse(0, 0, radius * 2);
  stroke(220, 18, 30, 0.48);
  strokeWeight(1.2);
  ellipse(0, 0, radius * 2 - 8);

  // 标签中心孔。
  noStroke();
  fill(45, 12, 84);
  ellipse(0, 0, 8);
  fill(225, 20, 10);
  ellipse(0, 0, 3.5);
}

function drawSpoonTonearm() {
  const flatten = PARAMS.tilt.value;
  const angle = PARAMS.spoonAngle.value;

  push();
  // 整条唱针臂向杯口右侧偏移，针尖落在右半边的黑胶沟槽。
  translate(PARAMS.tonearmX.value, -79 * flatten);
  rotate(angle);

  // 调羹部分沉入液面并隐藏，只显示兼作唱针臂的直柄段。
  const handleStart = 84;
  const handleEnd = 310;

  // 可见唱针臂的轻微投影落在黑胶表面。
  noFill();
  stroke(225, 18, 20, 0.09);
  strokeWeight(10);
  line(handleStart, 7, handleEnd, 7);

  // 三根共轴窄线形成笔直银色唱针臂。
  stroke(215, 7, 54, 0.75);
  strokeWeight(7);
  line(handleStart, 2, handleEnd, 2);
  stroke(210, 4, 96, 0.92);
  strokeWeight(3.6);
  line(handleStart, 0, handleEnd, 0);
  stroke(PARAMS.blueHue.value, 22, 92, 0.48);
  strokeWeight(0.8);
  line(handleStart, -2, handleEnd, -2);

  // 唱针位于可见直柄的起点，针尖恰好落在黑胶沟槽。
  noStroke();
  fill(220, 12, 18);
  triangle(76, 2, 91, 2, 84, 17);
  fill(4, 72, 72);
  ellipse(84, 17, 5, 5);

  // 直柄外端用细小圆帽收口。
  noStroke();
  fill(210, 6, 78);
  ellipse(handleEnd, 1, 8, 8);
  pop();
}

function drawCupRimHighlight() {
  // 最前方使用厚实不透明弧边压住唱片，明确实体杯口层级。
  noFill();
  stroke(PARAMS.blueHue.value + 3, 91, 66);
  strokeWeight(13);
  arc(0, -79, 510, 510 * PARAMS.tilt.value, 8, 172);

  // 亮蓝细线只是实体釉面上的反光。
  stroke(PARAMS.blueHue.value - 8, 38, 100);
  strokeWeight(4.5);
  arc(0, -82, 502, 502 * PARAMS.tilt.value, 14, 78);
  strokeWeight(2);
  arc(0, -76, 486, 486 * PARAMS.tilt.value, 103, 168);
}

function createPaperGrain() {
  // 颗粒图只生成一次；透明度很低，仅打破纯数字白底。
  paperGrain = createGraphics(W, H);
  paperGrain.pixelDensity(1);
  paperGrain.loadPixels();
  for (let i = 0; i < paperGrain.pixels.length; i += 4) {
    const v = random(100, 210);
    paperGrain.pixels[i] = v;
    paperGrain.pixels[i + 1] = v;
    paperGrain.pixels[i + 2] = v;
    paperGrain.pixels[i + 3] = random(2, 10);
  }
  paperGrain.updatePixels();
}

function createControls() {
  const panel = document.querySelector("#controls");

  Object.entries(PARAMS).forEach(([key, p]) => {
    const row = document.createElement("div");
    row.className = "control";
    row.innerHTML = `<label for="${key}"><span>${p.label}</span><output>${p.value}</output></label>`;

    const slider = document.createElement("input");
    slider.type = "range";
    slider.id = key;
    slider.min = p.min;
    slider.max = p.max;
    slider.step = p.step;
    slider.value = p.value;
    row.appendChild(slider);
    panel.appendChild(row);

    controls[key] = { slider, output: row.querySelector("output") };
  });
}

function readControls() {
  Object.entries(controls).forEach(([key, ui]) => {
    PARAMS[key].value = Number(ui.slider.value);
    ui.output.textContent = Number(ui.slider.value).toFixed(PARAMS[key].step < 1 ? 2 : 0);
  });
}

function keyPressed() {
  if (key === " " ) spinning = !spinning;
  if (key === "h" || key === "H") {
    const panel = document.querySelector("#controls");
    panel.hidden = !panel.hidden;
  }
  if (key === "s" || key === "S") saveCanvas("coffee-music", "png");
}
