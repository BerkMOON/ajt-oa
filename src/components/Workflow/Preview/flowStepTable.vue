<template>
    <div>
        <el-table v-loading="loading" :data="activityList">
            <!-- <el-table-column label="序号" align="center" prop="id" /> -->
            <el-table-column label="流程环节" align="center" prop="taskName" />
            <el-table-column label="执行人" align="center" prop="verifyUserName">
                <template #default="scope">
                    <el-avatar v-if="scope.row.verifyUserName" size="small">
                        {{ scope.row.verifyUserName.substring(0, 1) }}</el-avatar>
                    {{ scope.row.verifyUserName }}
                </template>
            </el-table-column>
            <el-table-column label="操作" align="center" prop="type">
                <template #default="item">
                    <el-tag :type="item.row.type" :size="item.row.size">{{ item.row.verifyStatusName }}</el-tag>
                </template>
            </el-table-column>
            <el-table-column label="审批意见" align="center" prop="remark" />
            <el-table-column label="处理时间" align="center" prop="verifyDate" width="180">
                <template #default="scope">
                    <span>{{ parseTime(scope.row.verifyDate) }}</span>
                </template>
            </el-table-column>

        </el-table>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { approveButtonColor } from '@/utils/antflow/const';
import { getBpmVerifyInfoVos, getUserInfos } from '@/api/workflow/index';
import { useStore } from '@/store/modules/workflow'
let store = useStore()
let activityList = ref(null);
let loading = ref(false);
let instanceViewConfig1 = computed(() => store.instanceViewConfig1)
onMounted(async () => {
    loading.value = true;
    await getPreviewData();
})
const getPreviewData = async () => {
    let param = instanceViewConfig1.value;
    let resData = await getBpmVerifyInfoVos(param);
    
    if (resData.code == 200) {
        // 收集所有需要查询的用户ID
        const userIdList = resData.data
            .map((c, index) => {
                const userId = c.verifyUserId || c.verifyUserIds?.[0];
                return userId && index ? userId : null;
            })
            .filter(Boolean);
        
        // 批量获取用户信息
        let userInfoMap = new Map();
        if (userIdList.length > 0) {
            try {
                const userInfoResponse = await getUserInfos({ userIdList });
                if (userInfoResponse.code === 200 && userInfoResponse.userInfoList) {
                    userInfoResponse.userInfoList.forEach(userInfo => {
                        if (userInfo.deptName) {
                            userInfoMap.set(String(userInfo.userId), userInfo.deptName);
                        }
                    });
                }
            } catch (error) {
                console.warn('批量获取用户部门信息失败:', error);
            }
        }
        
        // 处理每个审批节点数据
        const processedData = resData.data.map((c, index) => {
            let processedItem = {
                ...c,
                type: approveButtonColor[c.verifyStatus],
                size: c.verifyStatus == 99 ? 'large' : 'default',
                verifyStatusName: c.verifyStatusName ? c.verifyStatusName : (c.taskName != '流程结束' ? '未处理' : '结束'),
                remark: c.verifyDesc
            };
            
            const userId = c.verifyUserId || c.verifyUserIds?.[0];
            // 如果有verifyUserId，使用批量获取的部门信息替换verifyUserName
            console.log(userId, index, userInfoMap)
            if (userId && index && userInfoMap.has(userId)) {
                processedItem.verifyUserName = userInfoMap.get(userId);
            }
            
            return processedItem;
        });
        
        activityList.value = processedData;
    }
    
    loading.value = false;
};

</script>
<style lang="scss"></style>