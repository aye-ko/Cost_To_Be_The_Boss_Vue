<template>
  <header class="site-header">
    <NuxtLink to="/" class="logo">Cost To Be The Boss</NuxtLink>
    <nav class="nav-desktop">
      <NuxtLink v-for="tab in tabs" :key="tab.to" :to="tab.to" class="nav-link">
        {{ tab.label }}
      </NuxtLink>
    </nav>
  </header>

  <nav class="nav-mobile">
    <NuxtLink v-for="tab in tabs" :key="tab.to" :to="tab.to" class="tab">
      {{ tab.label }}
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
const tabs = [
  { label: 'Recipes', to: '/recipes' },
  { label: 'Pantry', to: '/pantry' },
  { label: 'Batch planner', to: '/scaling' },
  { label: 'My business', to: '/my-business' },
]
</script>

<style scoped>
.site-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
}

.logo {
  color: var(--color-text);
  text-decoration: none;
  font-weight: 500;
  font-size: 18px;
}

.nav-desktop {
  display: flex;
  gap: 24px;
}

.nav-link {
  color: var(--color-muted);
  text-decoration: none;
}

.nav-link.router-link-active {
  color: var(--color-accent);
}

.nav-mobile {
  display: none;
}

@media (max-width: 640px) {
  .nav-desktop {
    display: none;
  }

  .nav-mobile {
    display: flex;
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: var(--color-card);
    border-top: 1px solid var(--color-border);
  }

  .tab {
    flex: 1;
    text-align: center;
    padding: 12px 4px 16px;
    font-size: 12px;
    color: var(--color-muted);
    text-decoration: none;
  }

  .tab.router-link-active {
    color: var(--color-accent);
  }
}
</style>