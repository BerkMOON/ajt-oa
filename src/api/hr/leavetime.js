import request from '@/utils/request'

// 查询【请填写功能名称】列表
export function listLeavetime(query) {
  return request({
    url: '/hr/leavetime/list',
    method: 'get',
    params: query
  })
}

// 查询【请填写功能名称】详细
export function getLeavetime(id) {
  return request({
    url: '/hr/leavetime/' + id,
    method: 'get'
  })
}

// 新增【请填写功能名称】
export function addLeavetime(data) {
  return request({
    url: '/hr/leavetime',
    method: 'post',
    data: data
  })
}

// 修改【请填写功能名称】
export function updateLeavetime(data) {
  return request({
    url: '/hr/leavetime',
    method: 'put',
    data: data
  })
}

// 删除【请填写功能名称】
export function delLeavetime(id) {
  return request({
    url: '/hr/leavetime/' + id,
    method: 'delete'
  })
}
