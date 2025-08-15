<template>
  <div class="oss-attachment-upload">
    <el-upload
      multiple
      ref="ossUpload"
      :disabled="disabled"
      :show-file-list="false"
      :before-upload="handleBeforeUpload"
      :action="uploadAction"
      :data="uploadData"
      :on-success="handleUploadSuccess"
      :on-error="handleUploadError"
      :limit="limit"
      :on-exceed="handleExceed"
      class="upload-attachment-uploader"
      v-if="!disabled && !processNumber"
    >
      <el-button type="primary" :loading="uploading">
        <el-icon><Upload /></el-icon>
        {{ uploading ? '上传中...' : '选择附件' }}
      </el-button>
    </el-upload>
    
    <!-- 上传提示 -->
    <!-- <div class="el-upload__tip" v-if="showTip && !disabled">
      请上传
      <template v-if="fileSize"> 大小不超过 <b style="color: #f56c6c">{{ fileSize }}MB</b> </template>
      <template v-if="fileType"> 格式为 <b style="color: #f56c6c">{{ fileType.join("/") }}</b> </template>
      的文件
    </div> -->
    
    <!-- 文件列表 -->
    <transition-group 
      class="upload-file-list el-upload-list el-upload-list--text" 
      name="el-fade-in-linear" 
      tag="ul"
    >
      <li 
        :key="file.uid" 
        class="el-upload-list__item attachment-upload-item" 
        v-for="(file, index) in fileList"
      >
        <div class="attachment-item-content">
          <div class="attachment-info">
            <el-icon class="file-icon"><Document /></el-icon>
            <span class="file-name">{{ file.name }}</span>
            <span class="file-size">({{ formatFileSize(file.size) }})</span>
          </div>
          <div class="attachment-actions">
            <el-button 
              link 
              type="primary" 
              @click="handlePreview(file)"
              v-if="file.url"
            >
              查看
            </el-button>
            <el-button 
              link 
              type="danger" 
              @click="handleDelete(index)" 
              v-if="!disabled && !processNumber"
            >
              删除
            </el-button>
          </div>
        </div>
        <div class="upload-progress" v-if="file.uploading">
          <el-progress :percentage="file.progress" :show-text="false" />
        </div>
      </li>
    </transition-group>
    
    <!-- 预览对话框（用于上传文件信息展示） -->
    <el-dialog
      v-model="previewVisible"
      title="文件预览"
      width="800px"
      append-to-body
    >
      <div class="preview-content">
        <p><strong>文件名：</strong>{{ currentPreviewFile.name }}</p>
        <p><strong>大小：</strong>{{ formatFileSize(currentPreviewFile.size) }}</p>
        <p><strong>上传时间：</strong>{{ currentPreviewFile.uploadTime }}</p>
        <p><strong>文件链接：</strong></p>
        <el-link :href="currentPreviewFile.url" target="_blank" type="primary">
          {{ currentPreviewFile.url }}
        </el-link>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, watch, getCurrentInstance, onMounted } from 'vue'
import request from '@/utils/request'

const props = defineProps({
  modelValue: {
    type: [String, Array],
    default: () => []
  },
  // 获取OSS预签名配置的接口地址
  ossConfigUrl: {
    type: String,
    default: '/attach/upload/getOssPostSignature'
  },
  // 表单编码，用于接口请求
  formCode: {
    type: String,
    required: true
  },
  // 流程编号，用于查看模式
  processNumber: {
    type: String,
    default: ''
  },
  // 上传路径前缀
  pathPrefix: {
    type: String,
    default: 'attachments/'
  },
  // 数量限制
  limit: {
    type: Number,
    default: 10
  },
  // 大小限制(MB)
  fileSize: {
    type: Number,
    default: 20
  },
  // 文件类型
  fileType: {
    type: Array,
    default: () => []
  },
  // 是否显示提示
  isShowTip: {
    type: Boolean,
    default: true
  },
  // 禁用组件
  disabled: {
    type: Boolean,
    default: false
  },
})

const { proxy } = getCurrentInstance()
const emit = defineEmits(['update:modelValue', 'change'])

const fileList = ref([])
const uploading = ref(false)
const previewVisible = ref(false)
const currentPreviewFile = ref({})
const uploadAction = ref('')
const uploadData = ref({})
const pendingUploads = ref(new Map()) // 存储待上传文件的信息

// 监听modelValue变化
watch(() => props.modelValue, (val) => {
  if (val && Array.isArray(val)) {
    fileList.value = val.map((item, index) => ({
      uid: item.uid || new Date().getTime() + index,
      name: item.name || item.fileName || '',
      url: item.url || '',
      size: item.size || 0,
      uploadTime: item.uploadTime || ''
    }))
  } else if (val && typeof val === 'string' && val.trim()) {
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) {
        fileList.value = parsed
      }
    } catch {
      fileList.value = []
    }
  } else {
    fileList.value = []
  }
}, { immediate: true, deep: true })

// 监听 processNumber 变化
watch(() => props.processNumber, (newVal) => {
  if (newVal) {
    loadAttachmentList()
  } else {
    fileList.value = []
  }
})

// 获取OSS预签名配置
const getOSSConfig = async () => {
  try {
    const response = await request({
      url: props.ossConfigUrl,
      method: 'post',
      data: {
        formCode: props.formCode,
      }
    })
    return response
  } catch (error) {
    proxy.$modal.msgError('获取OSS配置失败：' + error.message)
    throw error
  }
}

// 上传前验证和配置
const handleBeforeUpload = async (file) => {
  // 检查文件类型（只有在设置了文件类型限制时才检查）
  if (props.fileType && props.fileType.length > 0) {
    const fileName = file.name.split('.')
    const fileExt = fileName[fileName.length - 1].toLowerCase()
    const isTypeOk = props.fileType.some(type => type.toLowerCase() === fileExt)
    if (!isTypeOk) {
      proxy.$modal.msgError(`文件格式不正确，请上传${props.fileType.join("/")}格式文件!`)
      return false
    }
  }
  
  // 检查文件大小
  if (props.fileSize) {
    const isLt = file.size / 1024 / 1024 < props.fileSize
    if (!isLt) {
      proxy.$modal.msgError(`上传文件大小不能超过 ${props.fileSize} MB!`)
      return false
    }
  }
  
  // 检查文件名是否包含特殊字符
  if (file.name.includes(',')) {
    proxy.$modal.msgError('文件名不正确，不能包含英文逗号!')
    return false
  }
  
  try {
    uploading.value = true
    
    // 生成唯一文件名
    const timestamp = new Date().getTime()
    const randomStr = Math.random().toString(36).substr(2, 9)
    const fileName = file.name.split('.')
    const fileExt = fileName.pop()
    const baseName = fileName.join('.')
    const uniqueFileName = `${timestamp}_${randomStr}_${baseName}.${fileExt}`
    
    // 获取OSS配置
    const ossConfig = await getOSSConfig()
    
    // 设置上传地址和表单数据
    uploadAction.value = ossConfig.host
    uploadData.value = {
      key: ossConfig.dir + uniqueFileName,
      policy: ossConfig.policy,
      OSSAccessKeyId: ossConfig.accessKeyId,
      signature: ossConfig.signature,
      success_action_status: '200'
    }
    
    // 将文件信息存储到 Map 中，使用文件名作为 key
    pendingUploads.value.set(uniqueFileName, {
      originalName: file.name,
      uniqueName: ossConfig.dir + uniqueFileName,
      dir: ossConfig.dir,
      host: ossConfig.host,
      uid: file.uid
    })
    
    return true
  } catch (error) {
    uploading.value = false
    proxy.$modal.msgError('获取上传配置失败：' + error.message)
    return false
  }
}

// 上传成功回调
const handleUploadSuccess = (response, file) => {
  uploading.value = false
  
  console.log('上传成功响应:', response)
  console.log('文件对象:', file)
  console.log('待上传文件Map:', pendingUploads.value)
  
  // 从上传的key中提取文件名，找到对应的文件信息
  let uploadInfo = null
  for (const [uniqueName, info] of pendingUploads.value.entries()) {
    if (info.uid === file.uid || uploadData.value.key.includes(uniqueName)) {
      uploadInfo = info
      pendingUploads.value.delete(uniqueName) // 移除已处理的记录
      break
    }
  }
  
  if (!uploadInfo) {
    console.error('找不到对应的上传文件信息')
    proxy.$modal.msgError('文件信息丢失，请重新上传')
    return
  }
  
  // 构建文件访问URL
  const fileUrl = uploadInfo.host + '/' + uploadInfo.dir + uploadInfo.uniqueName
  
  // 添加到文件列表
  const fileItem = {
    uid: file.uid,
    name: uploadInfo.uniqueName,
    url: fileUrl,
    size: file.size,
    uploadTime: new Date().toLocaleString()
  }
  
  fileList.value.push(fileItem)
  updateModelValue()
  proxy.$modal.msgSuccess('文件上传成功')
}

// 上传失败回调
const handleUploadError = (error, file) => {
  uploading.value = false
  proxy.$modal.msgError('上传失败：' + error.message)
}

// 文件个数超出
const handleExceed = () => {
  proxy.$modal.msgError(`上传文件数量不能超过 ${props.limit} 个!`)
}

// 删除文件
const handleDelete = (index) => {
  fileList.value.splice(index, 1)
  updateModelValue()
}

// 预览文件
const handlePreview = (file) => {
  currentPreviewFile.value = file
  previewVisible.value = true
}

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 更新v-model
const updateModelValue = () => {
  const validFiles = fileList.value.filter(file => !file.uploading && file.url)
  emit('update:modelValue', validFiles)
  emit('change', validFiles)
}

defineExpose({
  fileList,
  clearFiles: () => {
    fileList.value = []
    updateModelValue()
  }
})
</script>

<style scoped lang="scss">
.oss-attachment-upload {
  .upload-attachment-uploader {
    margin-bottom: 10px;
  }
  
  .upload-file-list {
    margin: 0;
    padding: 0;
    
    .attachment-upload-item {
      list-style: none;
      border: 1px solid #e4e7ed;
      border-radius: 4px;
      margin-bottom: 8px;
      padding: 10px;
      transition: all 0.3s;
      
      &:hover {
        border-color: #409eff;
      }
      
      .attachment-item-content {
        display: flex;
        justify-content: space-between;
        align-items: center;
        
        .attachment-info {
          display: flex;
          align-items: center;
          flex: 1;
          
          .file-icon {
            color: #409eff;
            margin-right: 8px;
          }
          
          .file-name {
            font-weight: 500;
            margin-right: 8px;
            word-break: break-all;
          }
          
          .file-size {
            color: #909399;
            font-size: 12px;
          }
        }
        
        .attachment-actions {
          display: flex;
          gap: 8px;
        }
      }
      
      .upload-progress {
        margin-top: 8px;
      }
    }
  }
  
  .preview-content {
    p {
      margin: 10px 0;
      word-break: break-all;
    }
  }
  
  .el-upload__tip {
    margin-top: 8px;
    font-size: 12px;
    color: #606266;
  }
}
</style>