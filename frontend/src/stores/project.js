import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './auth.js'

const STORAGE_KEY = 'datav_projects'

function genProjectId() {
  return 'p_' + Date.now() + '_' + Math.floor(Math.random() * 10000)
}

const DEMO_USERS = [
  { id: 'admin_1', name: '超级管理员', role: 'admin' },
  { id: 'editor_alice', name: '编辑者Alice', role: 'editor' },
  { id: 'editor_bob', name: '编辑者Bob', role: 'editor' }
]

export const useProjectStore = defineStore('project', () => {
  const projects = ref([])
  const currentProjectId = ref(null)
  const auth = useAuthStore()

  const currentProject = computed(() =>
    projects.value.find(p => p.id === currentProjectId.value) || null
  )

  const visibleProjects = computed(() => {
    if (auth.isAdmin) return projects.value
    return projects.value.filter(p => p.createdBy === auth.currentUser?.id)
  })

  function _persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects.value))
  }

  function restore() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        projects.value = JSON.parse(saved)
      } else {
        _seedDemoData()
      }
    } catch (e) {
      projects.value = []
      _seedDemoData()
    }
  }

  function _seedDemoData() {
    projects.value = [
      {
        id: genProjectId(),
        name: '运营数据大屏',
        description: '整体运营情况概览',
        createdBy: 'editor_alice',
        createdByName: '编辑者Alice',
        createdAt: Date.now() - 86400000 * 3,
        updatedAt: Date.now() - 86400000,
        data: { canvasWidth: 1920, canvasHeight: 1080, widgets: [] }
      },
      {
        id: genProjectId(),
        name: '销售业绩看板',
        description: '各区域销售业绩分析',
        createdBy: 'editor_bob',
        createdByName: '编辑者Bob',
        createdAt: Date.now() - 86400000 * 5,
        updatedAt: Date.now() - 86400000 * 2,
        data: { canvasWidth: 1920, canvasHeight: 1080, widgets: [] }
      },
      {
        id: genProjectId(),
        name: '公共展示大屏',
        description: '管理员维护的公共项目',
        createdBy: 'admin_1',
        createdByName: '超级管理员',
        createdAt: Date.now() - 86400000 * 10,
        updatedAt: Date.now() - 86400000 * 4,
        data: { canvasWidth: 1920, canvasHeight: 1080, widgets: [] }
      }
    ]
    _persist()
  }

  function createProject(name, description, data) {
    if (!auth.isLoggedIn) {
      throw new Error('未登录，无法创建项目')
    }
    const now = Date.now()
    const project = {
      id: genProjectId(),
      name: name || '未命名项目',
      description: description || '',
      createdBy: auth.currentUser.id,
      createdByName: auth.currentUser.name,
      createdAt: now,
      updatedAt: now,
      data: data || { canvasWidth: 1920, canvasHeight: 1080, widgets: [] }
    }
    projects.value.unshift(project)
    _persist()
    return project
  }

  function updateProject(id, patch) {
    const p = projects.value.find(i => i.id === id)
    if (!p) return null
    if (!auth.canEditProject(p)) {
      throw new Error('无权限编辑该项目')
    }
    if (patch.name !== undefined) p.name = patch.name
    if (patch.description !== undefined) p.description = patch.description
    if (patch.data !== undefined) p.data = patch.data
    p.updatedAt = Date.now()
    _persist()
    return p
  }

  function deleteProject(id) {
    const p = projects.value.find(i => i.id === id)
    if (!p) return false
    if (!auth.canDeleteProject(p)) {
      throw new Error('无权限删除该项目')
    }
    projects.value = projects.value.filter(i => i.id !== id)
    if (currentProjectId.value === id) currentProjectId.value = null
    _persist()
    return true
  }

  function getProjectById(id) {
    return projects.value.find(p => p.id === id) || null
  }

  function setCurrentProject(id) {
    if (id) {
      const p = getProjectById(id)
      if (!p || !auth.canViewProject(p)) {
        throw new Error('无权限访问该项目')
      }
    }
    currentProjectId.value = id
  }

  function saveCurrentProject(data) {
    if (!currentProjectId.value) return null
    return updateProject(currentProjectId.value, { data })
  }

  restore()

  return {
    projects, currentProjectId, currentProject, visibleProjects,
    restore, createProject, updateProject, deleteProject,
    getProjectById, setCurrentProject, saveCurrentProject
  }
})

export { DEMO_USERS }
