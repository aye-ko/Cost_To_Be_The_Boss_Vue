<template>
  <div>
    <!-- Hidden file picker. Lives outside the sections so it always exists. -->
    <input ref="fileInput" type="file" accept="image/*" hidden @change="onPhotoPicked" />

    <!-- 1. CHOOSE -->
    <section v-if="step === 'choose'">
      <p class="eyebrow">Recipe capture</p>
      <h1>Add a recipe</h1>
      <p class="muted">How would you like to add it?</p>

      <div class="choices">
        <div class="card choice">
          <h2>Scan a photo</h2>
          <p class="muted">Use a photo of a recipe card, cookbook page, or screenshot.</p>
          <button class="btn btn-primary" @click="openPicker">Choose a photo <span>→</span></button>
        </div>
        <div class="card choice">
          <h2>Type the recipe</h2>
          <p class="muted">Type the ingredients list, or paste it from your notes.</p>
          <button class="btn" @click="step = 'type'">Start writing <span>→</span></button>
        </div>
      </div>

      <p class="muted small">ⓘ You can edit the recipe before saving it.</p>
    </section>

    <!-- 2. CONFIRM -->
    <section v-else-if="step === 'confirm'" class="center">
      <img v-if="previewUrl" :src="previewUrl" alt="Your recipe photo" class="preview" />
      <h1>Use this photo?</h1>
      <div class="row">
        <button class="btn btn-primary" @click="scanPhoto">Yes, Scan</button>
        <button class="btn" @click="replacePhoto">No, Replace Picture</button>
      </div>
    </section>

    <!-- 3. READING -->
    <section v-else-if="step === 'reading'" class="center">
      <img v-if="previewUrl" :src="previewUrl" alt="" class="thumb" />
      <div class="spinner" aria-hidden="true"></div>
      <h1>Reading your recipe...</h1>
      <p class="muted">This usually takes about 2 minutes.</p>
      <p class="muted small">{{ statusMessage }}</p>
      <button class="link" @click="cancelScan">Cancel</button>
    </section>

    <!-- 4a. CAN'T READ -->
    <section v-else-if="step === 'cant-read'" class="center">
      <p>Sorry, we can't read this picture. Please try again with a clearer photo.</p>
      <button class="btn btn-primary" @click="startOver">Try Again</button>
    </section>

    <!-- 4b. CONNECTION PROBLEM -->
    <section v-else-if="step === 'connection-error'" class="center">
      <p>Something went wrong on our end. Please try again.</p>
      <button class="btn btn-primary" @click="startOver">Try Again</button>
    </section>

    <!-- 5. TYPE -->
    <section v-else-if="step === 'type'">
      <button class="link back" @click="startOver">← Add a recipe</button>
      <h1>Type the recipe</h1>
      <p class="muted">One ingredient per line, like: 2 cups flour</p>
      <textarea v-model="typedText" rows="10" :placeholder="'2 cups flour\n1 cup sugar\n2 sticks butter'"></textarea>
      <button class="btn btn-primary" :disabled="!typedText.trim()" @click="readTyped">Read ingredients</button>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { useRecipesStore } from '~/stores/recipes'
import { parseIngredientLine } from '~/utils/parser'

type Step = 'choose' | 'confirm' | 'reading' | 'cant-read' | 'connection-error' | 'type'
type OcrOutcome = string[] | 'cant-read' | 'connection-error' | 'cancelled'

const recipeStore = useRecipesStore()
const config = useRuntimeConfig()

const step = ref<Step>('choose')
const fileInput = ref<HTMLInputElement | null>(null)
const photo = ref<File | null>(null)
const previewUrl = ref<string | null>(null)
const typedText = ref('')
const statusMessage = ref('')

let controller: AbortController | null = null
let messageTimer: ReturnType<typeof setInterval> | null = null

const waitingMessages = [
  'Hang tight, this usually takes a minute or two.',
  'Still working. Photos take a minute or two.',
  'Almost there...',
]

function openPicker() {
  if (fileInput.value) fileInput.value.value = ''
  fileInput.value?.click()
}

function onPhotoPicked(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  clearPhoto()
  photo.value = file
  previewUrl.value = URL.createObjectURL(file)
  step.value = 'confirm'
}

function clearPhoto() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = null
  photo.value = null
}

function replacePhoto() {
  openPicker()
}

function startOver() {
  stopWaiting()
  clearPhoto()
  typedText.value = ''
  step.value = 'choose'
}

async function scanPhoto() {
  if (!photo.value) return
  step.value = 'reading'
  startWaiting()

  let outcome = await sendToOcr(photo.value)
  if (outcome === 'connection-error' && step.value === 'reading') {
    statusMessage.value = 'Taking longer than usual, trying again...'
    outcome = await sendToOcr(photo.value)
  }

  stopWaiting()
  if (outcome === 'cancelled' || step.value !== 'reading') return
  if (Array.isArray(outcome)) finish(outcome)
  else step.value = outcome
}

async function sendToOcr(file: File): Promise<OcrOutcome> {
  controller = new AbortController()
  const formData = new FormData()
  formData.append('file', file)
  try {
    const response = await fetch(`${config.public.apiBase}/ocr`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    })
    if (!response.ok) return 'connection-error'
    const data = await response.json()
    if (!data.lines || data.lines.length === 0) return 'cant-read'
    return data.lines
  } catch {
    if (controller.signal.aborted) return 'cancelled'
    return 'connection-error'
  }
}

function cancelScan() {
  controller?.abort()
  startOver()
}

function readTyped() {
  const lines = typedText.value.split('\n').map(l => l.trim()).filter(Boolean)
  if (lines.length === 0) return
  finish(lines)
}

function finish(lines: string[]) {
  // A new recipe starts clean: remove the previous recipe's lines and details
  recipeStore.draftRecipeIngredients = []
  recipeStore.draftRecipeName = ''
  recipeStore.draftRecipeServingsPerBatch = 1
  recipeStore.draftRecipeHoursPerBatch = 1
  recipeStore.draftRecipeProfitMargin = 0.30
  recipeStore.parsedResults = lines.map(line => parseIngredientLine(line))
  clearPhoto()
  // TEMPORARY: the old recipes page shows the scanned list until the Review screen is built.
  navigateTo('/review')
}

function startWaiting() {
  let i = 0
  statusMessage.value = waitingMessages[0] ?? ''
  messageTimer = setInterval(() => {
    i = Math.min(i + 1, waitingMessages.length - 1)
    statusMessage.value = waitingMessages[i] ?? ''
  }, 30000)
}

function stopWaiting() {
  if (messageTimer) clearInterval(messageTimer)
  messageTimer = null
}

onBeforeUnmount(() => {
  controller?.abort()
  stopWaiting()
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
})
</script>

<style scoped>
.eyebrow {
  color: var(--color-accent);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  margin: 0;
}

h1 {
  font-weight: 400;
  font-size: 40px;
  margin: 8px 0;
}

.choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin: 24px 0;
}

.choice h2 {
  font-size: 20px;
  font-weight: 500;
  margin: 0 0 8px;
}

.choice .btn {
  width: 100%;
  justify-content: space-between;
  margin-top: 16px;
}

.small {
  font-size: 13px;
}

.center {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  min-height: 60vh;
  gap: 12px;
}

.preview {
  max-width: 100%;
  max-height: 50vh;
  border-radius: var(--radius);
  border: 1px solid var(--color-border);
}

.thumb {
  width: 96px;
  border-radius: 8px;
}

.row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

.spinner {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 4px solid var(--color-border);
  border-top-color: var(--color-accent);
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.link {
  background: none;
  border: none;
  color: var(--color-accent);
  font: inherit;
  cursor: pointer;
  padding: 0;
}

.back {
  margin-bottom: 16px;
}

textarea {
  margin: 16px 0;
  resize: vertical;
}

@media (max-width: 640px) {
  .choices {
    grid-template-columns: 1fr;
  }

  h1 {
    font-size: 32px;
  }
}
</style>