import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useProjectStore } from '../stores/project.js'
import { ElMessage } from 'element-plus'

const routes = [
  { path: '/login', component: () => import('../views/Login.vue'), meta: { public: true } },
  { path: '/projects', component: () => import('../views/ProjectList.vue') },
  { path: '/editor', component: () => import('../views/Editor.vue') },
  { path: '/preview', component: () => import('../views/Preview.vue'), meta: { public: true } },
  { path: '/', redirect: '/projects' }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const auth = useAuthStore()
  auth.restore()

  if (to.meta.public) {
    next()
    return
  }

  if (!auth.isLoggedIn) {
    ElMessage.warning('请先登录')
    next({ path: '/login' })
    return
  }

  if (to.path === '/editor') {
    const projectStore = useProjectStore()
    const id = to.query.id
    if (!id) {
      ElMessage.error('缺少项目ID')
      next({ path: '/projects' })
      return
    }
    const p = projectStore.getProjectById(id)
    if (!p) {
      ElMessage.error('项目不存在')
      next({ path: '/projects' })
      return
    }
    if (!auth.canViewProject(p)) {
      ElMessage.warning('您没有查看该项目的权限')
      next({ path: '/projects' })
      return
    }
  }

  next()
})

export default router
