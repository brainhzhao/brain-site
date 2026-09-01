<template>
  <div class="about-page">
    <div class="page-header">
      <div class="container">
        <h1 class="page-title">
          <span class="gradient-text">关于我</span>
        </h1>
        <p class="page-desc">了解更多关于我的故事</p>
      </div>
    </div>

    <div class="container">
      <!-- 个人卡片 -->
      <div class="profile-card fade-in-up">
        <div class="profile-glow"></div>
        <div class="profile-top">
          <div class="avatar-wrapper">
            <img :src="profile.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Brain'" alt="Avatar" class="avatar" />
            <div class="avatar-ring"></div>
            <div class="status-dot"></div>
          </div>
          <div class="profile-info">
            <h2 class="profile-name">{{ profile.name || 'Brain' }}</h2>
            <p class="profile-title">{{ profile.title || '全栈开发工程师' }}</p>
            <div class="profile-links">
              <a v-if="profile.email" :href="'mailto:' + profile.email" class="profile-link" title="Email">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
              </a>
              <a v-if="profile.github" :href="profile.github" target="_blank" class="profile-link" title="GitHub">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
        <p class="profile-bio">{{ profile.bio || '热爱技术，专注于 Web 全栈开发。拥有多年开发经验，擅长 Java、Vue、React 等技术栈。喜欢探索新技术，热衷于分享技术心得和生活感悟。' }}</p>
      </div>

      <!-- 技能展示 -->
      <div class="skills-grid fade-in-up" style="animation-delay: 0.2s;">
        <h3 class="grid-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
          技能标签
        </h3>
        <div class="skills-container">
          <div
            v-for="(skill, index) in skills"
            :key="skill"
            class="skill-item"
            :style="{
              animationDelay: `${index * 0.05}s`,
              '--hue': index * 30
            }"
          >
            <span class="skill-name">{{ skill }}</span>
            <div class="skill-bar">
              <div class="skill-fill" :style="{ width: getSkillLevel(skill) + '%' }"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 时间线 -->
      <div class="timeline-section fade-in-up" style="animation-delay: 0.4s;">
        <h3 class="grid-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          成长轨迹
        </h3>
        <div class="timeline">
          <div class="timeline-item" v-for="(item, i) in timeline" :key="i" :style="{ animationDelay: `${i * 0.1 + 0.5}s` }">
            <div class="timeline-dot"></div>
            <div class="timeline-content">
              <span class="timeline-year">{{ item.year }}</span>
              <h4 class="timeline-title">{{ item.title }}</h4>
              <p class="timeline-desc">{{ item.desc }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { profileApi } from '../api'

const profile = ref({})
const skills = ref(['Java', 'Spring Boot', 'Vue.js', 'React', 'MySQL', 'Redis', 'Docker', 'Kubernetes', 'TypeScript', 'Python'])

const timeline = [
  { year: '2024', title: '技术架构师', desc: '负责公司核心系统架构设计，推动微服务化转型' },
  { year: '2022', title: '高级开发工程师', desc: '主导多个核心项目开发，深入全栈技术实践' },
  { year: '2020', title: '开始技术写作', desc: '创建个人博客，分享技术心得，与社区互动交流' },
  { year: '2018', title: '初入编程世界', desc: '开始学习编程，踏上了技术探索之旅' }
]

const skillLevels = {
  'Java': 95, 'Spring Boot': 92, 'Vue.js': 90, 'React': 85,
  'MySQL': 88, 'Redis': 85, 'Docker': 82, 'Kubernetes': 75,
  'TypeScript': 88, 'Python': 78
}

const getSkillLevel = (skill) => skillLevels[skill] || 70

onMounted(async () => {
  try {
    const data = await profileApi.get()
    if (data) {
      profile.value = data
      if (data.skills) {
        try {
          skills.value = JSON.parse(data.skills)
        } catch {}
      }
    }
  } catch {
    profile.value = {
      name: 'Brain',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Brain',
      title: '全栈开发工程师',
      bio: '热爱技术，专注于 Web 全栈开发。拥有多年开发经验，擅长 Java、Vue、React 等技术栈。喜欢探索新技术，热衷于分享技术心得和生活感悟。',
      email: 'brain@example.com',
      github: 'https://github.com/brain'
    }
  }
})
</script>

<style scoped>
.page-header {
  padding: 140px 0 60px;
  text-align: center;
}

.page-title {
  font-size: 2.8rem;
  font-weight: 800;
  margin-bottom: 12px;
}

.page-desc {
  font-size: 1.1rem;
  color: var(--text-secondary);
}

/* Profile Card */
.profile-card {
  position: relative;
  padding: 40px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  margin-bottom: 48px;
  overflow: hidden;
}

.profile-glow {
  position: absolute;
  top: -50px;
  right: -50px;
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, rgba(102, 126, 234, 0.1) 0%, transparent 70%);
  pointer-events: none;
}

.profile-top {
  display: flex;
  align-items: center;
  gap: 32px;
  margin-bottom: 24px;
}

.avatar-wrapper {
  position: relative;
  flex-shrink: 0;
}

.avatar {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid var(--bg-card);
}

.avatar-ring {
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  border: 2px solid transparent;
  background: var(--gradient-primary) border-box;
  -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
  mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  animation: spin 8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.status-dot {
  position: absolute;
  bottom: 8px;
  right: 8px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #00d68f;
  border: 3px solid var(--bg-card);
  animation: pulse 2s ease-in-out infinite;
}

.profile-info {
  flex: 1;
}

.profile-name {
  font-size: 2rem;
  font-weight: 800;
  margin-bottom: 4px;
}

.profile-title {
  font-size: 1.1rem;
  color: var(--primary-light);
  margin-bottom: 12px;
}

.profile-links {
  display: flex;
  gap: 12px;
}

.profile-link {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-primary);
  border: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  transition: var(--transition);
}

.profile-link:hover {
  border-color: var(--primary);
  color: var(--primary-light);
  transform: translateY(-2px);
}

.profile-bio {
  font-size: 1.05rem;
  color: var(--text-secondary);
  line-height: 1.8;
  position: relative;
  z-index: 1;
}

/* Skills */
.grid-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.3rem;
  font-weight: 700;
  margin-bottom: 28px;
  color: var(--text-primary);
}

.grid-title svg {
  color: var(--primary);
}

.skills-grid {
  margin-bottom: 48px;
}

.skills-container {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.skill-item {
  padding: 16px 20px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  animation: fadeInUp 0.5s ease both;
  transition: var(--transition);
}

.skill-item:hover {
  border-color: var(--border-hover);
  transform: translateY(-2px);
}

.skill-name {
  display: block;
  font-size: 0.9rem;
  font-weight: 600;
  margin-bottom: 10px;
  color: var(--text-primary);
}

.skill-bar {
  height: 6px;
  background: var(--bg-primary);
  border-radius: 3px;
  overflow: hidden;
}

.skill-fill {
  height: 100%;
  background: var(--gradient-primary);
  border-radius: 3px;
  transition: width 1.5s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Timeline */
.timeline-section {
  margin-bottom: 48px;
}

.timeline {
  position: relative;
  padding-left: 32px;
}

.timeline::before {
  content: '';
  position: absolute;
  left: 7px;
  top: 8px;
  bottom: 8px;
  width: 2px;
  background: linear-gradient(to bottom, var(--primary), var(--secondary), transparent);
}

.timeline-item {
  position: relative;
  padding-bottom: 36px;
  animation: fadeInUp 0.5s ease both;
}

.timeline-item:last-child {
  padding-bottom: 0;
}

.timeline-dot {
  position: absolute;
  left: -29px;
  top: 6px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--gradient-primary);
  box-shadow: 0 0 0 4px var(--bg-primary), 0 0 0 5px var(--primary);
}

.timeline-content {
  padding: 20px 24px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  transition: var(--transition);
}

.timeline-content:hover {
  border-color: var(--border-hover);
  transform: translateX(8px);
}

.timeline-year {
  display: inline-block;
  padding: 2px 12px;
  background: rgba(102, 126, 234, 0.12);
  border-radius: 12px;
  font-size: 0.8rem;
  color: var(--primary-light);
  margin-bottom: 8px;
}

.timeline-title {
  font-size: 1.1rem;
  font-weight: 700;
  margin-bottom: 6px;
}

.timeline-desc {
  font-size: 0.9rem;
  color: var(--text-secondary);
  line-height: 1.6;
}

@media (max-width: 768px) {
  .profile-top { flex-direction: column; text-align: center; }
  .profile-links { justify-content: center; }
  .skills-container { grid-template-columns: 1fr; }
  .page-title { font-size: 2rem; }
  .profile-card { padding: 24px; }
}
</style>
