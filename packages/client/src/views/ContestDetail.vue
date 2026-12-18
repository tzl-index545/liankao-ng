
<template>
  <div class="contest-detail-container">
    <el-card v-loading="loading">
      <template #header>
        <div class="contest-header">
          <h1>{{ contest.name }}</h1>
          <QualityScore
            v-if="contest.id"
            class="contest-rating-summary"
            :value="contest.qualities"
            :count="contest.ratingCount"
            large
          />
        </div>
      </template>
      <div class="contest-info">
        <div class="info-item">
          <el-icon><Clock /></el-icon>
          <span>开始时间: {{ formatDate(contest.startTime) }}</span>
        </div>
        <div class="info-item">
          <el-icon><Clock /></el-icon>
          <span>结束时间: {{ formatDate(contest.endTime) }}</span>
        </div>
      </div>
      <div class="contest-description">
        <h3>比赛描述</h3>
        <p>{{ contest.description }}</p>
      </div>
      <div class="contest-problems">
        <h3>题目列表</h3>
        <div v-loading="problemsLoading">
          <el-table :data="problems" stripe style="width: 100%">
            <el-table-column label="ID" width="90">
              <template #default="{ row }">
                <span class="problem-id">{{ row.id }}</span>
              </template>
            </el-table-column>
            <el-table-column label="名称" min-width="260">
              <template #default="{ row }">
                <el-button class="problem-link" type="primary" link @click="goToProblem(row.id)">
                  {{ row.name }}
                </el-button>
              </template>
            </el-table-column>
            <el-table-column label="质量评分" width="150" align="center">
              <template #default="{ row }">
                <QualityScore :value="row.qualities" :count="row.ratingCount" />
              </template>
            </el-table-column>
            <el-table-column label="评分" width="120" align="center">
              <template #default="{ row }">
                <el-button size="small" @click="openProblemVoteDialog(row)">评分</el-button>
              </template>
            </el-table-column>
            <el-table-column label="查看详情" width="120" align="center">
              <template #default="{ row }">
                <el-button type="primary" link @click="goToProblem(row.id)">
                  查看详情
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="!problemsLoading && problems.length === 0" description="暂无题目" />
        </div>
      </div>
      <div class="contest-ranklist">
        <h3>排行榜</h3>
        <div v-loading="ranklistLoading">
          <el-table v-if="ranklist.length > 0" :data="ranklist" stripe style="width: 100%">
            <el-table-column prop="rank" label="排名" width="90" align="center" />
            <el-table-column label="用户" min-width="180">
              <template #default="{ row }">
                <UserName :uid="row.user.id" :user="row.user" :rating="row.preContestRating" />
              </template>
            </el-table-column>
            <el-table-column prop="totalScore" label="总分" width="100" align="center" />
            <el-table-column
              v-for="problem in problems"
              :key="problem.id"
              :label="problem.name"
              width="120"
              align="center"
            >
              <template #default="{ row }">
                {{ formatProblemScore(row.scores, problem.id) }}
              </template>
            </el-table-column>
            <el-table-column label="Δ" width="90" align="center">
              <template #default="{ row }">
                <span :class="ratingDeltaClass(row)">{{ formatRatingDelta(row) }}</span>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="!ranklistLoading && ranklist.length === 0" description="暂无排行榜" />
        </div>
      </div>
    </el-card>
    <ProblemVoteDialog
      v-model:visible="problemVoteDialogVisible"
      :problem="activeProblem"
      @submitted="handleProblemVoteSubmitted"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElCard, ElIcon, ElTable, ElTableColumn, ElButton, ElEmpty, ElMessage } from 'element-plus'
import { Clock } from '@element-plus/icons-vue'
import QualityScore from '../components/QualityScore.vue'
import UserName from '../components/UserName.vue'
import ProblemVoteDialog from '../components/ProblemVoteDialog.vue'
import { getContestDetail, getContestProblems, getContestRanklist } from '../api/contest'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const problemsLoading = ref(false)
const ranklistLoading = ref(false)
const contest = ref({})
const problems = ref([])
const ranklist = ref([])
const problemVoteDialogVisible = ref(false)
const activeProblem = ref(null)

const formatDate = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const fetchContestDetail = async () => {
  loading.value = true
  try {
    const res = await getContestDetail(route.params.id)
    contest.value = res.data
  } catch (error) {
    ElMessage.error('获取比赛详情失败')
  } finally {
    loading.value = false
  }
}

const fetchContestProblems = async () => {
  problemsLoading.value = true
  try {
    const res = await getContestProblems(route.params.id)
    problems.value = res.data
  } catch (error) {
    ElMessage.error('获取比赛题目失败')
  } finally {
    problemsLoading.value = false
  }
}

const fetchContestRanklist = async () => {
  ranklistLoading.value = true
  try {
    const res = await getContestRanklist(route.params.id)
    ranklist.value = res.data
  } catch (error) {
    ElMessage.error('获取排行榜失败')
  } finally {
    ranklistLoading.value = false
  }
}

const goToProblem = (id) => {
  router.push(`/problems/${id}`)
}

const openProblemVoteDialog = (problem) => {
  activeProblem.value = problem
  problemVoteDialogVisible.value = true
}

const handleProblemVoteSubmitted = () => {
  activeProblem.value = null
  fetchContestProblems()
}

const formatProblemScore = (scores, problemId) => {
  const value = scores?.[String(problemId)]
  if (value === null || value === undefined || value === '') return '-'
  const numeric = Number(value)
  if (Number.isNaN(numeric)) return '-'
  return numeric
}

const toRatingNumber = (value) => {
  if (value === null || value === undefined || value === '') return null
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

const getRatingDelta = (row) => {
  const preRating = toRatingNumber(row?.preContestRating)
  const postRating = toRatingNumber(row?.postContestRating)
  if (preRating === null || postRating === null) return 0
  return postRating - preRating
}

const formatRatingDelta = (row) => {
  const delta = getRatingDelta(row)
  return delta > 0 ? `+${delta}` : String(delta)
}

const ratingDeltaClass = (row) => {
  const delta = getRatingDelta(row)
  if (delta > 0) return 'rating-delta rating-delta-positive'
  if (delta < 0) return 'rating-delta rating-delta-negative'
  return 'rating-delta rating-delta-zero'
}

onMounted(() => {
  fetchContestDetail()
  fetchContestProblems()
  fetchContestRanklist()
})
</script>

<style scoped>
.contest-detail-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}

.contest-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}

.contest-header h1 {
  margin: 0;
  flex: 1 1 240px;
  min-width: 0;
  font-size: 24px;
  line-height: 1.35;
  color: #303133;
  overflow-wrap: anywhere;
}

.contest-rating-summary {
  flex: 0 0 auto;
}

.contest-info {
  margin-bottom: 24px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 14px;
  color: #606266;
}

.contest-description {
  margin-bottom: 24px;
}

.contest-description h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
  color: #303133;
}

.contest-description p {
  margin: 0;
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
}

.contest-rating {
  margin-bottom: 24px;
}

.contest-rating h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
  color: #303133;
}

.contest-problems {
  margin-top: 24px;
}

.contest-problems h3 {
  margin: 0 0 16px 0;
  font-size: 16px;
  color: #303133;
}

.problem-id {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.problem-link {
  justify-content: flex-start;
  padding: 0;
}

.contest-ranklist {
  margin-top: 24px;
}

.contest-ranklist h3 {
  margin: 0 0 16px 0;
  font-size: 16px;
  color: #303133;
}

.rating-delta {
  font-weight: 600;
}

.rating-delta-positive {
  color: #67c23a;
}

.rating-delta-negative {
  color: #f56c6c;
}

.rating-delta-zero {
  color: #909399;
}
</style>
