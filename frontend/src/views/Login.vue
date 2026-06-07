<template>
  <div class="login-page">
    <div class="login-box">
      <h1 class="title">DataV 设计器</h1>
      <p class="subtitle">数据可视化大屏编辑器</p>
      <el-divider />
      <p class="select-tip">请选择登录身份：</p>
      <div class="user-list">
        <div
          v-for="user in users"
          :key="user.id"
          class="user-card"
          :class="{ active: selectedId === user.id }"
          @click="selectedId = user.id"
        >
          <div class="avatar">
            <el-icon :size="32"><User /></el-icon>
          </div>
          <div class="info">
            <div class="name">{{ user.name }}</div>
            <div class="role">
              <el-tag :type="user.role === 'admin' ? 'danger' : 'primary'" size="small">
                {{ user.role === 'admin' ? '管理员' : '编辑者' }}
              </el-tag>
            </div>
            <div class="desc" v-if="user.role === 'admin'">可查看、编辑、删除所有项目</div>
            <div class="desc" v-else>仅可操作自己创建的项目</div>
          </div>
          <div class="check" v-if="selectedId === user.id">
            <el-icon color="#409eff" :size="20"><Check /></el-icon>
          </div>
        </div>
      </div>
      <el-button
        type="primary"
        size="large"
        class="login-btn"
        :disabled="!selectedId"
        @click="doLogin"
      >
        登录
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { DEMO_USERS } from '../stores/project.js'
import { User, Check } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const router = useRouter()
const auth = useAuthStore()
const users = DEMO_USERS
const selectedId = ref('admin_1')

function doLogin() {
  const user = users.find(u => u.id === selectedId.value)
  if (!user) return
  auth.login({ id: user.id, name: user.name, role: user.role })
  ElMessage.success(`欢迎，${user.name}`)
  router.push('/projects')
}
</script>

<style scoped>
.login-page {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #0d1b2a 0%, #1b2838 50%, #2a3b4d 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}
.login-box {
  width: 480px;
  background: rgba(27, 40, 56, 0.95);
  border: 1px solid #2a3b4d;
  border-radius: 12px;
  padding: 32px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}
.title {
  margin: 0;
  font-size: 28px;
  color: #409eff;
  text-align: center;
}
.subtitle {
  margin: 8px 0 0;
  text-align: center;
  color: #8899aa;
  font-size: 14px;
}
.select-tip {
  margin: 8px 0 16px;
  color: #ccddee;
  font-size: 14px;
}
.user-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}
.user-card {
  display: flex;
  align-items: center;
  padding: 14px 16px;
  background: #0d1b2a;
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}
.user-card:hover {
  border-color: #2a3b4d;
  background: #162232;
}
.user-card.active {
  border-color: #409eff;
  background: rgba(64, 158, 255, 0.1);
}
.avatar {
  width: 48px;
  height: 48px;
  background: #2a3b4d;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8899aa;
  margin-right: 14px;
  flex-shrink: 0;
}
.info {
  flex: 1;
}
.name {
  font-size: 16px;
  font-weight: bold;
  color: #e0e0e0;
  margin-bottom: 4px;
}
.role {
  margin-bottom: 4px;
}
.desc {
  font-size: 12px;
  color: #8899aa;
}
.check {
  flex-shrink: 0;
}
.login-btn {
  width: 100%;
}
</style>
