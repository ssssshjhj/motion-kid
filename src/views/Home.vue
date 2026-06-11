<template>
  <div class="app">

    <!-- ========== 课程大厅模式 ========== -->
    <div v-if="viewState === 'lobby'" class="lobby">
      <h1>🏠 课程大厅</h1>

      <div class="lobby-nav">
  <router-link to="/records" class="nav-link">📊 我的训练记录</router-link>
  <router-link to="/admin" class="nav-link">⚙️ 课程管理后台</router-link>
</div>

<div class="record-entry">
  <button class="record-btn" @click="startStandaloneRecording">🎬 录制新课程</button>
</div>

     
      <div class="course-grid">
        <div
          v-for="(course, index) in courses"
          :key="index"
          class="course-card"
          @click="goToCourseDetail(index)"
        >
          <div class="course-icon">
  <img v-if="course.cover" :src="course.cover" class="course-cover-img" />
  <span v-else>🎮</span>
</div>
          <div class="course-name">{{ course.name }}</div>
          <div class="course-difficulty" :class="course.difficulty">
            {{ difficultyText(course.difficulty) }}
          </div>
          <div class="course-frames">{{ course.frames }} 帧</div>
        </div>
        <div v-if="courses.length === 0" class="empty-hint">
          还没有课程，请先去 <router-link to="/admin">管理后台</router-link> 上传标准动作
        </div>
      </div>
    </div>


    <!-- ========== 课程详情模式 ========== -->
<div v-if="viewState === 'detail'" class="detail">
  <button @click="backToLobby" class="back-btn">← 返回大厅</button>
  <h1>{{ currentCourse?.name }}</h1>
  <div class="detail-info">
    <div>难度：{{ difficultyText(currentCourse?.difficulty) }}</div>
    <div>帧数：{{ currentCourse?.frames }}</div>
  </div>
  <button class="start-btn" @click="enterChallenge">🎬 开始挑战</button>
  <button class="teach-btn" @click="enterTeachMode">📖 开始学习</button>
  <!-- 标准动作预览 -->
<div class="preview-section">
  <h3>📺 标准动作预览</h3>
  <canvas ref="previewCanvas" class="preview-canvas"></canvas>
  <div class="preview-controls">
    <button @click="togglePreview">{{ previewPlaying ? '⏸️ 暂停' : '▶️ 播放' }}</button>
    <span>{{ previewFrame }} / {{ previewTotalFrames }} 帧</span>
  </div>
</div>
</div>


    <!-- ========== 体感挑战模式  启 ========== -->
    <div v-if="viewState === 'challenge'" class="challenge">
  <div class="challenge-header">
    <button @click="backToLobby" class="back-btn">← 返回大厅</button>
    <h2>{{ currentCourse?.name || '体感挑战' }}</h2>
    <div v-if="challengeState === 'playing'" class="timer">⏱ {{ remainingSeconds }}s</div>
  </div>

  <!-- 未开始状态：显示开始按钮 -->
  <div v-if="challengeState === 'idle'" class="start-area">
    <button class="start-btn" @click="startCountdown">🎬 开始挑战</button>
  </div>

  <!-- 倒计时状态 -->
  <div v-if="challengeState === 'countdown'" class="countdown-overlay">
    <div class="countdown-number">{{ countdownNumber }}</div>
  </div>

  <!-- 进行中状态 -->
  <div v-if="challengeState === 'playing' || challengeState === 'countdown'" class="container">
    <div class="video-wrapper">
      <video ref="video" autoplay playsinline></video>
      <canvas ref="canvas"></canvas>
      <canvas ref="effectCanvas" class="effect-canvas"></canvas>
    </div>
    <div class="panel">
      <div class="score-area">
        <div class="score-label">当前分数</div>
        <div class="score-value">{{ score }}</div>
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: score + '%' }"></div>
        </div>
        <div class="score-hint" :class="scoreClass">{{ scoreHint }}</div>
      </div>
    </div>
  </div>

  <!-- 结果面板 -->
  <div v-if="challengeState === 'finished'" class="result-panel">
    <h2>🎉 挑战结束！</h2>
    <div class="result-score">{{ finalScore }} 分</div>
    <div class="result-stars">{{ finalStars }}</div>
    <div class="result-detail">平均分：{{ avgScore }} | 最高分：{{ maxScore }}</div>
    <button class="start-btn" @click="backToLobby">返回大厅</button>
  </div>
</div>
<!-- ========== 体感挑战模式 终 ========== -->

<!-- 教学模式 启 -->
<div v-if="viewState === 'teach'" class="challenge">
  <div class="challenge-header">
    <button @click="exitTeachMode" class="back-btn">← 返回详情</button>
    <h2>{{ currentCourse?.name || '学习模式' }}</h2>
  </div>
  <div class="container">
    <div class="video-wrapper">
      <video ref="video" autoplay playsinline></video>
      <canvas ref="canvas"></canvas>
      <canvas ref="effectCanvas" class="effect-canvas"></canvas>
    </div>
    <div class="teach-panel">
      <div class="teach-hint" :class="teachHintClass">{{ teachHint }}</div>
    </div>
  </div>
</div>
<!-- 教学模式 终 -->

<!-- 独立录制模式 启 -->
<div v-if="viewState === 'record'" class="challenge">
  <div class="challenge-header">
    <button @click="stopStandaloneRecording" class="back-btn">← 返回大厅</button>
    <h2>录制新课程</h2>
  </div>
  <div class="container">
    <div class="video-wrapper">
      <video ref="video" autoplay playsinline></video>
      <canvas ref="canvas"></canvas>
    </div>
    <div class="record-controls">
      <button v-if="!recording" @click="startRecording" class="start-btn">🔴 开始录制</button>
      <button v-else @click="stopRecordingAndSave" class="start-btn" style="background:#f44336;">⏹️ 停止录制并保存</button>
      <span v-if="recording" class="record-timer">录制中... {{ recordedFrames }} 帧</span>
    </div>
  </div>
</div>
<!-- 独立录制模式 终 -->

  </div>
</template>

<script setup>

// ==================== 模板引用 ====================
const video = ref(null);
const canvas = ref(null);

// ==================== 状态变量 ====================
let pose;
let animationFrameId;
let lastLandmarks = null;
// 标准动作预览相关
const previewCanvas = ref(null);
const previewPlaying = ref(false);
const previewFrame = ref(0);
const previewTotalFrames = ref(0);
let previewAnimationId = null;
let currentPreviewSequence = [];


const teachHint = ref('跟着老师做动作吧～');
const teachHintClass = ref('waiting');

import { ref, onMounted, onBeforeUnmount, computed, watch, nextTick } from 'vue';


import { useRouter, useRoute } from 'vue-router';

const router = useRouter();
const route = useRoute();

let referenceSequence = [];

// 视图状态：lobby（大厅） / detail（课程详情） / challenge（挑战）
const viewState = ref('lobby');
const teachState = ref(false); // 是否处于教学模式

//挑战模式（启）

// 挑战流程状态
const challengeState = ref('idle'); // idle / countdown / playing / finished
const countdownNumber = ref(3);
const totalSeconds = 30; // 总挑战时长（秒），可后续改为根据课程长度设定
const remainingSeconds = ref(totalSeconds);
let challengeTimer = null;
let countdownTimer = null;

// 成绩记录
const finalScore = ref(0);
const finalStars = ref('');
const avgScore = ref(0);
const maxScore = ref(0);
let scoreHistory = []; // 暂存本次所有帧分数，用于计算平均/最高

//挑战模式（终）

//挑战流程（启）

// 开始倒计时
function startCountdown() {
  challengeState.value = 'countdown';
  countdownNumber.value = 3;
  countdownTimer = setInterval(() => {
    countdownNumber.value--;
    if (countdownNumber.value <= 0) {
      clearInterval(countdownTimer);
      startPlaying();
    }
  }, 1000);
}

// 开始正式挑战
function startPlaying() {
  challengeState.value = 'playing';
  remainingSeconds.value = totalSeconds;
  scoreHistory = [];
  // 启动计时器
  challengeTimer = setInterval(() => {
    remainingSeconds.value--;
    if (remainingSeconds.value <= 0) {
      finishChallenge();
    }
  }, 1000);
}

// 结束挑战
function finishChallenge() {
  challengeState.value = 'finished';
  clearInterval(challengeTimer);
  // 计算最终成绩
  if (scoreHistory.length > 0) {
    avgScore.value = Math.round(scoreHistory.reduce((a, b) => a + b, 0) / scoreHistory.length);
    maxScore.value = Math.max(...scoreHistory);
    finalScore.value = avgScore.value; // 以平均分为主
  } else {
    finalScore.value = score.value; // 万一没记录，用当前分数
  }
  // 生成星星
  if (finalScore.value >= 90) finalStars.value = '⭐⭐⭐';
  else if (finalScore.value >= 70) finalStars.value = '⭐⭐';
  else if (finalScore.value >= 50) finalStars.value = '⭐';
  else finalStars.value = '💪 继续努力';

  // 保存成绩到 localStorage
  saveResult();
}

// 保存成绩
function saveResult() {
  const records = JSON.parse(localStorage.getItem('challengeRecords') || '[]');
  records.push({
    course: currentCourse.value?.name || '未知课程',
    score: finalScore.value,
    stars: finalStars.value,
    avg: avgScore.value,
    max: maxScore.value,
    time: new Date().toLocaleString(),
  });
  // 只保留最近 50 条
  if (records.length > 50) records.shift();
  localStorage.setItem('challengeRecords', JSON.stringify(records));
}

//挑战流程（终）

//独立录制 启
// 进入独立录制模式
function startStandaloneRecording() {
  viewState.value = 'record';
  // 加载一个空的课程序列，避免评分干扰
  referenceSequence = [];
  // 清空录制缓冲
  recordBuffer = [];
  recordedFrames.value = 0;
  recording.value = false;
  // 启动摄像头
  nextTick(() => {
    startCameraForChallenge(); // 复用摄像头启动
  });
}

// 从录制模式返回大厅
function stopStandaloneRecording() {
  cleanupCamera();
  viewState.value = 'lobby';
}

//独立录制 终

// 当前模式：lobby（大厅）或 challenge（挑战）
//const mode = ref('lobby');
// 课程列表
const courses = ref([]);
// 当前挑战的课程索引
const currentCourseIndex = ref(null);

// 加载所有课程
function loadAllCourses() {
  const saved = localStorage.getItem('courses');
  courses.value = saved ? JSON.parse(saved) : [];
}
loadAllCourses();

function enterTeachMode() {
  // 重置所有挑战相关状态
  score.value = 0;
  finalScore.value = 0;
  scoreHistory = [];
  currentGuidance = '';
  challengeState.value = 'idle';
  teachState.value = true;
  viewState.value = 'teach';
  loadCourseForChallenge(currentCourseIndex.value);
  nextTick(() => {
    startCameraForChallenge();
  });
}

function exitTeachMode() {
  cleanupCamera();
  teachState.value = false;
  viewState.value = 'detail';
}


function loadCourseForChallenge(index) {
  const saved = localStorage.getItem('courses');
  const allCourses = saved ? JSON.parse(saved) : [];
  if (allCourses[index] && allCourses[index].sequence) {
    referenceSequence = allCourses[index].sequence;
    console.log('加载课程：', allCourses[index].name);
  } 
  else {

  }
}

function startChallenge(index) {
  console.log('点击了课程卡片，索引:', index);  // 调试用，看控制台是否输出
  router.push({ path: '/', query: { mode: 'challenge', course: index } });
}

function backToLobby() {
  cleanupCamera();
  score.value = 0;
  finalScore.value = 0;
  scoreHistory = [];
  userSequence.length = 0;
  viewState.value = 'lobby';
}

// 抽取摄像头清理逻辑，方便复用
function cleanupCamera() {

  teachState.value = false;
teachHint.value = '跟着老师做动作吧～';

  // 清除计时器
  if (challengeTimer) {
    clearInterval(challengeTimer);
    challengeTimer = null;
  }
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
  // 重置挑战状态
  challengeState.value = 'idle';

  // 停止摄像头和动画
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  if (pose) {
    pose.close();
    pose = null;
  }
  if (video.value && video.value.srcObject) {
    video.value.srcObject.getTracks().forEach(track => track.stop());
    video.value.srcObject = null;
  }

    // 清理预览动画
  if (previewAnimationId) {
    cancelAnimationFrame(previewAnimationId);
    previewAnimationId = null;
  }
  previewPlaying.value = false;
}

function difficultyText(difficulty) {
  const map = { easy: '⭐ 简单', medium: '⭐⭐ 中等', hard: '⭐⭐⭐ 困难' };
  return map[difficulty] || difficulty;
}

const currentCourse = computed(() => {
  if (currentCourseIndex.value !== null && courses.value[currentCourseIndex.value]) {
    return courses.value[currentCourseIndex.value];
  }
  return null;
});

//新加（底）

function startPreviewAnimation() {
  if (!previewCanvas.value || currentPreviewSequence.length === 0) return;

  const canv = previewCanvas.value;
  canv.width = 400;
  canv.height = 400;  // 增大高度，给腿部留空间
  const ctx = canv.getContext('2d');

  // 简化后的连接关系：仅身体和四肢
  const SIMPLE_CONNECTIONS = [
    [11, 12], // 双肩
    [11, 13], [13, 15], // 左臂
    [12, 14], [14, 16], // 右臂
    [11, 23], [12, 24], // 肩到髋
    [23, 24], // 髋部连线
    [23, 25], [25, 27], [27, 29], [29, 31], // 左腿
    [24, 26], [26, 28], [28, 30], [30, 32]  // 右腿
  ];

  function drawFrame() {
    if (!previewPlaying.value) {
      previewAnimationId = requestAnimationFrame(drawFrame);
      return;
    }

    ctx.clearRect(0, 0, canv.width, canv.height);
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canv.width, canv.height);

    const frameData = currentPreviewSequence[previewFrame.value];
    if (frameData && frameData.length >= 33) {
      // 动态计算边界，自动适配缩放
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of frameData) {
        if (p && p.visibility !== 0) {
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
      }
      
      // 如果没有有效点，跳过本帧
      if (minX === Infinity) return;

      const rangeX = maxX - minX || 1;
      const rangeY = maxY - minY || 1;
      const scale = Math.min(canv.width / rangeX, canv.height / rangeY) * 0.8;
      const offsetX = (canv.width - (minX + maxX) * scale) / 2;
      const offsetY = (canv.height - (minY + maxY) * scale) / 2;

      ctx.strokeStyle = '#00ffcc';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#ff6b6b';

      // 绘制简化连接线
      for (const [i, j] of SIMPLE_CONNECTIONS) {
        const p1 = frameData[i];
        const p2 = frameData[j];
        if (p1 && p2 && p1.visibility !== 0 && p2.visibility !== 0) {
          ctx.beginPath();
          ctx.moveTo(p1.x * scale + offsetX, p1.y * scale + offsetY);
          ctx.lineTo(p2.x * scale + offsetX, p2.y * scale + offsetY);
          ctx.stroke();
        }
      }

      // 绘制关键点（可选，简化后只画主要关节）
      const KEY_POINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
      for (const idx of KEY_POINTS) {
        const p = frameData[idx];
        if (p && p.visibility !== 0) {
          ctx.beginPath();
          ctx.arc(p.x * scale + offsetX, p.y * scale + offsetY, 3, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
    }

    previewFrame.value = (previewFrame.value + 1) % previewTotalFrames.value;
    previewAnimationId = requestAnimationFrame(drawFrame);
  }

  if (previewAnimationId) cancelAnimationFrame(previewAnimationId);
  drawFrame();
}

function togglePreview() {
  previewPlaying.value = !previewPlaying.value;
}

// 从大厅跳转到课程详情
function goToCourseDetail(index) {
  console.log('点击了课程卡片，索引:', index);
  
  // 从 localStorage 加载课程列表
  const saved = localStorage.getItem('courses');
  const allCourses = saved ? JSON.parse(saved) : [];
  
  console.log('课程列表长度:', allCourses.length);
  console.log('要访问的课程:', allCourses[index]);
  
  if (allCourses[index]) {
  currentCourseIndex.value = index;
  viewState.value = 'detail';
  
  // 加载预览数据
  currentPreviewSequence = allCourses[index].sequence || [];
  previewTotalFrames.value = currentPreviewSequence.length;
  previewFrame.value = 0;
  previewPlaying.value = true;

  // 等 DOM 更新后启动动画
  nextTick(() => {
    startPreviewAnimation();
  });
}

}

// 从详情页进入挑战模式
function enterChallenge() {
  // 1. 重置所有分数和挑战状态
  score.value = 0;
  finalScore.value = 0;
  avgScore.value = 0;
  maxScore.value = 0;
  scoreHint.value = '请跟随律动做动作';
  scoreClass.value = 'waiting';
  scoreHistory = [];
  remainingSeconds.value = totalSeconds;
  challengeState.value = 'idle';   // 确保挑战从 idle 开始，显示“开始挑战”按钮
  finalStars.value = '';

  // 2. 清空用户动作窗口，避免旧骨架数据干扰新挑战
  userSequence.length = 0;

  // 3. 清除可能残留的计时器
  if (challengeTimer) {
    clearInterval(challengeTimer);
    challengeTimer = null;
  }
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }

  // 4. 切换到挑战视图
  viewState.value = 'challenge';
  loadCourseForChallenge(currentCourseIndex.value);
  nextTick(() => {
    startCameraForChallenge();
  });
}


function backToDetail() {
  cleanupCamera();
  // 重置分数
  score.value = 0;
  finalScore.value = 0;
  scoreHistory = [];
  userSequence.length = 0;
  console.log('执行了第二处，切换前 viewState:', viewState.value);
  viewState.value = 'detail';
  console.log('执行了第二处，切换后 viewState:', viewState.value);
}

const lastSpeakTime = {};
function speak(text) {
  if (!window.speechSynthesis) return;
  const now = Date.now();
  if (lastSpeakTime[text] && now - lastSpeakTime[text] < 3000) return; // 3秒内不重复
  lastSpeakTime[text] = now;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

const effectCanvas = ref(null);
let stars = [];
let effectAnimationId = null;



class Star {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 2;
    this.vy = -Math.random() * 3 - 1;
    this.life = 1;
    this.decay = 0.02;
    this.size = Math.random() * 6 + 2;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.1; // 重力
    this.life -= this.decay;
  }
  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.life;
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    const spikes = 5;
    const outerR = this.size;
    const innerR = this.size / 2;
    for (let i = 0; i < spikes * 2; i++) {
      const radius = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = this.x + Math.cos(angle) * radius;
      const y = this.y + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function spawnStars(count, x, y) {
  for (let i = 0; i < count; i++) {
    stars.push(new Star(x, y));
  }
}

function animateEffects() {
  if (!effectCanvas.value) return;
  const ctx = effectCanvas.value.getContext('2d');
  ctx.clearRect(0, 0, effectCanvas.value.width, effectCanvas.value.height);

  stars = stars.filter(star => star.life > 0);
  stars.forEach(star => {
    star.update();
    star.draw(ctx);
  });

  effectAnimationId = requestAnimationFrame(animateEffects);
}


let minDist = Infinity;




// 评分相关
const score = ref(0);
const scoreHint = ref('请跟随律动做动作');
const scoreClass = ref('waiting');

const userSequence = [];
const MAX_WINDOW_SIZE = 120;

const recording = ref(false);
const recordedFrames = ref(0);
let recordBuffer = [];

// ==================== MediaPipe 骨架连接线 ====================
const POSE_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 7],
  [0, 4], [4, 5], [5, 6], [6, 8],
  [9, 10],
  [11, 12], [11, 13], [13, 15],
  [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [29, 31],
  [24, 26], [26, 28], [28, 30], [30, 32]
];

// ==================== 工具函数 ====================

//定义角度计算工具函数（启）
// 计算两个关键点之间的向量
function vectorBetween(p1, p2) {
  return { x: p2.x - p1.x, y: p2.y - p1.y };
}

// 计算两个向量之间的夹角（度数）
function angleBetweenVectors(v1, v2) {
  const dot = v1.x * v2.x + v1.y * v2.y;
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);
  if (mag1 === 0 || mag2 === 0) return 0;
  const cosAngle = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return Math.acos(cosAngle) * (180 / Math.PI);
}

// 计算关节角度（基于33个关键点）
function calculateJointAngles(landmarks) {
  const angles = {};
  
  // 左肘角度（肩-肘-腕）
  if (landmarks[11] && landmarks[13] && landmarks[15]) {
    const upperArm = vectorBetween(landmarks[11], landmarks[13]);
    const forearm = vectorBetween(landmarks[13], landmarks[15]);
    angles.leftElbow = angleBetweenVectors(upperArm, forearm);
  }
  
  // 右肘角度
  if (landmarks[12] && landmarks[14] && landmarks[16]) {
    const upperArm = vectorBetween(landmarks[12], landmarks[14]);
    const forearm = vectorBetween(landmarks[14], landmarks[16]);
    angles.rightElbow = angleBetweenVectors(upperArm, forearm);
  }
  
  // 左膝角度（髋-膝-踝）
  if (landmarks[23] && landmarks[25] && landmarks[27]) {
    const thigh = vectorBetween(landmarks[23], landmarks[25]);
    const shin = vectorBetween(landmarks[25], landmarks[27]);
    angles.leftKnee = angleBetweenVectors(thigh, shin);
  }
  
  // 右膝角度
  if (landmarks[24] && landmarks[26] && landmarks[28]) {
    const thigh = vectorBetween(landmarks[24], landmarks[26]);
    const shin = vectorBetween(landmarks[26], landmarks[28]);
    angles.rightKnee = angleBetweenVectors(thigh, shin);
  }
  
  // 左肩外展角度（躯干与上臂）
  if (landmarks[11] && landmarks[12] && landmarks[13]) {
    const torso = vectorBetween(landmarks[11], landmarks[12]);
    const upperArm = vectorBetween(landmarks[11], landmarks[13]);
    angles.leftShoulder = angleBetweenVectors(torso, upperArm);
  }
  
  // 右肩外展角度
  if (landmarks[12] && landmarks[11] && landmarks[14]) {
    const torso = vectorBetween(landmarks[12], landmarks[11]);
    const upperArm = vectorBetween(landmarks[12], landmarks[14]);
    angles.rightShoulder = angleBetweenVectors(torso, upperArm);
  }
  
  return angles;
}

//定义角度计算工具函数（终）

//指导语生成函数（启）
// 根据角度差异生成指导提示
let lastGuidanceTime = 0;
let currentGuidance = '';

function generateGuidance(userAngles, standardAngles) {
  const tips = [];
  const threshold = 15; // 角度差异超过15度才提示
  
  if (standardAngles.leftElbow !== undefined && userAngles.leftElbow !== undefined) {
    const diff = userAngles.leftElbow - standardAngles.leftElbow;
    if (Math.abs(diff) > threshold) {
      tips.push(diff > 0 ? '左臂再伸直一点' : '左臂弯曲一点');
    }
  }
  
  if (standardAngles.rightElbow !== undefined && userAngles.rightElbow !== undefined) {
    const diff = userAngles.rightElbow - standardAngles.rightElbow;
    if (Math.abs(diff) > threshold) {
      tips.push(diff > 0 ? '右臂再伸直一点' : '右臂弯曲一点');
    }
  }
  
  if (standardAngles.leftKnee !== undefined && userAngles.leftKnee !== undefined) {
    const diff = userAngles.leftKnee - standardAngles.leftKnee;
    if (Math.abs(diff) > threshold) {
      tips.push(diff > 0 ? '左腿再弯一点' : '左腿再伸直一点');
    }
  }
  
  if (standardAngles.rightKnee !== undefined && userAngles.rightKnee !== undefined) {
    const diff = userAngles.rightKnee - standardAngles.rightKnee;
    if (Math.abs(diff) > threshold) {
      tips.push(diff > 0 ? '右腿再弯一点' : '右腿再伸直一点');
    }
  }
  
  if (standardAngles.leftShoulder !== undefined && userAngles.leftShoulder !== undefined) {
    const diff = userAngles.leftShoulder - standardAngles.leftShoulder;
    if (Math.abs(diff) > threshold) {
      tips.push(diff > 0 ? '左臂再抬高一点' : '左臂放低一点');
    }
  }
  
  if (standardAngles.rightShoulder !== undefined && userAngles.rightShoulder !== undefined) {
    const diff = userAngles.rightShoulder - standardAngles.rightShoulder;
    if (Math.abs(diff) > threshold) {
      tips.push(diff > 0 ? '右臂再抬高一点' : '右臂放低一点');
    }
  }
  
  // 只返回最重要的一条提示
  if (tips.length > 0) {
    return tips[0];
  }
  return null;
}

//指导语生成函数（终）

function normalizeLandmarks(landmarks) {
  const leftHip = landmarks[23];
  const rightHip = landmarks[24];
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  if (!leftHip || !rightHip || !leftShoulder || !rightShoulder) return null;

  const centerX = (leftHip.x + rightHip.x) / 2;
  const centerY = (leftHip.y + rightHip.y) / 2;
  const shoulderDist = Math.hypot(leftShoulder.x - rightShoulder.x, leftShoulder.y - rightShoulder.y);
  if (shoulderDist < 0.01) return null;

  return landmarks.map(p => ({
    x: (p.x - centerX) / shoulderDist,
    y: (p.y - centerY) / shoulderDist
  }));
}

function startRecording() {
  recordBuffer = [];
  recordedFrames.value = 0;
  recording.value = true;
  userSequence.length = 0; // 清空旧的用户序列，避免干扰
  score.value = 0;
  scoreHint.value = '正在录制标准动作，请开始你的律动...';
}

function stopRecordingAndSave() {
  recording.value = false;
  if (recordBuffer.length === 0) {
    alert('录制失败，没有采集到骨架数据');
    return;
  }
  referenceSequence = [...recordBuffer];
  console.log('录制完成，标准序列帧数:', referenceSequence.length);
  
  const blob = new Blob([JSON.stringify(referenceSequence)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'standard_sequence.json';
  a.click();
  URL.revokeObjectURL(url);
  
  alert(`录制成功！${referenceSequence.length} 帧的标准动作已下载。请到后台管理上传此文件。`);
  scoreHint.value = '';
  userSequence.length = 0;
}

function generateReferenceSequence() {
  const createPose = (shoulderAngle, elbowAngle, kneeBend) => {
    const rad = (deg) => deg * Math.PI / 180;
    const armLen = 1.0;
    const foreLen = 0.9;
    const pts = Array(33).fill(null).map(() => ({ x: 0, y: 0 }));

    pts[11] = { x: -0.5, y: -0.8 };
    pts[12] = { x: 0.5, y: -0.8 };
    pts[23] = { x: -0.4, y: 0.4 };
    pts[24] = { x: 0.4, y: 0.4 };

    const lShoulderAngle = rad(shoulderAngle);
    const lElbowX = pts[11].x + armLen * Math.sin(lShoulderAngle);
    const lElbowY = pts[11].y - armLen * Math.cos(lShoulderAngle);
    pts[13] = { x: lElbowX, y: lElbowY };

    const lElbowAngleRad = rad(elbowAngle);
    const foreDirX = Math.sin(lShoulderAngle + lElbowAngleRad);
    const foreDirY = -Math.cos(lShoulderAngle + lElbowAngleRad);
    pts[15] = { x: lElbowX + foreLen * foreDirX, y: lElbowY + foreLen * foreDirY };

    const rShoulderAngle = rad(-shoulderAngle);
    const rElbowX = pts[12].x + armLen * Math.sin(rShoulderAngle);
    const rElbowY = pts[12].y - armLen * Math.cos(rShoulderAngle);
    pts[14] = { x: rElbowX, y: rElbowY };

    const rForeDirX = Math.sin(rShoulderAngle + rad(elbowAngle));
    const rForeDirY = -Math.cos(rShoulderAngle + rad(elbowAngle));
    pts[16] = { x: rElbowX + foreLen * rForeDirX, y: rElbowY + foreLen * rForeDirY };

    const kneeY = pts[23].y + 1.5 * Math.cos(rad(kneeBend)) * 0.5;
    const kneeXOffset = 1.5 * Math.sin(rad(kneeBend)) * 0.5;
    pts[25] = { x: pts[23].x - kneeXOffset, y: kneeY };
    pts[26] = { x: pts[24].x + kneeXOffset, y: kneeY };
    pts[27] = { x: pts[25].x, y: kneeY + 0.6 };
    pts[28] = { x: pts[26].x, y: kneeY + 0.6 };
    pts[29] = { x: pts[27].x, y: kneeY + 1.0 };
    pts[30] = { x: pts[28].x, y: kneeY + 1.0 };
    pts[31] = { x: pts[27].x, y: kneeY + 1.2 };
    pts[32] = { x: pts[28].x, y: kneeY + 1.2 };

    return pts;
  };

  const poses = [
    { shoulder: 0, elbow: 180, knee: 0, frames: 20 },
    { shoulder: 90, elbow: 180, knee: 0, frames: 30 },
    { shoulder: 150, elbow: 160, knee: 0, frames: 30 },
    { shoulder: 90, elbow: 180, knee: 60, frames: 30 },
    { shoulder: 0, elbow: 180, knee: 0, frames: 20 }
  ];

  let sequence = [];
  for (const pose of poses) {
    const basePts = createPose(pose.shoulder, pose.elbow, pose.knee);
    for (let i = 0; i < pose.frames; i++) {
      sequence.push(structuredClone(basePts));
    }
  }
  return sequence;
}

// DTW
function dtwDistance(seqA, seqB, weightFn) {
  const n = seqA.length, m = seqB.length;
  if (n === 0 || m === 0) return Infinity;
  const dtw = Array.from({ length: n + 1 }, () => Array(m + 1).fill(Infinity));
  dtw[0][0] = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = weightFn(seqA[i - 1], seqB[j - 1]);
      dtw[i][j] = cost + Math.min(dtw[i - 1][j], dtw[i][j - 1], dtw[i - 1][j - 1]);
    }
  }
  return dtw[n][m];
}

const UPPER_BODY_INDICES = [11, 12, 13, 14, 15, 16, 23, 24];
function frameDistance(frameA, frameB) {
  let sum = 0, count = 0;
  for (const idx of UPPER_BODY_INDICES) {
    const a = frameA[idx], b = frameB[idx];
    if (a && b) {
      sum += Math.hypot(a.x - b.x, a.y - b.y);
      count++;
    }
  }
  return count ? sum / count : 0;
}

function distanceToScore(distance, maxDistance = 2.0) {
  return Math.max(0, Math.min(100, 100 - (distance / maxDistance) * 100));
}

// 绘制骨架
function drawSkeleton(ctx, landmarks, width, height) {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks || landmarks.length < 33) return;
  ctx.strokeStyle = '#00ff00';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#ff0000';
  for (const [i, j] of POSE_CONNECTIONS) {
    const p1 = landmarks[i], p2 = landmarks[j];
    if (p1 && p2 && p1.visibility > 0.5 && p2.visibility > 0.5) {
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.stroke();
    }
  }
  for (const p of landmarks) {
    if (p.visibility > 0.5) {
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, 4, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
}

// ==================== 姿态检测主流程 ====================
async function startPoseDetection(stream) {
  pose = new window.Pose({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
  });

  pose.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    enableSegmentation: false,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });

pose.onResults((results) => {
  lastLandmarks = results.poseLandmarks;
  if (results.poseLandmarks && canvas.value) {
    const ctx = canvas.value.getContext('2d');
    drawSkeleton(ctx, results.poseLandmarks, canvas.value.width, canvas.value.height);

    const normalized = normalizeLandmarks(results.poseLandmarks);
    if (normalized) {
      // 如果正在录制，推入录制缓冲区
      if (recording.value) {
        recordBuffer.push(normalized);
        recordedFrames.value = recordBuffer.length;
      }
      // 同时推入用户评分窗口
      userSequence.push(normalized);
      while (userSequence.length > MAX_WINDOW_SIZE) {
        userSequence.shift();
      }

      // ---------- 教学模式 ----------
      if (teachState.value) {
        const now = Date.now();
        if (now - lastGuidanceTime > 2000 && referenceSequence.length > 0) {
          const matchIndex = Math.floor(userSequence.length / 2);
          if (matchIndex < referenceSequence.length) {
            const standardFrame = referenceSequence[matchIndex];
            const userAngles = calculateJointAngles(normalized);
            const standardAngles = calculateJointAngles(standardFrame);
            const guidance = generateGuidance(userAngles, standardAngles);
            if (guidance) {
              teachHint.value = guidance;
              teachHintClass.value = 'guide';
              speak(guidance);
            } else {
              teachHint.value = '动作很标准！继续保持～';
              teachHintClass.value = 'great';
            }
            lastGuidanceTime = now;
          }
        }
      }
      // ---------- 挑战模式 ----------
      else {
        if (userSequence.length > 0 && referenceSequence.length > 0) {
          const dist = dtwDistance(userSequence, referenceSequence, frameDistance);
          const minDist = 280;
          const maxDist = 700;
          const rawScore = 100 - ((dist - minDist) / (maxDist - minDist)) * 100;
          const newScore = Math.round(Math.max(0, Math.min(100, rawScore)));
          score.value = newScore;
          if (challengeState.value === 'playing') {
            scoreHistory.push(newScore);
          }

          // 动作指导（每2秒）
          const now = Date.now();
          if (now - lastGuidanceTime > 2000 && referenceSequence.length > 0) {
            const matchIndex = Math.floor(userSequence.length / 2);
            if (matchIndex < referenceSequence.length) {
              const standardFrame = referenceSequence[matchIndex];
              const userAngles = calculateJointAngles(normalized);
              const standardAngles = calculateJointAngles(standardFrame);
              const guidance = generateGuidance(userAngles, standardAngles);
              if (guidance && guidance !== currentGuidance) {
                currentGuidance = guidance;
                speak(guidance);
                lastGuidanceTime = now;
              } else {
                currentGuidance = null;
              }
            }
          }

          // 分数提示
          if (newScore > 80) {
            scoreHint.value = '🌟 很棒！你完美跟上了！';
            scoreClass.value = 'great';
            speak('太棒了！');
            if (lastLandmarks) {
              const nose = lastLandmarks[0];
              if (nose && effectCanvas.value) {
                const x = nose.x * effectCanvas.value.width;
                const y = nose.y * effectCanvas.value.height;
                spawnStars(8, x, y);
              }
            }
          } else if (newScore > 50) {
            scoreHint.value = '继续加油，动作再大一点～';
            scoreClass.value = 'good';
            speak('加油，再标准一点');
          } else {
            scoreHint.value = '试试跟着律动做动作';
            scoreClass.value = 'tryagain';
            speak('跟着我做哦');
          }

          // 如果有指导语，覆盖文字显示
          if (currentGuidance) {
            scoreHint.value = currentGuidance;
            scoreClass.value = 'guide';
          }
        } else {
          scoreHint.value = '正在收集动作或等待标准序列...';
          scoreClass.value = 'waiting';
        }
      }
    }
  } else {
    // 没有检测到骨架时，清空序列并归零分数
    userSequence.length = 0;
    score.value = 0;
    scoreHint.value = '未检测到人体，请站在摄像头前';
    scoreClass.value = 'waiting';
  }
});


  // 直接用传入的流，不再请求摄像头
  if (video.value) {
    video.value.srcObject = stream;
    video.value.play();
  }

  const processFrame = async () => {
    if (video.value && video.value.readyState >= 2 && pose) {
      await pose.send({ image: video.value });
    }
    animationFrameId = requestAnimationFrame(processFrame);
  };
  processFrame();
}

// ==================== 生命周期 ====================
onMounted(async () => {
  // 加载课程列表（大厅展示用）
  loadAllCourses();
  // 初始同步一次模式
});

async function startCameraForChallenge() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    const settings = stream.getTracks()[0].getSettings();
    if (canvas.value) {
      canvas.value.width = settings.width || 640;
      canvas.value.height = settings.height || 480;
    }
    await startPoseDetection(stream);
  } catch (err) {
    console.error('摄像头错误:', err);
    scoreHint.value = '摄像头未授权或不可用';
    if (canvas.value) {
      canvas.value.width = 640;
      canvas.value.height = 480;
    }
    startPoseDetection(null);
  }
  if (effectCanvas.value) {
    effectCanvas.value.width = canvas.value.width;
    effectCanvas.value.height = canvas.value.height;
  }
  animateEffects();
}

onBeforeUnmount(() => {
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  if (pose) pose.close();
  if (video.value && video.value.srcObject) {
  video.value.srcObject.getTracks().forEach(track => track.stop());
  if (effectAnimationId) cancelAnimationFrame(effectAnimationId);
  }
});

</script>

<style scoped>
/* ========== 全局重置 ========== */
.app {
  text-align: center;
  padding: 0;
  font-family: 'Noto Sans SC', Arial, sans-serif;
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}

/* ========== 课程大厅 ========== */
.lobby {
  max-width: 1000px;
  margin: 0 auto;
  padding: 30px 20px;
}
.lobby h1 {
  font-size: 36px;
  color: #333;
  text-shadow: 2px 2px 0 rgba(255,255,255,0.5);
}

/* 导航按钮 */
.lobby-nav {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin: 20px 0;
}
.nav-link {
  font-size: 16px;
  color: #fff;
  text-decoration: none;
  padding: 10px 24px;
  border-radius: 25px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
  transition: transform 0.2s, box-shadow 0.2s;
}
.nav-link:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
}

/* 录制按钮 */
.record-entry {
  text-align: center;
  margin: 15px 0 25px;
}
.record-btn {
  padding: 14px 36px;
  font-size: 18px;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
  border: none;
  border-radius: 30px;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(245, 87, 108, 0.4);
  transition: transform 0.2s, box-shadow 0.2s;
}
.record-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 25px rgba(245, 87, 108, 0.6);
}

/* 课程卡片网格 */
.course-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 25px;
  justify-content: center;
  margin-top: 30px;
}

/* 课程卡片 */
.course-card {
  width: 200px;
  padding: 25px 20px;
  border-radius: 20px;
  background: white;
  border: none;
  box-shadow: 0 10px 30px rgba(0,0,0,0.08);
  cursor: pointer;
  transition: transform 0.3s, box-shadow 0.3s;
  text-align: center;
}
.course-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 15px 40px rgba(0,0,0,0.15);
}
.course-icon {
  font-size: 56px;
  margin-bottom: 15px;
}
.course-cover-img {
  width: 100px;
  height: 100px;
  border-radius: 15px;
  object-fit: cover;
}
.course-name {
  font-weight: 700;
  font-size: 20px;
  color: #333;
  margin-bottom: 8px;
}
.course-difficulty {
  font-size: 14px;
  margin-bottom: 6px;
}
.course-frames {
  font-size: 12px;
  color: #999;
}
.empty-hint {
  text-align: center;
  padding: 60px;
  font-size: 20px;
  color: #666;
}

/* ========== 课程详情页 ========== */
.detail {
  text-align: center;
  padding: 40px 20px;
  max-width: 700px;
  margin: 0 auto;
}
.detail h1 {
  font-size: 36px;
  color: #333;
  margin-bottom: 25px;
}
.detail-info {
  font-size: 18px;
  color: #555;
  margin: 20px 0;
  background: white;
  padding: 15px 30px;
  border-radius: 15px;
  display: inline-block;
  box-shadow: 0 4px 15px rgba(0,0,0,0.05);
}

/* 开始按钮 */
.start-btn {
  padding: 16px 45px;
  font-size: 22px;
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  color: #333;
  border: none;
  border-radius: 35px;
  cursor: pointer;
  margin: 10px;
  box-shadow: 0 6px 20px rgba(67, 233, 123, 0.3);
  transition: transform 0.2s, box-shadow 0.2s;
}
.start-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 30px rgba(67, 233, 123, 0.5);
}

/* 教学按钮 */
.teach-btn {
  padding: 16px 45px;
  font-size: 22px;
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
  border: none;
  border-radius: 35px;
  cursor: pointer;
  margin: 10px;
  box-shadow: 0 6px 20px rgba(79, 172, 254, 0.3);
  transition: transform 0.2s, box-shadow 0.2s;
}
.teach-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 30px rgba(79, 172, 254, 0.5);
}

/* 返回按钮 */
.back-btn {
  background: rgba(255,255,255,0.9);
  border: 1px solid #ddd;
  padding: 10px 20px;
  border-radius: 25px;
  cursor: pointer;
  font-size: 16px;
  color: #555;
  transition: background 0.3s;
}
.back-btn:hover {
  background: #fff;
}

/* ========== 挑战/学习/录制模式公共样式 ========== */
.challenge {
  padding: 20px;
  min-height: 100vh;
}
.challenge-header {
  display: flex;
  align-items: center;
  padding: 15px 25px;
  background: rgba(255,255,255,0.9);
  border-radius: 15px;
  margin-bottom: 20px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.05);
}

/* ========== 视频和画布区域 ========== */
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.video-wrapper {
  position: relative;
  display: inline-block;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 10px 40px rgba(0,0,0,0.15);
}
video, canvas {
  width: 640px;
  height: 480px;
  border: none;
}
canvas {
  position: absolute;
  left: 0;
  top: 0;
}
.effect-canvas {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
}

/* ========== 评分面板 ========== */
.panel {
  margin-top: 25px;
  width: 640px;
}
.score-area {
  background: rgba(255,255,255,0.95);
  padding: 25px;
  border-radius: 20px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.08);
}
.score-label {
  font-size: 18px;
  color: #666;
  margin-bottom: 5px;
}
.score-value {
  font-size: 64px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 10px 0;
}
.progress-bar {
  width: 100%;
  height: 12px;
  background: #eee;
  border-radius: 6px;
  overflow: hidden;
  margin: 15px 0;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #43e97b, #38f9d7);
  border-radius: 6px;
  transition: width 0.4s ease;
}
.score-hint {
  margin-top: 15px;
  font-size: 20px;
  font-weight: 600;
  padding: 12px 20px;
  border-radius: 12px;
}

/* 状态颜色 */
.waiting { background: #f0f0f0; color: #888; }
.great { background: #d4edda; color: #155724; }
.good { background: #fff3cd; color: #856404; }
.tryagain { background: #f8d7da; color: #721c24; }
.guide { background: #e3f2fd; color: #1565c0; }

/* ========== 倒计时 ========== */
.start-area {
  margin-top: 100px;
}
.countdown-overlay {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 100;
}
.countdown-number {
  font-size: 150px;
  font-weight: 900;
  color: #fff;
  text-shadow: 6px 6px 0 rgba(0,0,0,0.2);
  animation: pop 0.7s ease-out;
}
@keyframes pop {
  0% { transform: scale(2.5); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

/* ========== 计时器 ========== */
.timer {
  font-size: 22px;
  font-weight: 700;
  color: #e91e63;
  background: #fff;
  padding: 6px 16px;
  border-radius: 20px;
  margin-left: auto;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

/* ========== 结果面板 ========== */
.result-panel {
  margin-top: 50px;
  background: white;
  border-radius: 25px;
  padding: 50px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.1);
  display: inline-block;
}
.result-score {
  font-size: 80px;
  font-weight: 900;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 20px 0;
}
.result-stars {
  font-size: 56px;
  margin: 20px 0;
}
.result-detail {
  font-size: 18px;
  color: #888;
  margin-bottom: 30px;
}

/* ========== 预览区域 ========== */
.preview-section {
  margin: 30px auto 0 auto;  /* 上下左右居中 */
  padding: 25px;
  background: white;
  border-radius: 20px;
  display: block;            /* 改为 block，独占一行 */
  max-width: 450px;           /* 限制最大宽度，防止过大 */
  box-shadow: 0 10px 30px rgba(0,0,0,0.08);
}
.preview-canvas {
  border-radius: 12px;
  border: 2px solid #eee;
  margin: 10px 0;
}
.preview-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
}
.preview-controls button {
  padding: 8px 20px;
  font-size: 14px;
  border: 1px solid #ddd;
  border-radius: 20px;
  cursor: pointer;
  background: white;
  transition: background 0.3s;
}
.preview-controls button:hover {
  background: #f5f5f5;
}

/* ========== 录制控件 ========== */
.record-controls {
  margin-top: 25px;
}
.record-timer {
  display: inline-block;
  margin-left: 20px;
  font-size: 18px;
  color: #f44336;
  font-weight: 700;
}
.detail-info {
  font-size: 18px;
  color: #555;
  margin: 20px auto;   /* 改为 auto 实现居中 */
  background: white;
  padding: 15px 30px;
  border-radius: 15px;
  display: block;       /* 改为 block */
  text-align: center;   /* 文字居中 */
  max-width: 400px;      /* 限制最大宽度，避免过宽 */
  box-shadow: 0 4px 15px rgba(0,0,0,0.05);
}
</style>