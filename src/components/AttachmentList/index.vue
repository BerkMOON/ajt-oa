<template>
  <div class="attachment-list">
    <div v-loading="loading" class="attachment-container">
      <!-- 空状态 -->
      <div v-if="!loading && attachmentList.length === 0" class="empty-state">
        <el-icon class="empty-icon"><Document /></el-icon>
        <p>暂无附件</p>
      </div>
      
      <!-- 附件列表 -->
      <div v-else class="attachment-grid">
        <div 
          v-for="(attachment, index) in attachmentList" 
          :key="index"
          class="attachment-item"
          @click="handleAttachmentClick(attachment)"
        >
          <div class="attachment-preview">
            <!-- 图片缩略图 -->
            <img 
              v-if="getFileType(attachment.name) === 'image'"
              :src="attachment.url"
              :alt="attachment.name"
              class="thumbnail-image"
              @error="onImageError"
            />
            <!-- 文件图标 -->
            <el-icon v-else class="file-type-icon" :class="getFileTypeClass(attachment.name)">
              <component :is="getFileIcon(attachment.name)" />
            </el-icon>
          </div>
          
          <div class="attachment-info">
            <p class="file-name" :title="attachment.name">{{ attachment.name }}</p>
            <p class="file-meta">
              <span class="file-type">{{ getFileExtension(attachment.name).toUpperCase() }}</span>
            </p>
          </div>
          
          <div class="attachment-actions">
            <!-- Office文档只能下载，不能预览 -->
            <template v-if="getFileType(attachment.name) === 'office'">
              <el-button size="small" type="primary" @click.stop="downloadAttachment(attachment)">
                <el-icon><Download /></el-icon>
                下载文件
              </el-button>
            </template>
            <!-- 其他文件类型可以预览和下载 -->
            <template v-else>
              <el-button size="small" type="primary" @click.stop="viewAttachment(attachment)">
                <el-icon><View /></el-icon>
                预览
              </el-button>
              <el-button size="small" @click.stop="downloadAttachment(attachment)">
                <el-icon><Download /></el-icon>
                下载
              </el-button>
            </template>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 附件查看器对话框 -->
    <el-dialog
      v-model="viewerVisible"
      width="90%"
      top="5vh"
      append-to-body
      :show-close="false"
      class="attachment-viewer-dialog"
    >
      <AttachmentViewer 
        v-if="viewerVisible"
        :file-name="currentViewerFile.name"
        :file-url="currentViewerFile.url"
        :file-size="currentViewerFile.size"
        @close="closeViewer"
      />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance } from 'vue'
import { Document, View, Download, Picture, VideoPlay, Files } from '@element-plus/icons-vue'
import { getAttachmentList } from '@/api/workflow/index'
import AttachmentViewer from '@/components/AttachmentViewer/index.vue'

const props = defineProps({
  processNumber: {
    type: String,
    required: true
  }
})

const { proxy } = getCurrentInstance()

const loading = ref(false)
const attachmentList = ref([])
const viewerVisible = ref(false)
const currentViewerFile = ref({})

// 加载附件列表
const loadAttachments = async () => {
  if (!props.processNumber) return
  
  loading.value = true
  try {
    const response = await getAttachmentList(props.processNumber)
    
    if (response.code === 200) {
      let attachmentData = response.list || []
      
      if (attachmentData && attachmentData.length > 0) {
        attachmentList.value = attachmentData.map((item, index) => {
          const url = item.fileUrl || item.url || item
          let fileName = '附件' + (index + 1)
          
          if (typeof url === 'string') {
            const urlParts = url.split('/')
            const lastPart = urlParts[urlParts.length - 1]
            if (lastPart.includes('.')) {
              fileName = lastPart.split('?')[0]
            }
          }
          
          return {
            name: fileName,
            url: url,
            size: item.fileSize || 0
          }
        })
      }
    }
  } catch (error) {
    console.error('加载附件列表失败:', error)
    proxy.$modal.msgError('加载附件列表失败：' + error.message)
  } finally {
    loading.value = false
  }
}

// 获取文件类型
const getFileType = (fileName) => {
  const extension = getFileExtension(fileName).toLowerCase()
  
  if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(extension)) {
    return 'image'
  } else if (extension === 'pdf') {
    return 'pdf'
  } else if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(extension)) {
    return 'office'
  } else if (['txt', 'md', 'json', 'xml', 'html', 'css', 'js', 'ts', 'vue'].includes(extension)) {
    return 'text'
  } else if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'].includes(extension)) {
    return 'video'
  } else if (['mp3', 'wav', 'flac', 'aac', 'ogg'].includes(extension)) {
    return 'audio'
  } else {
    return 'other'
  }
}

// 获取文件扩展名
const getFileExtension = (fileName) => {
  return fileName.split('.').pop() || ''
}

// 获取文件图标
const getFileIcon = (fileName) => {
  const fileType = getFileType(fileName)
  const iconMap = {
    image: Picture,
    pdf: Files,
    office: Files,
    text: Files,
    video: VideoPlay,
    other: Document
  }
  return iconMap[fileType] || Document
}

// 获取文件类型样式类
const getFileTypeClass = (fileName) => {
  const fileType = getFileType(fileName)
  return `file-type-${fileType}`
}

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 处理附件点击
const handleAttachmentClick = (attachment) => {
  if (getFileType(attachment.name) === 'office') {
    // Office文件直接下载
    downloadAttachment(attachment)
  } else {
    // 其他文件预览
    viewAttachment(attachment)
  }
}

// 查看附件
const viewAttachment = (attachment) => {
  currentViewerFile.value = attachment
  viewerVisible.value = true
}

// 下载附件
const downloadAttachment = (attachment) => {
  try {
    const link = document.createElement('a')
    link.href = attachment.url
    link.download = attachment.name
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  } catch (error) {
    console.error('下载失败:', error)
    proxy.$modal.msgError('下载失败')
  }
}

// 关闭查看器
const closeViewer = () => {
  viewerVisible.value = false
  currentViewerFile.value = {}
}

// 图片加载错误
const onImageError = (e) => {
  e.target.style.display = 'none'
}

onMounted(() => {
  loadAttachments()
})
</script>

<style scoped lang="scss">
.attachment-list {
  .attachment-container {
    min-height: 300px;
    
    .empty-state {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      height: 300px;
      color: #909399;
      
      .empty-icon {
        font-size: 48px;
        margin-bottom: 16px;
      }
      
      p {
        font-size: 14px;
        margin: 0;
      }
    }
    
    .attachment-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 16px;
      padding: 16px 0;
      
      .attachment-item {
        border: 1px solid #e4e7ed;
        border-radius: 8px;
        padding: 12px;
        cursor: pointer;
        transition: all 0.3s;
        background: #fff;
        
        &:hover {
          border-color: #409eff;
          box-shadow: 0 2px 12px rgba(64, 158, 255, 0.1);
        }
        
        .attachment-preview {
          display: flex;
          justify-content: center;
          align-items: center;
          height: 80px;
          margin-bottom: 12px;
          background: #f5f7fa;
          border-radius: 4px;
          
          .thumbnail-image {
            max-width: 100%;
            max-height: 100%;
            border-radius: 4px;
            object-fit: cover;
          }
          
          .file-type-icon {
            font-size: 32px;
            
            &.file-type-image {
              color: #67c23a;
            }
            
            &.file-type-pdf {
              color: #f56c6c;
            }
            
            &.file-type-office {
              color: #409eff;
            }
            
            &.file-type-text {
              color: #909399;
            }
            
            &.file-type-video {
              color: #e6a23c;
            }
            
            &.file-type-audio {
              color: #9c27b0;
            }
            
            &.file-type-other {
              color: #909399;
            }
          }
        }
        
        .attachment-info {
          margin-bottom: 12px;
          
          .file-name {
            font-size: 14px;
            font-weight: 500;
            color: #303133;
            margin: 0 0 4px 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          
          .file-meta {
            font-size: 12px;
            color: #909399;
            margin: 0;
            display: flex;
            justify-content: space-between;
            
            .file-size {
              flex: 1;
            }
            
            .file-type {
              font-weight: 500;
            }
          }
        }
        
        .attachment-actions {
          display: flex;
          gap: 8px;
          
          .el-button {
            flex: 1;
            font-size: 12px;
          }
        }
      }
    }
  }
}

:deep(.attachment-viewer-dialog) {
  .el-dialog__body {
    padding: 0;
  }
}
</style>