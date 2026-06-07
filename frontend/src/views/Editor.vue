<template>
  <div class="editor-page">
    <Toolbar />
    <div v-if="!canEdit" class="readonly-tip">
      <el-icon><Warning /></el-icon>
      只读模式：您没有编辑此项目的权限，仅可查看
    </div>
    <div class="editor-body" :class="{ 'readonly-mode': !canEdit }">
      <ComponentPanel :readonly="!canEdit" />
      <Canvas :readonly="!canEdit" />
      <PropertyPanel :readonly="!canEdit" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import Toolbar from '../components/Toolbar.vue'
import ComponentPanel from '../components/ComponentPanel.vue'
import Canvas from '../components/Canvas.vue'
import PropertyPanel from '../components/PropertyPanel.vue'
import { useEditorStore } from '../stores/editor.js'
import { useAuthStore } from '../stores/auth.js'
import { useProjectStore } from '../stores/project.js'
import { Warning } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const editorStore = useEditorStore()
const auth = useAuthStore()
const projectStore = useProjectStore()

const project = computed(() => projectStore.currentProject)
const canEdit = computed(() => {
  if (!project.value) return false
  return auth.canEditProject(project.value)
})

let autoSaveTimer = null

function loadProject() {
  const id = route.query.id
  if (!id) {
    ElMessage.error('缺少项目ID')
    router.push('/projects')
    return
  }
  try {
    projectStore.setCurrentProject(id)
  } catch (e) {
    ElMessage.error(e.message || '无权限访问该项目')
    router.push('/projects')
    return
  }
  const p = projectStore.getProjectById(id)
  if (!p) {
    ElMessage.error('项目不存在')
    router.push('/projects')
    return
  }
  if (!auth.canViewProject(p)) {
    ElMessage.warning('您没有查看该项目的权限')
    router.push('/projects')
    return
  }
  if (p.data) {
    editorStore.importJSON(p.data)
  }
}

function saveProject(silent = false) {
  if (!canEdit.value) {
    if (!silent) ElMessage.warning('您没有编辑此项目的权限，无法保存')
    return
  }
  try {
    const data = editorStore.exportJSON()
    projectStore.saveCurrentProject(JSON.parse(data))
    if (!silent) ElMessage.success('保存成功')
  } catch (e) {
    if (!silent) ElMessage.error(e.message || '保存失败')
  }
}

function handleBeforeUnload() {
  if (canEdit.value) saveProject(true)
}

function startAutoSave() {
  autoSaveTimer = setInterval(() => {
    if (canEdit.value) saveProject(true)
  }, 15000)
}

function stopAutoSave() {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer)
    autoSaveTimer = null
  }
}

onMounted(() => {
  loadProject()
  window.addEventListener('beforeunload', handleBeforeUnload)
  startAutoSave()
})

onBeforeUnmount(() => {
  stopAutoSave()
  window.removeEventListener('beforeunload', handleBeforeUnload)
  handleBeforeUnload()
})

defineExpose({ saveProject, canEdit })
</script>

<style scoped>
.editor-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #0d1b2a;
  color: #e0e0e0;
}
.editor-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}
.readonly-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(230, 162, 60, 0.15);
  color: #e6a23c;
  font-size: 13px;
  border-bottom: 1px solid rgba(230, 162, 60, 0.3);
}
.readonly-mode :deep(.canvas-inner),
.readonly-mode :deep(.comp-item),
.readonly-mode :deep(.layer-item),
.readonly-mode :deep(.prop-row) {
  pointer-events: none !important;
}
.readonly-mode :deep(.comp-item) {
  cursor: not-allowed !important;
  opacity: 0.5;
}
</style>
