<template>
  <div class="project-list-page">
    <header class="header">
      <div class="header-left">
        <span class="logo">DataV 设计器</span>
        <el-tag :type="auth.isAdmin ? 'danger' : 'primary'" size="small" effect="dark">
          {{ auth.userRoleLabel }}
        </el-tag>
      </div>
      <div class="header-right">
        <span class="user-info">
          <el-icon><User /></el-icon>
          {{ auth.userName }}
        </span>
        <el-button type="primary" size="small" @click="showCreate = true">
          <el-icon><Plus /></el-icon> 新建项目
        </el-button>
        <el-button size="small" @click="doLogout">
          <el-icon><SwitchButton /></el-icon> 退出登录
        </el-button>
      </div>
    </header>

    <main class="main">
      <div class="page-title">
        <h2>项目列表</h2>
        <span class="count-tip">
          共 {{ projectStore.visibleProjects.length }} 个项目
          <span v-if="auth.isEditor" class="editor-tip">（仅显示您创建的项目）</span>
        </span>
      </div>

      <div v-if="projectStore.visibleProjects.length === 0" class="empty">
        <el-empty description="暂无项目，点击右上角创建一个新项目吧">
          <el-button type="primary" @click="showCreate = true">新建项目</el-button>
        </el-empty>
      </div>

      <div v-else class="project-grid">
        <div
          v-for="p in projectStore.visibleProjects"
          :key="p.id"
          class="project-card"
        >
          <div class="card-header">
            <span class="name" :title="p.name">{{ p.name }}</span>
            <el-tag size="small" :type="auth.isAdmin ? 'info' : 'success'" effect="plain">
              {{ p.createdByName }}
            </el-tag>
          </div>
          <div class="card-desc" :title="p.description">
            {{ p.description || '暂无描述' }}
          </div>
          <div class="card-meta">
            <span>创建于 {{ formatDate(p.createdAt) }}</span>
            <span>更新于 {{ formatDate(p.updatedAt) }}</span>
          </div>
          <div class="card-actions">
            <el-button
              type="primary"
              size="small"
              :disabled="!canEdit(p)"
              @click="openEditor(p)"
            >
              <el-icon><Edit /></el-icon>
              {{ canEdit(p) ? '编辑' : '无权限' }}
            </el-button>
            <el-button
              type="warning"
              size="small"
              @click="previewProject(p)"
            >
              <el-icon><View /></el-icon> 预览
            </el-button>
            <el-button
              type="danger"
              size="small"
              :disabled="!canDelete(p)"
              @click="confirmDelete(p)"
            >
              <el-icon><Delete /></el-icon>
              {{ canDelete(p) ? '删除' : '无权限' }}
            </el-button>
          </div>
        </div>
      </div>
    </main>

    <el-dialog v-model="showCreate" title="新建项目" width="480px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="项目名称">
          <el-input v-model="form.name" placeholder="请输入项目名称" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="项目描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入项目描述（可选）" maxlength="200" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreate = false">取消</el-button>
        <el-button type="primary" :disabled="!form.name.trim()" @click="createProject">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '../stores/auth.js'
import { useProjectStore } from '../stores/project.js'
import { User, Plus, SwitchButton, Edit, View, Delete } from '@element-plus/icons-vue'

const router = useRouter()
const auth = useAuthStore()
const projectStore = useProjectStore()

const showCreate = ref(false)
const form = reactive({ name: '', description: '' })

function canEdit(p) {
  return auth.canEditProject(p)
}

function canDelete(p) {
  return auth.canDeleteProject(p)
}

function formatDate(ts) {
  const d = new Date(ts)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function createProject() {
  try {
    const p = projectStore.createProject(form.name.trim(), form.description.trim())
    ElMessage.success('项目创建成功')
    showCreate.value = false
    form.name = ''
    form.description = ''
    router.push(`/editor?id=${p.id}`)
  } catch (e) {
    ElMessage.error(e.message || '创建失败')
  }
}

function openEditor(p) {
  if (!canEdit(p)) {
    ElMessage.warning('您没有编辑该项目的权限')
    return
  }
  router.push(`/editor?id=${p.id}`)
}

function previewProject(p) {
  localStorage.setItem('datav_preview', JSON.stringify(p.data || { canvasWidth: 1920, canvasHeight: 1080, widgets: [] }))
  window.open('/preview', '_blank')
}

function confirmDelete(p) {
  if (!canDelete(p)) {
    ElMessage.warning('您没有删除该项目的权限')
    return
  }
  ElMessageBox.confirm(`确定删除项目「${p.name}」吗？此操作不可撤销。`, '删除确认', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消'
  }).then(() => {
    try {
      projectStore.deleteProject(p.id)
      ElMessage.success('删除成功')
    } catch (e) {
      ElMessage.error(e.message || '删除失败')
    }
  }).catch(() => {})
}

function doLogout() {
  auth.logout()
  ElMessage.info('已退出登录')
  router.push('/login')
}
</script>

<style scoped>
.project-list-page {
  width: 100vw;
  height: 100vh;
  background: #0d1b2a;
  color: #e0e0e0;
  display: flex;
  flex-direction: column;
}
.header {
  height: 56px;
  background: #1b2838;
  border-bottom: 1px solid #2a3b4d;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  flex-shrink: 0;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.logo {
  font-size: 18px;
  font-weight: bold;
  color: #409eff;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.user-info {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #ccddee;
  font-size: 14px;
}
.main {
  flex: 1;
  overflow: auto;
  padding: 24px 32px;
}
.page-title {
  margin-bottom: 20px;
}
.page-title h2 {
  margin: 0 0 6px;
  font-size: 22px;
}
.count-tip {
  color: #8899aa;
  font-size: 13px;
}
.editor-tip {
  margin-left: 8px;
  color: #e6a23c;
}
.empty {
  padding: 80px 0;
}
.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
}
.project-card {
  background: #1b2838;
  border: 1px solid #2a3b4d;
  border-radius: 10px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  transition: all 0.2s;
}
.project-card:hover {
  border-color: #409eff;
  box-shadow: 0 4px 20px rgba(64, 158, 255, 0.15);
}
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.name {
  font-size: 16px;
  font-weight: bold;
  color: #e0e0e0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 70%;
}
.card-desc {
  color: #8899aa;
  font-size: 13px;
  line-height: 1.5;
  margin-bottom: 14px;
  min-height: 40px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.card-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #667788;
  margin-bottom: 16px;
}
.card-actions {
  display: flex;
  gap: 8px;
  margin-top: auto;
}
.card-actions .el-button {
  flex: 1;
}
</style>
