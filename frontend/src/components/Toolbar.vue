<template>
  <div class="toolbar">
    <div class="toolbar-left">
      <el-button size="small" text @click="goBack">
        <el-icon><ArrowLeft /></el-icon> 返回项目列表
      </el-button>
      <el-divider direction="vertical" />
      <span class="logo">DataV 设计器</span>
      <el-divider direction="vertical" />
      <span class="project-name" :title="project?.name">{{ project?.name || '加载中...' }}</span>
      <el-tag size="small" :type="auth.isAdmin ? 'danger' : 'primary'" effect="plain">
        {{ auth.userRoleLabel }}
      </el-tag>
      <span v-if="project" class="owner-tag" :title="'创建者：' + project.createdByName">
        <el-icon><User /></el-icon>
        {{ project.createdByName }}
      </span>
    </div>
    <div class="toolbar-center">
      <el-button-group>
        <el-button size="small" @click="store.undo" :disabled="!canUndo || !canEdit">
          <el-icon><Arrow-Left /></el-icon> 撤销
        </el-button>
        <el-button size="small" @click="store.redo" :disabled="!canRedo || !canEdit">
          <el-icon><Arrow-Right /></el-icon> 重做
        </el-button>
      </el-button-group>
      <el-divider direction="vertical" />
      <el-button size="small" @click="copyWidget" :disabled="store.selectedIds.length === 0 || !canEdit">
        <el-icon><CopyDocument /></el-icon> 复制
      </el-button>
      <el-button size="small" @click="deleteWidget" :disabled="store.selectedIds.length === 0 || !canEdit">
        <el-icon><Delete /></el-icon> 删除
      </el-button>
      <el-divider direction="vertical" />
      <el-button size="small" @click="clearAll" :disabled="!canEdit">
        <el-icon><Circle-Close /></el-icon> 清空
      </el-button>
    </div>
    <div class="toolbar-right">
      <span class="scale-label">缩放</span>
      <el-slider v-model="store.scale" :min="0.25" :max="1.5" :step="0.05" style="width: 120px; margin: 0 12px" />
      <span class="scale-val">{{ Math.round(store.scale * 100) }}%</span>
      <el-divider direction="vertical" />
      <el-button size="small" type="warning" @click="onSave" :disabled="!canEdit">
        <el-icon><CircleCheck /></el-icon> {{ canEdit ? '保存' : '只读' }}
      </el-button>
      <el-button size="small" type="primary" @click="preview">
        <el-icon><View /></el-icon> 预览
      </el-button>
      <el-button size="small" type="success" @click="exportJSON">
        <el-icon><Download /></el-icon> 导出
      </el-button>
      <el-upload
        action=""
        :auto-upload="false"
        :show-file-list="false"
        :on-change="handleImport"
        :disabled="!canEdit"
        style="display:inline-block; margin-left:8px"
      >
        <el-button size="small" :disabled="!canEdit">
          <el-icon><Upload /></el-icon> 导入
        </el-button>
      </el-upload>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useEditorStore } from '../stores/editor.js'
import { useAuthStore } from '../stores/auth.js'
import { useProjectStore } from '../stores/project.js'
import {
  ArrowLeft, ArrowRight,
  CopyDocument, Delete, CircleClose, View, Download, Upload,
  User, CircleCheck
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const store = useEditorStore()
const auth = useAuthStore()
const projectStore = useProjectStore()
const router = useRouter()

const project = computed(() => projectStore.currentProject)
const canEdit = computed(() => {
  if (!project.value) return false
  return auth.canEditProject(project.value)
})

const canUndo = computed(() => store.historyIndex > 0)
const canRedo = computed(() => store.historyIndex < store.history.length - 1)

function goBack() {
  if (canEdit.value) {
    ElMessageBox.confirm('返回前是否保存当前项目？', '提示', {
      confirmButtonText: '保存并返回',
      cancelButtonText: '不保存',
      distinguishCancelAndClose: true,
      type: 'info'
    }).then(() => {
      onSave()
      router.push('/projects')
    }).catch(action => {
      if (action === 'cancel') router.push('/projects')
    })
  } else {
    router.push('/projects')
  }
}

function copyWidget() {
  if (!canEdit.value) {
    ElMessage.warning('您没有编辑此项目的权限')
    return
  }
  for (const id of store.selectedIds) {
    const w = store.widgets.find(i => i.id === id)
    if (w) {
      store.addWidget(w.type, w.x + 20, w.y + 20, {
        width: w.width,
        height: w.height,
        props: JSON.parse(JSON.stringify(w.props))
      })
    }
  }
}

function deleteWidget() {
  if (!canEdit.value) {
    ElMessage.warning('您没有编辑此项目的权限')
    return
  }
  for (const id of [...store.selectedIds]) {
    store.removeWidget(id)
  }
}

function clearAll() {
  if (!canEdit.value) {
    ElMessage.warning('您没有编辑此项目的权限')
    return
  }
  ElMessageBox.confirm('确定清空画布吗？', '提示', { type: 'warning' }).then(() => {
    store.clearCanvas()
    ElMessage.success('已清空')
  }).catch(() => {})
}

function onSave() {
  if (!canEdit.value) {
    ElMessage.warning('您没有编辑此项目的权限，无法保存')
    return
  }
  try {
    const data = store.exportJSON()
    projectStore.saveCurrentProject(JSON.parse(data))
    ElMessage.success('保存成功')
  } catch (e) {
    ElMessage.error(e.message || '保存失败')
  }
}

function preview() {
  localStorage.setItem('datav_preview', store.exportJSON())
  window.open('/preview', '_blank')
}

function exportJSON() {
  const blob = new Blob([store.exportJSON()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = (project.value?.name || 'datav-project') + '.json'
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success('导出成功')
}

function handleImport(file) {
  if (!canEdit.value) {
    ElMessage.warning('您没有编辑此项目的权限')
    return
  }
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      store.importJSON(e.target.result)
      ElMessage.success('导入成功')
    } catch (err) {
      ElMessage.error('导入失败：' + err.message)
    }
  }
  reader.readAsText(file.raw)
}
</script>

<style scoped>
.toolbar {
  height: 48px;
  background: #1b2838;
  border-bottom: 1px solid #2a3b4d;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  flex-shrink: 0;
}
.toolbar-left, .toolbar-center, .toolbar-right {
  display: flex;
  align-items: center;
}
.logo {
  font-size: 16px;
  font-weight: bold;
  color: #409eff;
}
.project-name {
  font-size: 14px;
  color: #ccddee;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-right: 8px;
}
.owner-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #8899aa;
}
.scale-label { font-size: 12px; color: #8899aa; }
.scale-val { font-size: 12px; color: #ccddee; width: 40px; text-align: right; }
</style>
