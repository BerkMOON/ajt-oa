<template>
  <div class="pdf-viewer-container">
    <div v-if="loadError" class="pdf-error">
      <el-icon class="error-icon"><Warning /></el-icon>
      <p>PDF加载失败</p>
      <p>{{ loadError }}</p>
      <el-button @click="retry">重试</el-button>
    </div>
    
    <div v-else class="pdf-content">
      <!-- PDF工具栏 -->
      <div class="pdf-toolbar">
        <div class="toolbar-left">
          <el-button-group size="small">
            <el-button @click="prevPage" :disabled="currentPage <= 1">
              <el-icon><ArrowLeft /></el-icon>
              上一页
            </el-button>
            <el-button @click="nextPage" :disabled="currentPage >= numPages">
              下一页
              <el-icon><ArrowRight /></el-icon>
            </el-button>
          </el-button-group>
          
          <span class="page-info">
            第 {{ currentPage }} 页 / 共 {{ numPages || 0 }} 页
          </span>
        </div>
        
        <div class="toolbar-right">
          <el-button-group size="small">
            <el-button @click="zoomOut" :disabled="scale <= 0.5">
              <el-icon><ZoomOut /></el-icon>
            </el-button>
            <el-button @click="resetZoom">
              {{ Math.round(scale * 100) }}%
            </el-button>
            <el-button @click="zoomIn" :disabled="scale >= 3">
              <el-icon><ZoomIn /></el-icon>
            </el-button>
          </el-button-group>
        </div>
      </div>
      
      <!-- PDF渲染区域 -->
      <div class="pdf-container" ref="pdfContainer">
        <VuePdfEmbed
          :source="fileUrl"
          :page="currentPage"
          :width="pdfWidth"
          :height="pdfHeight"
          @loading-failed="onLoadingFailed"
          @loaded="onLoaded"
          class="pdf-viewer"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import VuePdfEmbed from 'vue-pdf-embed'

const props = defineProps({
  fileUrl: {
    type: String,
    required: true
  }
})

const currentPage = ref(1)
const numPages = ref(0)
const scale = ref(1.0)
const loadError = ref('')
const pdfContainer = ref(null)

// 计算PDF显示尺寸
const pdfWidth = computed(() => {
  const baseWidth = 800
  return Math.round(baseWidth * scale.value)
})

const pdfHeight = computed(() => {
  const baseHeight = 1100
  return Math.round(baseHeight * scale.value)
})

// PDF加载成功
const onLoaded = (pdf) => {
  numPages.value = pdf.numPages
  loadError.value = ''
}

// PDF加载失败
const onLoadingFailed = (error) => {
  console.error('PDF加载失败:', error)
  loadError.value = error.message || 'PDF加载失败'
}

// 上一页
const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--
  }
}

// 下一页
const nextPage = () => {
  if (currentPage.value < numPages.value) {
    currentPage.value++
  }
}

// 放大
const zoomIn = () => {
  if (scale.value < 3) {
    scale.value = Math.min(3, scale.value + 0.2)
  }
}

// 缩小
const zoomOut = () => {
  if (scale.value > 0.5) {
    scale.value = Math.max(0.5, scale.value - 0.2)
  }
}

// 重置缩放
const resetZoom = () => {
  scale.value = 1.0
}

// 重试加载
const retry = () => {
  loadError.value = ''
  currentPage.value = 1
  numPages.value = 0
}

// 键盘导航
const handleKeydown = (event) => {
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowUp':
      event.preventDefault()
      prevPage()
      break
    case 'ArrowRight':
    case 'ArrowDown':
      event.preventDefault()
      nextPage()
      break
    case 'Home':
      event.preventDefault()
      currentPage.value = 1
      break
    case 'End':
      event.preventDefault()
      currentPage.value = numPages.value
      break
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped lang="scss">
.pdf-viewer-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
  
  .pdf-error {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    height: 100%;
    color: #666;
    
    .error-icon {
      font-size: 48px;
      color: #f56c6c;
      margin-bottom: 16px;
    }
    
    p {
      margin: 8px 0;
      font-size: 14px;
    }
  }
  
  .pdf-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    
    .pdf-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: #fff;
      border-bottom: 1px solid #e4e7ed;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      
      .toolbar-left {
        display: flex;
        align-items: center;
        gap: 16px;
        
        .page-info {
          font-size: 14px;
          color: #606266;
          white-space: nowrap;
        }
      }
      
      .toolbar-right {
        display: flex;
        align-items: center;
      }
    }
    
    .pdf-container {
      flex: 1;
      overflow: auto;
      padding: 20px;
      display: flex;
      justify-content: center;
      
      .pdf-viewer {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        background: #fff;
        border-radius: 4px;
      }
    }
  }
}
</style>