<template>
  <div class="records">
    <h1>📊 训练记录</h1>
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-label">总挑战次数</div>
        <div class="stat-value">{{ totalCount }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">平均分</div>
        <div class="stat-value">{{ avgAll }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">最高分</div>
        <div class="stat-value">{{ maxAll }}</div>
      </div>
    </div>

    <div v-if="records.length === 0" class="empty">暂无训练记录，快去挑战吧！</div>

    <table v-else class="record-table">
      <thead>
        <tr>
          <th>课程</th>
          <th>分数</th>
          <th>星星</th>
          <th>时间</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(record, index) in records" :key="index">
          <td>{{ record.course }}</td>
          <td>{{ record.score }}</td>
          <td>{{ record.stars }}</td>
          <td>{{ record.time }}</td>
        </tr>
      </tbody>
    </table>

    <div class="nav-btns">
      <router-link to="/">← 返回大厅</router-link>
      <router-link to="/admin">管理后台</router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

const records = ref([]);

onMounted(() => {
  const saved = localStorage.getItem('challengeRecords');
  records.value = saved ? JSON.parse(saved) : [];
});

const totalCount = computed(() => records.value.length);
const avgAll = computed(() => {
  if (records.value.length === 0) return 0;
  const sum = records.value.reduce((a, b) => a + b.score, 0);
  return Math.round(sum / records.value.length);
});
const maxAll = computed(() => {
  if (records.value.length === 0) return 0;
  return Math.max(...records.value.map(r => r.score));
});
</script>

<style scoped>
.records {
  max-width: 800px;
  margin: 0 auto;
  padding: 30px 20px;
  font-family: 'Noto Sans SC', Arial, sans-serif;
}
.records h1 {
  font-size: 32px;
  color: #333;
  text-align: center;
  margin-bottom: 30px;
}
.stats-row {
  display: flex;
  gap: 20px;
  margin: 20px 0 35px;
  justify-content: center;
}
.stat-card {
  flex: 1;
  background: white;
  border-radius: 20px;
  padding: 25px 15px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0,0,0,0.08);
}
.stat-label {
  font-size: 14px;
  color: #999;
}
.stat-value {
  font-size: 40px;
  font-weight: 900;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-top: 10px;
}
.record-table {
  width: 100%;
  border-collapse: collapse;
  background: white;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0,0,0,0.08);
}
.record-table th, .record-table td {
  padding: 16px;
  text-align: center;
}
.record-table th {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  font-weight: 600;
}
.record-table td {
  border-bottom: 1px solid #f0f0f0;
}
.empty {
  text-align: center;
  padding: 60px;
  color: #bbb;
  font-size: 18px;
}
.nav-btns {
  margin-top: 35px;
  display: flex;
  gap: 20px;
  justify-content: center;
}
.nav-btns a {
  padding: 12px 25px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  text-decoration: none;
  border-radius: 25px;
  box-shadow: 0 4px 15px rgba(102,126,234,0.4);
  transition: transform 0.2s;
}
.nav-btns a:hover {
  transform: translateY(-2px);
}
</style>