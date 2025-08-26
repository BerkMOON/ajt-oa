<template>
  <el-select
    v-model="selectedRoles"
    multiple
    filterable
    placeholder="请选择角色，如果不选择则默认所有人可以创建"
    :style="{ width: '100%' }"
    :loading="loading"
    @change="handleChange"
  >
    <el-option
      v-for="(item, index) in roleOptions"
      :key="index"
      :label="item.name"
      :value="item.id"
    />
  </el-select>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance, watch } from 'vue'
import { getRoleList } from '@/api/workflow/mock'

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:modelValue'])

const { proxy } = getCurrentInstance()
const loading = ref(false)
const roleOptions = ref([])
const selectedRoles = ref([])

// 监听props变化
watch(() => props.modelValue, (newVal) => {
  selectedRoles.value = newVal || []
}, { immediate: true })

// 处理选择变化
const handleChange = (value) => {
  selectedRoles.value = value
  emit('update:modelValue', value)
}

// 获取角色列表
const loadRoleList = async () => {
  loading.value = true
  try {
    const response = await getRoleList()
    if (response.code === 200) {
      roleOptions.value = response.data.filter(item => item.id !== '1') // 超级管理员不展示
    } else {
      proxy.$modal.msgError('获取角色列表失败：' + response.msg)
    }
  } catch (error) {
    console.error('获取角色列表失败:', error)
    proxy.$modal.msgError('获取角色列表失败：' + error.message)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadRoleList()
})
</script>