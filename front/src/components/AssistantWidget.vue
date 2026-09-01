<template>
  <!-- 全站悬浮 AI 助手 -->
  <div class="site-assistant">
    <button v-if="!open" class="assistant-fab" @click="open = true" title="AI 助手">
      <span class="fab-icon">💬</span>
    </button>

    <transition name="panel">
      <div v-if="open" class="assistant-panel">
        <div class="panel-header">
          <div class="header-title"><span class="dot"></span> Brain 助手</div>
          <button class="panel-close" @click="open = false">✕</button>
        </div>

        <div ref="msgBox" class="panel-messages">
          <div v-if="messages.length === 0" class="empty-hint">
            试试对我说：<br />
            「打开三体」「去文章列表」<br />
            「有多少篇文章」<br />
            「书架里找科幻的书」<br />
            「回到首页」
          </div>
          <div v-for="(m, i) in messages" :key="i" class="msg" :class="m.role">
            <div class="bubble">{{ m.text }}</div>
          </div>
          <div v-if="loading" class="msg assistant">
            <div class="bubble typing"><span></span><span></span><span></span></div>
          </div>
        </div>

        <form class="panel-input" @submit.prevent="send">
          <input v-model="input" type="text" placeholder="说点什么…" :disabled="loading" />
          <button type="submit" :disabled="loading || !input.trim()">发送</button>
        </form>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { assistantApi } from '../api'

const router = useRouter()
const open = ref(false)
const input = ref('')
const loading = ref(false)
const messages = ref([])
const msgBox = ref(null)

// 每个浏览器一个稳定的 sessionId，用于 agent 多轮记忆
function getSessionId() {
  let sid = localStorage.getItem('assistant_session_id')
  if (!sid) {
    sid = 'sess-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
    localStorage.setItem('assistant_session_id', sid)
  }
  return sid
}

async function scrollToBottom() {
  await nextTick()
  if (msgBox.value) msgBox.value.scrollTop = msgBox.value.scrollHeight
}

function runAction(action) {
  if (!action || action.type === 'none') return
  if (action.type === 'navigate' && action.route) {
    router.push(action.route)
  } else if (action.type === 'filter_books' && action.keyword) {
    router.push({ path: '/bookshelf', query: { q: action.keyword } })
  }
}

async function send() {
  const text = input.value.trim()
  if (!text || loading.value) return
  messages.value.push({ role: 'user', text })
  input.value = ''
  loading.value = true
  scrollToBottom()
  try {
    const res = await assistantApi.command(text, getSessionId())
    messages.value.push({ role: 'assistant', text: res.reply || '好的。' })
    runAction(res.action)
  } catch (e) {
    messages.value.push({
      role: 'assistant',
      text: '助手服务连接失败，请确认 agent 服务已启动。'
    })
  } finally {
    loading.value = false
    scrollToBottom()
  }
}
</script>

<style scoped>
.site-assistant { position: fixed; right: 24px; bottom: 24px; z-index: 1200; }

.assistant-fab {
  width: 56px; height: 56px; border-radius: 50%; border: none; cursor: pointer;
  background: linear-gradient(135deg, #667eea, #764ba2);
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.45);
  display: flex; align-items: center; justify-content: center;
  transition: transform 0.2s ease;
}
.assistant-fab:hover { transform: scale(1.08); }
.fab-icon { font-size: 26px; }

.assistant-panel {
  width: 340px; height: 460px; display: flex; flex-direction: column;
  background: rgba(18, 22, 40, 0.94); backdrop-filter: blur(20px);
  border: 1px solid rgba(102, 126, 234, 0.3); border-radius: 16px; overflow: hidden;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);
}

.panel-header {
  display: flex; align-items: center; justify-content: space-between; padding: 12px 16px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.25), rgba(118, 75, 162, 0.25));
  border-bottom: 1px solid rgba(102, 126, 234, 0.2);
}
.header-title { color: #e6ebff; font-weight: 600; font-size: 0.95rem; display: flex; align-items: center; gap: 8px; }
.dot { width: 8px; height: 8px; border-radius: 50%; background: #3bd98a; box-shadow: 0 0 8px #3bd98a; }
.panel-close { background: none; border: none; color: rgba(230, 235, 255, 0.6); cursor: pointer; font-size: 14px; }
.panel-close:hover { color: #ff6b6b; }

.panel-messages { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.empty-hint { color: rgba(180, 190, 230, 0.5); font-size: 0.82rem; line-height: 1.9; text-align: center; margin-top: 24px; }

.msg { display: flex; }
.msg.user { justify-content: flex-end; }
.msg.assistant { justify-content: flex-start; }
.bubble { max-width: 80%; padding: 9px 13px; border-radius: 12px; font-size: 0.86rem; line-height: 1.5; word-break: break-word; }
.msg.user .bubble { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; border-bottom-right-radius: 4px; }
.msg.assistant .bubble { background: rgba(255, 255, 255, 0.08); color: rgba(230, 235, 255, 0.9); border-bottom-left-radius: 4px; }

.typing { display: flex; gap: 4px; }
.typing span { width: 6px; height: 6px; border-radius: 50%; background: rgba(230, 235, 255, 0.6); animation: blink 1.2s infinite; }
.typing span:nth-child(2) { animation-delay: 0.2s; }
.typing span:nth-child(3) { animation-delay: 0.4s; }
@keyframes blink { 0%, 60%, 100% { opacity: 0.3; } 30% { opacity: 1; } }

.panel-input { display: flex; gap: 8px; padding: 12px; border-top: 1px solid rgba(102, 126, 234, 0.2); }
.panel-input input {
  flex: 1; padding: 9px 12px; border-radius: 10px; border: 1px solid rgba(102, 126, 234, 0.25);
  background: rgba(255, 255, 255, 0.05); color: #e6ebff; font-size: 0.86rem; outline: none;
}
.panel-input input:focus { border-color: rgba(102, 126, 234, 0.5); }
.panel-input button {
  padding: 0 16px; border-radius: 10px; border: none; cursor: pointer;
  background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; font-size: 0.86rem;
}
.panel-input button:disabled { opacity: 0.5; cursor: not-allowed; }

.panel-enter-active, .panel-leave-active { transition: all 0.25s ease; transform-origin: bottom right; }
.panel-enter-from, .panel-leave-to { opacity: 0; transform: scale(0.85) translateY(20px); }
</style>
