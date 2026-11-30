<template>
  <Teleport to="body">
    <div v-if="visible" class="erp-login-gate">
      <form class="erp-login-gate__card" @submit.prevent="submit">
        <div class="erp-login-gate__title">咸鱼外卖助手</div>
        <div class="erp-login-gate__sub">泛亚采购工作台 · 员工实名登录</div>
        <input
          v-model.trim="username"
          class="erp-login-gate__input"
          placeholder="员工账号（如 liming）"
          autocomplete="username"
          :disabled="busy"
        />
        <input
          v-model="password"
          class="erp-login-gate__input"
          type="password"
          :placeholder="hasSavedPassword ? '已记住密码，直接点登录' : '密码'"
          autocomplete="current-password"
          :disabled="busy"
        />
        <label class="erp-login-gate__remember">
          <input v-model="remember" type="checkbox" :disabled="busy" /> 记住密码
        </label>
        <div v-if="error" class="erp-login-gate__error">{{ error }}</div>
        <button class="erp-login-gate__btn" type="submit" :disabled="busy">
          {{ busy ? '登录中…' : '登录' }}
        </button>

        <div class="erp-login-gate__quick">
          <div class="erp-login-gate__quick-label">快速填入岗位账号</div>
          <div class="erp-login-gate__quick-grid">
            <button
              v-for="preset in QUICK_ROLES"
              :key="preset.username"
              type="button"
              class="erp-login-gate__quick-chip"
              :disabled="busy"
              @click="fillAndLogin(preset)"
            >
              {{ preset.label }}
            </button>
          </div>
        </div>
      </form>
    </div>
  </Teleport>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const QUICK_ROLES = [
  { username: 'liming', label: '李明 · 采购' },
  { username: 'wangzg', label: '王主管 · 主管' },
  { username: 'zhaocg', label: '赵仓管 · 仓管' },
  { username: 'chenkj', label: '陈会计 · 财务' },
  { username: 'newbie', label: '陈小新 · 新人' }
]

const visible = ref(false)
const busy = ref(false)
const username = ref('')
const password = ref('')
const remember = ref(true)
const error = ref('')
const hasSavedPassword = ref(false)
let hadLogin = false
let savedUsername = ''

function done() {
  window.location.reload()
}

async function fillAndLogin(preset) {
  if (busy.value) return
  username.value = preset.username
  password.value = 'Panasia@2026'
  hasSavedPassword.value = false
  await submit()
}

async function submit() {
  if (busy.value) return
  error.value = ''
  const useSaved = hasSavedPassword.value && !password.value && username.value === savedUsername
  if (!username.value || (!password.value && !useSaved)) {
    error.value = '请输入账号和密码'
    return
  }
  busy.value = true
  const r = useSaved
    ? await window.api.erpLoginRemembered()
    : await window.api.erpLogin({ username: username.value, password: password.value, remember: remember.value })
  busy.value = false
  if (r?.ok) return done()
  error.value = r?.reason || '登录失败'
}

function onLoginRequired(e) {
  if (hadLogin && !visible.value) error.value = e?.detail?.msg || ''
  visible.value = true
}

onMounted(async () => {
  window.addEventListener('erp-login-required', onLoginRequired)
  if (!window.api?.erpAuthState) return
  const s = await window.api.erpAuthState()
  if (s?.loggedIn) return
  hadLogin = !!s?.username
  if (hadLogin && !s?.loggedOut && !error.value) error.value = '登录已过期，请重新登录'
  username.value = savedUsername = s?.username || ''
  remember.value = s?.username ? !!s.remember : true
  hasSavedPassword.value = !!s?.remember
  visible.value = true
})

onUnmounted(() => window.removeEventListener('erp-login-required', onLoginRequired))
</script>

<style scoped>
.erp-login-gate {
  position: fixed;
  inset: 0;
  z-index: 5000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #121214;
}
.erp-login-gate__card {
  width: 356px;
  padding: 30px 28px 24px;
  border-radius: 12px;
  background: #232326;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: #e8e8ea;
}
.erp-login-gate__title {
  font-size: 20px;
  font-weight: 600;
  color: #f0a020;
}
.erp-login-gate__sub {
  font-size: 13px;
  color: #9a9aa0;
  margin-bottom: 4px;
}
.erp-login-gate__input {
  height: 38px;
  padding: 0 12px;
  border-radius: 6px;
  border: 1px solid #3a3a3f;
  background: #18181b;
  color: #e8e8ea;
  font-size: 14px;
  outline: none;
}
.erp-login-gate__input:focus {
  border-color: #f0a020;
}
.erp-login-gate__remember {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #b5b5ba;
  user-select: none;
}
.erp-login-gate__error {
  font-size: 13px;
  color: #e88080;
}
.erp-login-gate__btn {
  height: 40px;
  border: none;
  border-radius: 6px;
  background: #f0a020;
  color: #1a1a1a;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}
.erp-login-gate__btn:disabled {
  opacity: 0.6;
  cursor: default;
}
.erp-login-gate__quick {
  margin-top: 6px;
  padding-top: 12px;
  border-top: 1px dashed #3a3a3f;
}
.erp-login-gate__quick-label {
  font-size: 12px;
  color: #9a9aa0;
  margin-bottom: 8px;
}
.erp-login-gate__quick-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.erp-login-gate__quick-chip {
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid #3a3a3f;
  background: #18181b;
  color: #d4d4d8;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}
.erp-login-gate__quick-chip:hover {
  border-color: #f0a020;
  color: #f0a020;
}
</style>
