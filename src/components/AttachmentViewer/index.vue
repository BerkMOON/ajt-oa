<template>
  <div class="attachment-viewer">
    <div class="viewer-header">
      <h3>{{ fileName }}</h3>
      <div class="header-actions">
        <el-button type="primary" @click="downloadFile" :loading="downloading">
          <el-icon><Download /></el-icon>
          下载
        </el-button>
      </div>
    </div>

    <div class="viewer-content">
      <!-- 图片预览 -->
      <div v-if="fileType === 'image'" class="image-viewer">
        <img
          :src="fileUrl"
          :alt="fileName"
          @load="onImageLoad"
          @error="onLoadError"
        />
      </div>

      <!-- PDF预览 -->
      <div v-else-if="fileType === 'pdf'" class="pdf-viewer">
        <PDFViewer :file-url="fileUrl" />
      </div>

      <!-- Office文档预览 -->
      <div v-else-if="fileType === 'office'" class="office-viewer">
        <div class="office-preview-container">
          <iframe
            :src="`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(
              fileUrl
            )}`"
            width="100%"
            height="100%"
            frameborder="0"
            @error="onOfficeLoadError"
          >
          </iframe>
          <div v-if="officeLoadError" class="office-fallback">
            <el-icon class="fallback-icon"><Document /></el-icon>
            <p>无法预览Office文档</p>
            <p>文件名: {{ fileName }}</p>
            <p>文件大小: {{ formatFileSize(fileSize) }}</p>
            <el-button type="primary" @click="downloadFile">
              <el-icon><Download /></el-icon>
              下载查看
            </el-button>
          </div>
        </div>
      </div>

      <!-- 文本文件预览 -->
      <div v-else-if="fileType === 'text'" class="text-viewer">
        <pre v-if="textContent" class="text-content">{{ textContent }}</pre>
        <div v-else class="loading-text">
          <el-loading />
          <p>正在加载文本内容...</p>
        </div>
      </div>

      <!-- 视频预览 -->
      <div v-else-if="fileType === 'video'" class="video-viewer">
        <video controls width="100%" height="100%">
          <source :src="fileUrl" />
          您的浏览器不支持视频播放
        </video>
      </div>

      <!-- 音频预览 -->
      <div v-else-if="fileType === 'audio'" class="audio-viewer">
        <div class="audio-container">
          <el-icon class="audio-icon"><Document /></el-icon>
          <p>{{ fileName }}</p>
          <audio controls>
            <source :src="fileUrl" />
            您的浏览器不支持音频播放
          </audio>
        </div>
      </div>

      <!-- 其他文件类型 -->
      <div v-else class="other-viewer">
        <div class="other-container">
          <el-icon class="file-icon"><Document /></el-icon>
          <p>{{ fileName }}</p>
          <p>文件大小: {{ formatFileSize(fileSize) }}</p>
          <p>文件类型: {{ getFileExtension(fileName) }}</p>
          <el-button type="primary" @click="downloadFile">
            <el-icon><Download /></el-icon>
            下载文件
          </el-button>
        </div>
      </div>

      <!-- 加载错误 -->
      <div v-if="loadError" class="error-viewer">
        <el-icon class="error-icon"><Warning /></el-icon>
        <p>文件加载失败</p>
        <p>{{ fileName }}</p>
        <el-button type="primary" @click="downloadFile">
          <el-icon><Download /></el-icon>
          尝试下载
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { Download, Document, Warning } from '@element-plus/icons-vue';
import PDFViewer from "@/components/PDFViewer/index.vue";

const props = defineProps({
  fileName: {
    type: String,
    required: true,
  },
  fileUrl: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    default: 0,
  },
});

const emit = defineEmits(["close"]);

const downloading = ref(false);
const loadError = ref(false);
const officeLoadError = ref(false);
const textContent = ref("");

// 获取文件类型
const fileType = computed(() => {
  const extension = getFileExtension(props.fileName).toLowerCase();

  if (["jpg", "jpeg", "png", "gif", "bmp", "webp", "svg"].includes(extension)) {
    return "image";
  } else if (extension === "pdf") {
    return "pdf";
  } else if (
    ["doc", "docx", "xls", "xlsx", "ppt", "pptx"].includes(extension)
  ) {
    return "office";
  } else if (
    ["txt", "md", "json", "xml", "html", "css", "js", "ts", "vue"].includes(
      extension
    )
  ) {
    return "text";
  } else if (["mp4", "avi", "mov", "wmv", "flv", "webm"].includes(extension)) {
    return "video";
  } else if (["mp3", "wav", "flac", "aac", "ogg"].includes(extension)) {
    return "audio";
  } else {
    return "other";
  }
});

// 获取文件扩展名
const getFileExtension = (fileName) => {
  return fileName.split(".").pop() || "";
};

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

// 下载文件
const downloadFile = async () => {
  downloading.value = true;
  try {
    const link = document.createElement("a");
    link.href = props.fileUrl;
    link.download = props.fileName;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error("下载失败:", error);
  } finally {
    downloading.value = false;
  }
};

// 关闭查看器
const closeViewer = () => {
  emit("close");
};

// 图片加载完成
const onImageLoad = () => {
  loadError.value = false;
};

// 加载错误
const onLoadError = () => {
  loadError.value = true;
};

// Office文档加载错误
const onOfficeLoadError = () => {
  officeLoadError.value = true;
};

// 加载文本内容
const loadTextContent = async () => {
  try {
    const response = await fetch(props.fileUrl);
    if (response.ok) {
      textContent.value = await response.text();
    } else {
      throw new Error("加载失败");
    }
  } catch (error) {
    console.error("加载文本内容失败:", error);
    loadError.value = true;
  }
};

onMounted(() => {
  if (fileType.value === "text") {
    loadTextContent();
  }
});
</script>

<style scoped lang="scss">
.attachment-viewer {
  height: 100%;
  display: flex;
  flex-direction: column;

  .viewer-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px;
    border-bottom: 1px solid #e4e7ed;
    background: #f8f9fa;

    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      color: #303133;
      max-width: 60%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .header-actions {
      display: flex;
      gap: 8px;
    }
  }

  .viewer-content {
    flex: 1;
    overflow: hidden;
    position: relative;

    .image-viewer {
      height: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;

      img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        border-radius: 4px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
      }
    }

    .pdf-viewer {
      height: 100%;

      iframe {
        border: none;
      }
    }

    .office-viewer {
      height: 100%;

      .office-preview-container {
        height: 100%;
        position: relative;

        iframe {
          border: none;
        }

        .office-fallback {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          background: #f8f9fa;

          .fallback-icon {
            font-size: 48px;
            color: #909399;
            margin-bottom: 16px;
          }

          p {
            margin: 4px 0;
            color: #606266;
          }
        }
      }
    }

    .text-viewer {
      height: 100%;
      padding: 20px;
      overflow: auto;

      .text-content {
        white-space: pre-wrap;
        font-family: "Courier New", monospace;
        font-size: 14px;
        line-height: 1.6;
        color: #303133;
        margin: 0;
      }

      .loading-text {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        height: 100%;
        color: #909399;
      }
    }

    .video-viewer {
      height: 100%;
      padding: 20px;
      display: flex;
      justify-content: center;
      align-items: center;

      video {
        max-width: 100%;
        max-height: 100%;
        border-radius: 4px;
      }
    }

    .audio-viewer {
      height: 100%;
      display: flex;
      justify-content: center;
      align-items: center;

      .audio-container {
        text-align: center;

        .audio-icon {
          font-size: 48px;
          color: #409eff;
          margin-bottom: 16px;
        }

        p {
          margin: 8px 0;
          font-size: 16px;
          color: #303133;
        }

        audio {
          margin-top: 16px;
          width: 300px;
        }
      }
    }

    .other-viewer,
    .error-viewer {
      height: 100%;
      display: flex;
      justify-content: center;
      align-items: center;

      .other-container,
      .error-container {
        text-align: center;

        .file-icon,
        .error-icon {
          font-size: 48px;
          color: #909399;
          margin-bottom: 16px;
        }

        .error-icon {
          color: #f56c6c;
        }

        p {
          margin: 8px 0;
          color: #606266;

          &:first-of-type {
            font-size: 16px;
            font-weight: 500;
            color: #303133;
          }
        }
      }
    }
  }
}
</style>