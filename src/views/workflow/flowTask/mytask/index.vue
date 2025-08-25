<template>
   <div class="app-container">
      <div class="query-box">
         <el-form :model="taskMgmtVO" ref="queryRef" :inline="true" v-show="showSearch">
            <el-form-item label="流程编号" prop="processNumber">
               <el-input v-model="taskMgmtVO.processNumber" placeholder="请输入关键字" clearable style="width: 200px"
                  @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="流程发起人" prop="description">
               <el-input v-model="taskMgmtVO.description" placeholder="请输入关键字" clearable style="width: 200px"
                  @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="流程类型" prop="processTypeName">
               <el-input v-model="taskMgmtVO.processTypeName" placeholder="请输入关键字" clearable style="width: 200px"
                  @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item>
               <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
               <el-button icon="Refresh" @click="resetQuery">重置</el-button>
            </el-form-item>
         </el-form>
         <el-row :gutter="10" class="mb8">
            <el-col :span="1.5">
               <el-button type="success" plain icon="Promotion" @click="handleTaskCenter">发起请求</el-button>
            </el-col>
         </el-row>
      </div>
      <div class="table-box">
         <el-table v-loading="loading" :data="dataList">
            <el-table-column label="审核标题" align="center" prop="processTitle" />
            
            <el-table-column label="发起部门" align="center" prop="deptName"  />

            <el-table-column label="流程类型" align="center" prop="processTypeName"/>

            <el-table-column label="流程发起人" align="center" prop="nickname" />

            <el-table-column label="流程编号" align="center" prop="processNumber"/>

            <el-table-column label="状态" align="center" prop="effectiveStatus">
               <template #default="item">
                  <el-tag>{{ item.row.taskState }}</el-tag>
               </template>
            </el-table-column>
            <el-table-column label="创建时间" align="center" prop="createTime" width="160">
               <template #default="scope">
                  <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}') }}</span>
               </template>
            </el-table-column>
            <el-table-column label="更新时间" align="center" prop="runTime" width="160">
               <template #default="scope">
                  <span>{{ parseTime(scope.row.runTime, '{y}-{m}-{d} {h}:{i}') }}</span>
               </template>
            </el-table-column>
            <el-table-column label="操作" fixed="right" align="center" class-name="small-padding fixed-width">
               <template #default="scope">
                  <el-button link type="primary" icon="View" @click="handlePreview(scope.row)">查看</el-button>
               </template>
            </el-table-column>
         </el-table>
      </div>
      <pagination v-show="total > 0" :total="total" v-model:page="pageDto.page" v-model:limit="pageDto.pageSize"
         @pagination="getList" />
      <previewDrawer v-if="visible" />
   </div>
</template>

<script setup>
import { getMyRequestlistPage, getTitleInfos } from "@/api/workflow/index";
import previewDrawer from "@/views/workflow/components/previewDrawer.vue";
import { useStore } from '@/store/modules/workflow';
const { proxy } = getCurrentInstance();
const router = useRouter();
let store = useStore();
let { setPreviewDrawer, setPreviewDrawerConfig } = store;
let previewDrawerVisible = computed(() => store.previewDrawer);
const dataList = ref([]);
const loading = ref(true);
const showSearch = ref(true);
const total = ref(0);

let visible = computed({
   get() {
      return previewDrawerVisible.value
   },
   set() {
      closeDrawer()
   }
});
const data = reactive({
   form: {},
   pageDto: {
      page: 1,
      pageSize: 10
   },
   taskMgmtVO: {
      processNumber: undefined,
      processTypeName: undefined
   },
   rules: {
      processNumber: [{ required: true, message: "流程编号不能为空", trigger: "blur" }],
      description: [{ required: true, message: "流程名称不能为空", trigger: "blur" }],
   }
});
const { pageDto, taskMgmtVO } = toRefs(data);

/** 查询岗位列表 */
async function getList() {
   loading.value = true;
   try {
      const response = await getMyRequestlistPage(pageDto.value, taskMgmtVO.value);
      
      if (response.data && response.data.length > 0) {
         // 获取所有processNumber用于查询标题
         const processNumberList = response.data.map(item => item.processNumber);
         
         // 并行请求标题信息
         const titleResponse = await getTitleInfos({ processNumberList });
         
         // 将标题信息合并到数据中
         if (titleResponse.code === 200 && titleResponse.titleInfoList) {
            dataList.value = response.data.map(item => {
               const titleInfo = titleResponse.titleInfoList.find(title => title.processNumber === item.processNumber);
               return {
                  ...item,
                  processTitle: titleInfo ? titleInfo.title : '',
                  deptName: titleInfo ? titleInfo.deptName : '',
                  nickname: titleInfo ? titleInfo.nickname : ''
               };
            });
         } else {
            dataList.value = response.data;
         }
      } else {
         dataList.value = response.data || [];
      }
      
      total.value = response.pagination.totalCount;
      loading.value = false;
   } catch (error) {
      loading.value = false;
      console.log(error);
      proxy.$modal.msgError("加载列表失败:" + error.message);
   }
}

/** 发起请求 */
function handleTaskCenter() {
   router.push({ path: "/flowtask/taskCenter" }); // 菜单改动需要改
}
/** 搜索按钮操作 */
function handleQuery() {
   pageDto.value.page = 1;
   getList();
}
function resetQuery() {
   taskMgmtVO.value = {
      processNumber: undefined,
      processTypeName: undefined
   };
   handleQuery();
}

function handlePreview(row) {
   setPreviewDrawer(true);
   setPreviewDrawerConfig({
      formCode: row.processKey,
      processNumber: row.processNumber,
      isOutSideAccess: row.isOutSideProcess,
      isLowCodeFlow: row.isLowCodeFlow,
      processState: row.processState,
   })
}
getList();
</script>
<style scoped lang="scss">
.app-container {
  height: 100%;
}
</style>
