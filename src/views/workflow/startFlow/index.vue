<template>
  <div class="app-container">
    <div class="card-box">
      <div class="flow-container">
        <!-- 步骤导航 -->
        <el-steps :active="currentStep" align-center class="step-container">
          <el-step title="审核信息" description="填写审核标题和上传附件"></el-step>
          <el-step title="填写表单" description="填写具体的审核表单内容"></el-step>
          <el-step title="流程预览" description="预览流程并提交"></el-step>
        </el-steps>

        <!-- 步骤内容 -->
        <div class="step-content">
          <!-- 第一步：审核信息 -->
          <div v-if="currentStep === 0" class="step-panel">
            <div class="attachment-tab-content">
              <el-form ref="auditFormRef" :model="form" :rules="rules" label-width="120px">
                <el-form-item label="审核标题" prop="title">
                  <el-input v-model="form.title" placeholder="请输入审核标题" style="width: 400px;" />
                </el-form-item>
                <el-form-item label="审核附件">
                  <OSSAttachmentUpload
                    v-model="form.attachments"
                    :form-code="flowCode"
                  />
                </el-form-item>
              </el-form>
            </div>
          </div>

          <!-- 第二步：填写表单 -->
          <div v-if="currentStep === 1" class="step-panel">
            <div class="component">
              <component
                ref="formRef"
                v-if="componentLoaded"
                :is="loadedComponent"
                :lfFormData="lfFormData"
                :isPreview="false"
                :showSubmit="false"
              >
              </component>
            </div>
          </div>

          <!-- 第三步：流程预览 -->
          <div v-if="currentStep === 2" class="step-panel">
            <div v-if="reviewWarpShow">
              <ReviewWarp v-model:previewConf="previewConf" />
            </div>
          </div>
        </div>

        <!-- 步骤操作按钮 -->
        <div class="step-actions">
          <el-button v-if="currentStep > 0" @click="prevStep">上一步</el-button>
          <el-button v-if="currentStep < 2" type="primary" @click="nextStep">下一步</el-button>
          <el-button v-if="currentStep === 2" type="success" @click="submitFlow">提交流程</el-button>
        </div>
      </div>
    </div>
    <label class="page-close-box" @click="close()"
      ><img src="@/assets/images/antflow/back-close.png"
    /></label>
  </div>
</template>

<script setup>
import { ref, getCurrentInstance, onMounted } from "vue";
import ReviewWarp from "@/components/Workflow/Preview/reviewWarp.vue";
import OSSAttachmentUpload from "@/components/OSSAttachmentUpload/index.vue";
import { processOperation, bindAttachmentsToProcess, setTitleInfo } from "@/api/workflow/index";
import { getLowCodeFromCodeData } from "@/api/workflow/lowcodeApi";
import {
  loadDIYComponent,
  loadLFComponent,
} from "@/views/workflow/components/componentload.js";

const { proxy } = getCurrentInstance();
const route = useRoute();
const currentStep = ref(0);
const flowCode = route.query?.formCode;
const formRef = ref(null);
const auditFormRef = ref(null);
const reviewWarpShow = ref(false);
const previewConf = ref({});
const form = ref({
  title: '',
  attachments: []
});
const rules = ref({
  title: [{ required: true, message: '请输入审核标题', trigger: 'blur' }]
});
// 存储已验证的表单数据，用于最终提交
const validatedFormData = ref(null);
let componentLoaded = ref(false);
let loadedComponent = ref(null);
let lfFormData = ref(null);
const isLFFlow = route.query?.formType == "LF";

onMounted(async () => {
  await adapFlowType();
});
const adapFlowType = async () => {
  if (isLFFlow && isLFFlow == true) {
    await getLowCodeFromCodeData(flowCode).then((res) => {
      if (res.code == 200) {
        lfFormData.value = res.data;
      }
    });
    loadedComponent.value = await loadLFComponent();
    componentLoaded.value = lfFormData.value ? true : false;
  } else {
    loadedComponent.value = await loadDIYComponent(flowCode).catch((err) => {
      console.log("err=======", err);
      proxy.$modal.msgError(err);
      componentLoaded.value = false;
    });
    componentLoaded.value = true;
  }
};
/**
 * 上一步
 */
const prevStep = () => {
  if (currentStep.value > 0) {
    currentStep.value--;
  }
};

/**
 * 下一步
 */
const nextStep = async () => {
  if (currentStep.value === 0) {
    // 第一步：验证审核信息表单
    try {
      await auditFormRef.value.validate();
      currentStep.value++;
    } catch (error) {
      proxy.$modal.msgError("请完善审核信息");
      return;
    }
  } else if (currentStep.value === 1) {
    // 第二步：验证填写表单
    if (componentLoaded.value != true) {
      proxy.$modal.msgError("表单组件未加载完成");
      return;
    }
    if (!formRef.value.hasOwnProperty("handleValidate")) {
      proxy.$modal.msgError("未定义表单组件");
      return;
    }
    
    try {
      const isValid = await formRef.value.handleValidate();
      if (!isValid) {
        proxy.$modal.msgError("请完善表单信息");
        return;
      }
      
      // 获取并存储验证后的表单数据
      const _formData = await formRef.value.getFromData();
      validatedFormData.value = _formData;
      
      // 准备预览数据
      if (isLFFlow && isLFFlow == true) {
        let lfFormdata = JSON.parse(_formData);
        previewConf.value.approversList = lfFormdata.approversList;
        previewConf.value.approversValid = lfFormdata.approversValid;
        previewConf.value.lfFields = JSON.parse(_formData);
      } else {
        previewConf.value = JSON.parse(_formData);
      }
      previewConf.value.formCode = flowCode || "";
      previewConf.value.isStartPreview = true;
      previewConf.value.isLowCodeFlow = isLFFlow;
      previewConf.value.isOutSideAccess = false;
      reviewWarpShow.value = true;
      
      currentStep.value++;
    } catch (error) {
      proxy.$modal.msgError("表单验证失败");
      return;
    }
  }
};

/**
 * 提交流程
 */
const submitFlow = () => {
  startTest();
};

/**
 * 发起流程
 */
const startTest = async () => {
  try {
    // 检查是否有已验证的表单数据
    if (!validatedFormData.value) {
      proxy.$modal.msgError("请先完成表单填写");
      currentStep.value = 1; // 回到第二步
      return;
    }
    
    // 使用已验证的表单数据
    let bizFrom = JSON.parse(validatedFormData.value);
    
    if (isLFFlow && isLFFlow == true) {
      bizFrom = {};
    }
    bizFrom.formCode = flowCode || "";
    bizFrom.operationType = 1; //operationType 1发起 3 审批
    bizFrom.isLowCodeFlow = false;
    bizFrom.lfFields = null;
    
    if (isLFFlow && isLFFlow == true) {
      bizFrom.isLowCodeFlow = true;
      let lfFormdata = JSON.parse(validatedFormData.value);
      bizFrom.approversList = lfFormdata.approversList;
      bizFrom.approversValid = lfFormdata.approversValid;
      bizFrom.lfFields = lfFormdata;
    }
    
    proxy.$modal.loading();
    
    const res = await processOperation(bizFrom);
    if (res.code == 200) {
      try {
        // 设置标题信息
        if (form.value.title) {
          const titleData = {
            processTitleList: [{
              processNumber: res.data.processNumber,
              title: form.value.title
            }]
          };
          await setTitleInfo(titleData);
        }

        // 绑定附件
        if (form.value.attachments && form.value.attachments.length > 0) {
          const attachmentData = {
            processNumber: res.data.processNumber,
            formCode: flowCode,
            filePathList: form.value.attachments.map(file => file.name)
          };
          await bindAttachmentsToProcess(attachmentData);
        }

        proxy.$modal.msgSuccess("发起流程成功");
      } catch (error) {
        console.error('附加信息设置失败:', error);
        proxy.$modal.msgWarning("发起流程成功，但附加信息设置失败：" + error.message);
      }
      
      const obj = { path: "/flowTask/mytask" };
      proxy.$tab.closeOpenPage(obj);
    } else {
      proxy.$modal.msgError("发起流程失败" + res.errMsg);
    }
    proxy.$modal.closeLoading();
  } catch (error) {
    proxy.$modal.closeLoading();
    proxy.$modal.msgError("发起流程失败：" + error.message);
  }
};
/** 关闭按钮 */
function close() {
  proxy.$tab.closePage();
}
</script>
<style scoped lang="scss">
.task-title-text {
  line-height: 28px;
  font-weight: 600;
  font-size: 16px;
  color: #383838;
}

.component {
  height: 70vh;
  padding-top: 15px;
  padding-bottom: 15px;
  overflow: auto;
  background-color: #f5f5f7;
}

.flow-container {
  height: 70vh;
  display: flex;
  flex-direction: column;
}

.step-container {
  margin-bottom: 30px;
  padding: 20px 0;
  background: #fff;
  border-radius: 8px;
}

.step-content {
  flex: 1;
  overflow: auto;
  background-color: #f5f5f7;
  border-radius: 8px;
  margin-bottom: 20px;
}

.step-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.attachment-tab-content {
  flex: 1;
  padding: 20px;
  overflow: auto;
}

.component {
  flex: 1;
  padding: 15px;
  overflow: auto;
}

.step-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  padding: 16px;
  background: #fff;
  border-radius: 8px;
  border-top: 1px solid #e4e7ed;
}
</style>