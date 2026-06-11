<template>
  <div class="admin">
    <h1>课程管理后台</h1>
    <div class="upload-section">
      <h2>上传新课程</h2>
      <input v-model="courseCover" placeholder="封面图片URL（可选）" style="margin-top:5px;" />
      <input type="file" accept=".json" @change="handleFileUpload" />
      <input v-model="courseName" placeholder="课程名称" />
      <select v-model="courseDifficulty">
        <option value="easy">简单</option>
        <option value="medium">中等</option>
        <option value="hard">困难</option>
      </select>
      <button @click="addCourse">添加到课程列表</button>
    </div>
    <div class="course-list">
      <h2>课程列表</h2>
      <div v-if="courses.length === 0">暂无课程，请上传</div>
      <div v-for="(course, index) in courses" :key="index" class="course-item">
        <span>{{ course.name }} ({{ course.difficulty }}) - {{ course.frames }} 帧</span>
        <button @click="deleteCourse(index)">删除</button>
        <button @click="setDefault(index)">设为当前课程</button>
      </div>
    </div>
    <div class="stats" v-if="stats">
      <h2>数据统计</h2>
      <p>总完成次数：{{ stats.totalCompletions }}</p>
      <p>最近平均分：{{ stats.lastAvgScore }}</p>
    </div>
    <router-link to="/">返回体感</router-link>
  </div>

  <div style="margin-top: 20px; display: flex; gap: 20px;">
  <router-link to="/">返回体感</router-link>
  <router-link to="/records">训练记录</router-link>
</div>

</template>

<script setup>

const courseCover = ref('');

import { ref, reactive, onMounted } from 'vue';

const courseName = ref('');
const courseDifficulty = ref('easy');
const courses = ref([]);
const stats = reactive({ totalCompletions: 0, lastAvgScore: 0 });

function loadCourses() {
  const saved = localStorage.getItem('courses');
  if (saved) courses.value = JSON.parse(saved);
}
function saveCourses() {
  localStorage.setItem('courses', JSON.stringify(courses.value));
}

let pendingFileData = null;
function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      pendingFileData = JSON.parse(event.target.result);
      alert('文件解析成功，请填写课程信息并添加');
    } catch (err) {
      alert('无效的 JSON 文件');
    }
  };
  reader.readAsText(file);
}

function addCourse() {
  if (!pendingFileData) return alert('请先选择序列文件');
  if (!courseName.value.trim()) return alert('请输入课程名称');
  courses.value.push({
  name: courseName.value,
  difficulty: courseDifficulty.value,
  sequence: pendingFileData,
  frames: pendingFileData.length,
  cover: courseCover.value || '', 
});
  saveCourses();
  pendingFileData = null;
  courseName.value = '';
  alert('课程添加成功');
}

function deleteCourse(index) {
  courses.value.splice(index, 1);
  saveCourses();
}

function setDefault(index) {
  localStorage.setItem('currentCourseIndex', index);
  alert(`已将“${courses.value[index].name}”设为当前课程`);
}

function loadStats() {
  // 简单统计：从 localStorage 读取完成次数和最后一次平均分
  const completions = JSON.parse(localStorage.getItem('completions') || '[]');
  stats.totalCompletions = completions.length;
  if (completions.length > 0) {
    stats.lastAvgScore = completions[completions.length - 1].avgScore;
  }
}

onMounted(() => {
  loadCourses();
  loadStats();
});
</script>

<style scoped>
.admin { max-width: 800px; margin: 0 auto; padding: 20px; }
.upload-section { margin-bottom: 30px; }
.course-item { margin: 10px 0; padding: 10px; background: #f0f0f0; border-radius: 5px; }
button { margin-left: 10px; }
</style>