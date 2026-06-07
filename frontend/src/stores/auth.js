import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const ROLE_ADMIN = 'admin'
export const ROLE_EDITOR = 'editor'

export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref(null)

  const isLoggedIn = computed(() => !!currentUser.value)
  const isAdmin = computed(() => currentUser.value?.role === ROLE_ADMIN)
  const isEditor = computed(() => currentUser.value?.role === ROLE_EDITOR)
  const userName = computed(() => currentUser.value?.name || '')
  const userRole = computed(() => currentUser.value?.role || '')
  const userRoleLabel = computed(() => {
    if (currentUser.value?.role === ROLE_ADMIN) return '管理员'
    if (currentUser.value?.role === ROLE_EDITOR) return '编辑者'
    return ''
  })

  function login(user) {
    currentUser.value = user
    localStorage.setItem('datav_auth', JSON.stringify(user))
  }

  function logout() {
    currentUser.value = null
    localStorage.removeItem('datav_auth')
  }

  function restore() {
    try {
      const saved = localStorage.getItem('datav_auth')
      if (saved) currentUser.value = JSON.parse(saved)
    } catch (e) {
      currentUser.value = null
    }
  }

  function canViewProject(project) {
    if (!project) return false
    if (isAdmin.value) return true
    return project.createdBy === currentUser.value?.id
  }

  function canEditProject(project) {
    if (!project) return false
    if (isAdmin.value) return true
    return project.createdBy === currentUser.value?.id
  }

  function canDeleteProject(project) {
    if (!project) return false
    if (isAdmin.value) return true
    return project.createdBy === currentUser.value?.id
  }

  restore()

  return {
    currentUser, isLoggedIn, isAdmin, isEditor, userName, userRole, userRoleLabel,
    login, logout, restore, canViewProject, canEditProject, canDeleteProject
  }
})
