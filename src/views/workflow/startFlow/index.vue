<template>
  <div class="app-container">
    <div class="card-box">
      <el-tabs class="demo-tabs" v-model="activeName" @tab-click="handleClick">
        <el-tab-pane name="attachments" label="上传附件">
          <div class="attachment-tab-content">
            <OSSAttachmentUpload
              v-model="attachmentList"
              :form-code="flowCode"
            />
          </div>
        </el-tab-pane>
        <el-tab-pane name="createFrom">
          <template #label> 填写表单 </template>
          <div class="component">
            <component
              ref="formRef"
              v-if="componentLoaded"
              :is="loadedComponent"
              :lfFormData="lfFormData"
              :isPreview="false"
              :showSubmit="true"
              @handleBizBtn="handleSubmit"
            >
            </component>
          </div>
        </el-tab-pane>

        <el-tab-pane name="flowFromReview" label="流程预览">
          <div v-if="reviewWarpShow">
            <ReviewWarp v-model:previewConf="previewConf" />
          </div>
        </el-tab-pane>
      </el-tabs>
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
import { processOperation, bindAttachmentsToProcess } from "@/api/workflow/index";
import { getLowCodeFromCodeData } from "@/api/workflow/lowcodeApi";
import {
  loadDIYComponent,
  loadLFComponent,
} from "@/views/workflow/components/componentload.js";

const { proxy } = getCurrentInstance();
const route = useRoute();
const activeName = ref("attachments");
const flowCode = route.query?.formCode;
const formRef = ref(null);
const reviewWarpShow = ref(false);
const previewConf = ref({});
let componentLoaded = ref(false);
let loadedComponent = ref(null);
let lfFormData = ref(null);
const attachmentList = ref([]);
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
const handleSubmit = (param) => {
  if (componentLoaded.value != true) {
    return;
  }
  startTest(param);
};
/**
 * 点击tab切换
 * @param tab
 * @param event
 */
const handleClick = async (tab, event) => {
  if (componentLoaded.value != true) {
    return;
  }
  if (tab.paneName != "flowFromReview") {
    reviewWarpShow.value = false;
    return;
  }
  if (formRef.value.hasOwnProperty("handleValidate") == false) {
    proxy.$modal.msgError("未定义表单组件");
    return;
  }
  await formRef.value
    .handleValidate()
    .then(async (isValid) => {
      if (!isValid) {
        activeName.value = "createFrom";
      } else {
        const _formData = await formRef.value.getFromData();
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
      }
    })
    .catch((r) => {
      //console.log('errormsg',r);
      activeName.value = "createFrom";
      //proxy.$modal.msgError("加载失败:" + r.message);
    });
};
/**
 * 发起流程
 * @param param
 */
const startTest = async (param) => {
  await formRef.value
    .handleValidate()
    .then(async (isValid) => {
      if (!isValid) {
        activeName.value = "createFrom";
      } else {
        let bizFrom = JSON.parse(param);
        if (isLFFlow && isLFFlow == true) {
          bizFrom = {};
        }
        bizFrom.formCode = flowCode || "";
        bizFrom.operationType = 1; //operationType 1发起 3 审批
        bizFrom.isLowCodeFlow = false;
        bizFrom.lfFields = null;
        if (isLFFlow && isLFFlow == true) {
          bizFrom.isLowCodeFlow = true;
          const _formData = await formRef.value.getFromData();
          let lfFormdata = JSON.parse(_formData);
          bizFrom.approversList = lfFormdata.approversList;
          bizFrom.approversValid = lfFormdata.approversValid;
          bizFrom.lfFields = lfFormdata;
        }
        proxy.$modal.loading();
        processOperation(bizFrom).then(async (res) => {
          if (res.code == 200) {
            // 流程发起成功，绑定附件
            if (attachmentList.value && attachmentList.value.length > 0) {
              try {
                const attachmentData = {
                  processNumber: res.data.processNumber, // 流程实例ID
                  formCode: flowCode,
                  filePathList: attachmentList.value.map(file => file.name)
                };
                
                await bindAttachmentsToProcess(attachmentData);
                proxy.$modal.msgSuccess("发起流程成功，附件已绑定");
              } catch (error) {
                console.error('附件绑定失败:', error);
                proxy.$modal.msgWarning("发起流程成功，但附件绑定失败：" + error.message);
              }
            } else {
              proxy.$modal.msgSuccess("发起流程成功");
            }
            
            const obj = { path: "/flowTask/mytask" };
            proxy.$tab.closeOpenPage(obj);
          } else {
            proxy.$modal.msgError("发起流程失败" + res.errMsg);
          }
          proxy.$modal.closeLoading();
        });
      }
    })
    .catch((r) => {
      activeName.value = "createFrom";
    });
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

.attachment-tab-content {
  height: 70vh;
  padding: 20px;
  overflow: auto;
  background-color: #f5f5f7;
}
</style>