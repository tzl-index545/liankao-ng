<template>
  <span class="quality-summary" :class="{ 'quality-summary--large': large }">
    <span class="quality-score" :class="scoreClass" :style="scoreStyle">
      {{ formattedScore }}
    </span>
    <span
      v-if="normalizedCount !== null"
      class="quality-count"
      :aria-label="`${normalizedCount} 人评分`"
    >
      <el-icon class="quality-count-icon" aria-hidden="true"><User /></el-icon>
      <span>{{ formattedCount }} 人评分</span>
    </span>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { ElIcon } from 'element-plus'
import { User } from '@element-plus/icons-vue'

const props = defineProps({
  value: {
    type: [Number, String],
    default: null
  },
  count: {
    type: [Number, String],
    default: null
  },
  large: {
    type: Boolean,
    default: false
  }
})

const numericScore = computed(() => {
  if (props.value === null || props.value === undefined || props.value === '') return null
  const numeric = Number(props.value)
  return Number.isNaN(numeric) ? null : numeric
})

const normalizedCount = computed(() => {
  if (props.count === null || props.count === undefined || props.count === '') return null
  const numeric = Number(props.count)
  if (!Number.isFinite(numeric) || numeric < 0) return null
  return Math.floor(numeric)
})

const formattedCount = computed(() => {
  if (normalizedCount.value === null) return ''
  return normalizedCount.value.toLocaleString('zh-CN')
})

const formattedScore = computed(() => {
  if (numericScore.value === null) return '-'
  const value = numericScore.value.toFixed(2)
  if (numericScore.value < 1.0) return `💩${value}`
  if (numericScore.value > 4.0) return `👑${value}`
  return value
})

const scoreClass = computed(() => {
  if (numericScore.value === null) return 'quality-score-null'
  if (numericScore.value < 1.0) return 'quality-score-low'
  return 'quality-score-normal'
})

const scoreStyle = computed(() => {
  if (numericScore.value === null) return {}

  if (numericScore.value < 1.0) {
    return {
      color: '#7a4a20'
    }
  }
  if (numericScore.value > 4.0) {
    return {
      color: '#e3b34c'
    }
  }
  const clamped = Math.min(4, Math.max(1, numericScore.value))
  const ratio = (clamped - 1) / 3
  const lightness = 58 - ratio * 30
  const saturation = 46 + ratio * 38

  return {
    color: `hsl(132 ${saturation}% ${lightness}%)`
  }
})
</script>

<style scoped>
.quality-summary {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  line-height: 1.2;
  vertical-align: middle;
}

.quality-score {
  display: inline-block;
  min-width: 5.5ch;
  text-align: center;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.quality-count {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #667085;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.3;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.quality-count-icon {
  font-size: 12px;
}

.quality-summary--large {
  gap: 5px;
}

.quality-summary--large .quality-score {
  font-size: 24px;
  line-height: 1.1;
}

.quality-summary--large .quality-count {
  font-size: 13px;
}

.quality-summary--large .quality-count-icon {
  font-size: 13px;
}

.quality-score-normal {
  color: #20984a;
}

.quality-score-low {
  color: #7a4a20;
}

.quality-score-null {
  color: #606266;
}
</style>
