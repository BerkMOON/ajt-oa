<template>
    <div style="max-height: 80vh;">
        <el-scrollbar>
            <el-card>
                <template v-slot:header>
                    <div class="clearfix">
                        <span>审批流程
                            <el-tooltip placement="right">
                                <template #content>
                                    <span>
                                        <el-alert style="margin-bottom: 5px;" title="第一步：新增：审核中心->审核流程管理->新增"
                                            type="success" effect="dark" :closable="false" />
                                        <el-alert style="margin-bottom: 5px;" title="第二步：设计：审核中心->流程类型->点击【设计流程】"
                                            type="success" effect="dark" :closable="false" />
                                        <el-alert style="margin-bottom: 5px;" title="第三步：启用：审核中心->审核流程设计->版本管理->点击【启用】"
                                            type="success" effect="dark" :closable="false" />
                                    </span>
                                </template>
                                <el-icon><question-filled /></el-icon>
                            </el-tooltip>
                        </span>
                    </div>
                </template>
                    <!-- 空状态展示 -->
                    <div v-if="lfFlowList.length === 0" class="empty-state">
                        <el-empty description="暂无可用的审批流程">
                            <template #image>
                                <el-icon size="80" color="#e6e8eb">
                                    <document />
                                </el-icon>
                            </template>
                            <template #description>
                                <p>暂无可用的审批流程</p>
                                <p class="empty-tip">请联系管理员配置流程权限</p>
                            </template>
                        </el-empty>
                    </div>
                    
                    <!-- 数据列表展示 -->
                    <el-row v-else :gutter="5" style="max-height:70vh;">
                        <el-col :lg="8" :md="12" :sm="12" :xs="24" v-for="(item, index) in lfFlowList" :key="index">
                            <el-card shadow="always" class="card-col" @click="handleStart(item)">
                                <div>
                                    <div class="card-icon">
                                        <el-avatar size="large">
                                            <div>审批</div>
                                        </el-avatar>
                                    </div>
                                    <div class="card-title">
                                        <a>{{ item.title }}</a>
                                        <p>【{{ substringHidden(item.formCode) }}】{{ item.description }}</p>
                                    </div>
                                </div>
                            </el-card>
                        </el-col>
                    </el-row>
            </el-card>
        </el-scrollbar>
    </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance } from 'vue'
import { Document } from '@element-plus/icons-vue'
import { getLFActiveFormCodePageList, getProcessExtra } from "@/api/workflow/lowcodeApi"
import useUserStore from "@/store/modules/user"
const { proxy } = getCurrentInstance();
const userInfo = useUserStore()
let lfFlowList = ref([]);
const lfTotal = ref(0);
const data = reactive({
    lfVO: {
        processState: 1,
        description: undefined
    }
});
const { lfVO } = toRefs(data);

onMounted(async () => {
    proxy.$modal.loading();
    await getLFFormCodePageList();
    proxy.$modal.closeLoading();
})
/**
 * 获取低代码表单FormCode Page List
 */
async function getLFFormCodePageList() {
    try {
        // 一次性获取所有数据，设置一个较大的pageSize
        const allDataParams = {
            page: 1,
            pageSize: 500  // 设置足够大的数值获取所有数据
        };
        
        // 并行请求所有表单数据和用户权限数据
        const [formRes, extraRes] = await Promise.all([
            getLFActiveFormCodePageList(allDataParams, lfVO.value),
            getProcessExtra()
        ]);
        
        if (formRes.code === 200) {
            const allFormData = formRes.data.map(c => ({
                formCode: c.key,
                title: c.value,
                formType: c.type,
                hasChooseApprove: c.hasStarUserChooseModule,
                description: c.value + '流程办理',
            }));
            // 如果有权限数据，进行过滤
            if (extraRes.code === 200) {
                // 提取用户有权限的formCode列表
                const allowedFormCodes = extraRes.codeList;
                // 过滤出用户有权限访问的表单
                lfFlowList.value = allFormData.filter(form => 
                    allowedFormCodes.includes(form.formCode)
                );
            } else {
                // 如果没有权限数据或获取失败，显示所有表单
                lfFlowList.value = allFormData;
            }

            if (userInfo.id === 1) { // 超级管理员都能发起
                lfFlowList.value = allFormData;
            }
            
            lfTotal.value = lfFlowList.value.length;
        }
    } catch (error) {
        console.error('获取流程列表失败:', error);
        proxy.$modal.msgError('获取流程列表失败：' + error.message);
    }
}

function handleStart(row) {
    const params = {
        formType: row.formType,
        formCode: row.formCode,
        hasChooseApprove: row.hasChooseApprove
    };
    proxy.$tab.openPage({ path: "/flowTask/startFlow", query: params });
}

function getAssetsFile(pathUrl) {
    return new URL(`../../assets/images/work/${pathUrl}.png`, import.meta.url).href;
} 
</script>
<style lang="scss" scoped>
.card-col {
    cursor: pointer;
    margin-bottom: 10px;
    overflow: hidden;

    &:hover {
        background: rgba(0, 0, 0, 0.45);

        .card-title a,
        p {
            color: #ffff;
        }
    }

}

.el-card {
    margin-bottom: 5px !important;
}

.card-title {
    float: left;
    margin-left: 15px;

    a {
        margin-bottom: 8px;
        font-size: 14px;
        color: #1890ff;
        width: 95px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    p {
        width: 150px;
        font-size: 12px;
        font-weight: 300;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
}

.card-icon {
    float: left;
    transform: translate(5%, -10%);
}

.empty-state {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 300px;
    
    .empty-tip {
        color: #909399;
        font-size: 12px;
        margin-top: 8px;
    }
}
</style>