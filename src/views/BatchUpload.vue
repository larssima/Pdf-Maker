<template>
  <div class="row">
    <div class="col-md-8 mx-auto">
      <div class="card">
        <div class="card-header">
          <h3><i class="fas fa-file-archive"></i> Batch Upload (ZIP)</h3>
          <p class="mb-0 text-muted">Upload a ZIP file containing images to merge into a PDF</p>
        </div>
        <div class="card-body">
          <div 
            class="drop-zone" 
            :class="{ dragover: isDragOver }"
            @click="triggerFileInput"
            @dragover.prevent="handleDragOver"
            @dragleave="handleDragLeave"
            @drop.prevent="handleDrop"
          >
            <i class="fas fa-file-archive fa-3x text-muted mb-3"></i>
            <h5>Drag & Drop ZIP File Here</h5>
            <p class="text-muted">or click to select a ZIP file</p>
            <input 
              ref="fileInput"
              type="file" 
              accept=".zip" 
              style="display: none"
              @change="handleFileSelect"
            >
            <button type="button" class="btn btn-outline-primary">
              <i class="fas fa-folder-open"></i> Choose ZIP File
            </button>
          </div>
          
          <div v-if="selectedZip" class="mt-3">
            <div class="alert alert-info">
              <i class="fas fa-info-circle"></i>
              <strong>{{ selectedZip.name }}</strong> selected
              <br><small>Size: {{ formatFileSize(selectedZip.size) }}</small>
            </div>
          </div>
          
          <!-- Compression Settings -->
          <div v-if="selectedZip" class="mt-3">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">
                  <i class="fas fa-cogs"></i> Optimization Settings
                </h6>
                <div class="row">
                  <div class="col-md-6">
                    <label for="quality" class="form-label">JPEG Quality: {{ quality }}%</label>
                    <input 
                      type="range" 
                      class="form-range" 
                      id="quality"
                      v-model="quality"
                      min="50" 
                      max="100" 
                      step="5"
                    >
                    <small class="text-muted">Higher = better quality, larger file</small>
                  </div>
                  <div class="col-md-6">
                    <label for="maxSize" class="form-label">Max Image Size: {{ maxSize }}px</label>
                    <input 
                      type="range" 
                      class="form-range" 
                      id="maxSize"
                      v-model="maxSize"
                      min="1000" 
                      max="4000" 
                      step="200"
                    >
                    <small class="text-muted">Images larger than this will be resized</small>
                  </div>
                </div>
                <div class="mt-2">
                  <small class="text-info">
                    <i class="fas fa-lightbulb"></i>
                    <strong>Recommended:</strong> Quality 85%, Max Size 2000px for balanced quality/size
                  </small>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Progress Bar -->
          <div v-if="isConverting" class="mt-3">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">
                  <i class="fas fa-cog fa-spin"></i> Processing ZIP File
                </h6>
                <div class="progress mb-2" style="height: 25px;">
                  <div 
                    class="progress-bar progress-bar-striped progress-bar-animated" 
                    role="progressbar" 
                    :style="{ width: progress.percentage + '%' }"
                    :aria-valuenow="progress.percentage"
                    aria-valuemin="0" 
                    aria-valuemax="100"
                  >
                    {{ progress.percentage }}%
                  </div>
                </div>
                <div class="d-flex justify-content-between">
                  <small class="text-muted">{{ progress.status }}</small>
                  <small class="text-muted" v-if="progress.total > 0">{{ progress.current }} / {{ progress.total }} images</small>
                </div>
              </div>
            </div>
          </div>
          
          <div v-if="selectedZip" class="mt-3">
            <button 
              @click="convertZipToPdf" 
              :disabled="isConverting"
              class="btn btn-success btn-lg w-100"
            >
              <i :class="isConverting ? 'fas fa-spinner fa-spin' : 'fas fa-file-pdf'"></i>
              {{ isConverting ? 'Processing ZIP...' : 'Extract & Convert to PDF' }}
            </button>
          </div>
        </div>
      </div>
      
      <div class="card mt-4">
        <div class="card-body">
          <h6><i class="fas fa-lightbulb"></i> How it works</h6>
          <ul class="mb-0">
            <li>Create a ZIP file containing your images</li>
            <li>Images can be in any folder structure within the ZIP</li>
            <li>All images will be found and sorted numerically</li>
            <li>Supported formats: JPG, JPEG, PNG, GIF, BMP, TIFF, WebP</li>
          </ul>
        </div>
      </div>
      
      <div class="card mt-3">
        <div class="card-body">
          <h6><i class="fas fa-exclamation-triangle text-warning"></i> Tips</h6>
          <ul class="mb-0">
            <li>Name your images with numbers for proper sorting (1.jpg, 2.jpg, 10.jpg)</li>
            <li>Maximum file size: 100MB</li>
            <li>The ZIP file will be processed on the server and then deleted</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import { io, Socket } from 'socket.io-client'

const fileInput = ref<HTMLInputElement>()
const selectedZip = ref<File | null>(null)
const isDragOver = ref(false)
const isConverting = ref(false)
const progress = ref({
  current: 0,
  total: 0,
  percentage: 0,
  status: ''
})
const quality = ref(85)
const maxSize = ref(2000)

let socket: Socket | null = null

const triggerFileInput = () => {
  fileInput.value?.click()
}

const handleDragOver = (e: DragEvent) => {
  e.preventDefault()
  isDragOver.value = true
}

const handleDragLeave = () => {
  isDragOver.value = false
}

const handleDrop = (e: DragEvent) => {
  isDragOver.value = false
  const files = Array.from(e.dataTransfer?.files || [])
  const zipFile = files.find(file => file.name.toLowerCase().endsWith('.zip'))
  
  if (zipFile) {
    selectedZip.value = zipFile
  }
}

const handleFileSelect = (e: Event) => {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  
  if (file && file.name.toLowerCase().endsWith('.zip')) {
    selectedZip.value = file
  }
}

const formatFileSize = (bytes: number): string => {
  return (bytes / 1024 / 1024).toFixed(2) + ' MB'
}

const convertZipToPdf = async () => {
  if (!selectedZip.value) return
  
  isConverting.value = true
  progress.value = { current: 0, total: 0, percentage: 0, status: 'Extracting ZIP file...' }
  
  try {
    const formData = new FormData()
    formData.append('zipfile', selectedZip.value)
    
    const response = await axios.post('/api/convert-zip', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'X-Socket-ID': socket?.id || '',
        'X-Quality': quality.value.toString(),
        'X-Max-Size': maxSize.value.toString()
      },
      responseType: 'blob'
    })
    
    // Create download link
    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'batch_merged_images.pdf'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    
    // Clear file after successful conversion
    selectedZip.value = null
    if (fileInput.value) {
      fileInput.value.value = ''
    }
    progress.value = { current: 0, total: 0, percentage: 0, status: '' }
    
  } catch (error) {
    console.error('Error converting ZIP to PDF:', error)
    alert('Error processing ZIP file. Please try again.')
  } finally {
    isConverting.value = false
  }
}

onMounted(() => {
  socket = io('http://localhost:3002')
  
  socket.on('progress', (data) => {
    progress.value = data
  })
})

onUnmounted(() => {
  if (socket) {
    socket.disconnect()
  }
})
</script>