<template>
  <div class="row">
    <div class="col-md-8 mx-auto">
      <div class="card">
        <div class="card-header">
          <h3><i class="fas fa-images"></i> Upload Images</h3>
          <p class="mb-0 text-muted">Select multiple images to merge into a single PDF</p>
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
            <i class="fas fa-cloud-upload-alt fa-3x text-muted mb-3"></i>
            <h5>Drag & Drop Images Here</h5>
            <p class="text-muted">or click to select files</p>
            <input 
              ref="fileInput"
              type="file" 
              multiple 
              accept="image/*,.tif,.tiff" 
              style="display: none"
              @change="handleFileSelect"
            >
            <button type="button" class="btn btn-outline-primary">
              <i class="fas fa-folder-open"></i> Choose Files
            </button>
          </div>
          
          <div v-if="selectedFiles.length > 0" class="file-preview mt-3">
            <h6>Selected Files ({{ selectedFiles.length }}):</h6>
            <div class="file-list">
              <div v-for="(file, index) in selectedFiles" :key="index" class="file-item">
                <img :src="file.preview" :alt="file.name" />
                <div>
                  <strong>{{ file.name }}</strong><br>
                  <small class="text-muted">{{ formatFileSize(file.size) }}</small>
                </div>
                <button 
                  @click="removeFile(index)"
                  class="btn btn-sm btn-outline-danger ms-auto"
                >
                  <i class="fas fa-times"></i>
                </button>
              </div>
            </div>
          </div>
          
          <!-- Compression Settings -->
          <div v-if="selectedFiles.length > 0" class="mt-3">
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
                  <i class="fas fa-cog fa-spin"></i> Converting Images to PDF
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
                    <span v-if="progress.percentage > 0">{{ progress.percentage }}%</span>
                    <span v-else>Processing...</span>
                  </div>
                </div>
                <div class="d-flex justify-content-between">
                  <small class="text-muted">{{ progress.status || 'Converting images to PDF...' }}</small>
                  <small class="text-muted" v-if="progress.total > 0">{{ progress.current }} / {{ progress.total }} images</small>
                </div>
                <div class="mt-2">
                  <small class="text-info">
                    <i class="fas fa-info-circle"></i>
                    Keep this tab open. Large batches may take 15-30 minutes.
                  </small>
                </div>
              </div>
            </div>
          </div>
          
          <div v-if="selectedFiles.length > 0" class="mt-3">
            <button 
              @click="convertToPdf" 
              :disabled="isConverting"
              class="btn btn-success btn-lg w-100"
            >
              <i :class="isConverting ? 'fas fa-spinner fa-spin' : 'fas fa-file-pdf'"></i>
              {{ isConverting ? 'Converting...' : 'Convert to PDF' }}
            </button>
          </div>
        </div>
      </div>
      
      <div class="card mt-4">
        <div class="card-body">
          <h6><i class="fas fa-info-circle"></i> Supported Formats</h6>
          <p class="mb-0">JPG, JPEG, PNG, GIF, BMP, TIFF, WebP</p>
          <small class="text-muted">Images will be sorted in natural numeric order (1, 2, 10, etc.)</small>
        </div>
      </div>
      
      <div class="card mt-3">
        <div class="card-body">
          <h6><i class="fas fa-rocket text-success"></i> Performance Tips</h6>
          <ul class="mb-0 small">
            <li><strong>JPG files process fastest</strong> - no conversion needed</li>
            <li><strong>Full quality preserved</strong> - no compression or resizing</li>
            <li><strong>Batch processing</strong> - processes 5 images simultaneously</li>
            <li><strong>Expected speed:</strong> ~20-40 images per minute</li>
            <li><strong>Large batches:</strong> May take 15-30 minutes for 1000+ images</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import { io, Socket } from 'socket.io-client'

interface FileWithPreview extends File {
  preview: string
}

const fileInput = ref<HTMLInputElement>()
const selectedFiles = reactive<FileWithPreview[]>([])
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
  processFiles(files)
}

const handleFileSelect = (e: Event) => {
  const target = e.target as HTMLInputElement
  const files = Array.from(target.files || [])
  processFiles(files)
}

const processFiles = (files: File[]) => {
  const imageFiles = files.filter(file => file.type.startsWith('image/') || file.name.toLowerCase().match(/\.(tif|tiff)$/))
  
  imageFiles.forEach(file => {
    // Check if it's a TIF file (browsers can't preview TIF files)
    const isTifFile = file.name.toLowerCase().match(/\.(tif|tiff)$/)
    
    if (isTifFile) {
      // Use a generic image icon for TIF files
      const fileWithPreview: FileWithPreview = Object.assign(file, {
        preview: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAiIGhlaWdodD0iNTAiIHZpZXdCb3g9IjAgMCA1MCA1MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjUwIiBoZWlnaHQ9IjUwIiByeD0iNCIgZmlsbD0iIzZjNzU3ZCIvPgo8cGF0aCBkPSJNMTUgMzVMMjUgMjVMMzUgMzVIMTVaIiBmaWxsPSIjZmZmIi8+CjxjaXJjbGUgY3g9IjIwIiBjeT0iMjAiIHI9IjMiIGZpbGw9IiNmZmYiLz4KPHR0ZXh0IHg9IjI1IiB5PSI0NSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjgiIGZpbGw9IiNmZmYiIHRleHQtYW5jaG9yPSJtaWRkbGUiPlRJRjwvdGV4dD4KPC9zdmc+'
      })
      selectedFiles.push(fileWithPreview)
    } else {
      // Use normal preview for other image types
      const reader = new FileReader()
      reader.onload = (e) => {
        const fileWithPreview: FileWithPreview = Object.assign(file, {
          preview: e.target?.result as string
        })
        selectedFiles.push(fileWithPreview)
      }
      reader.readAsDataURL(file)
    }
  })
}

const removeFile = (index: number) => {
  selectedFiles.splice(index, 1)
}

const formatFileSize = (bytes: number): string => {
  return (bytes / 1024 / 1024).toFixed(2) + ' MB'
}

const naturalSort = (a: FileWithPreview, b: FileWithPreview): number => {
  // Remove file extensions for comparison
  const aBase = a.name.replace(/\.[^/.]+$/, '')
  const bBase = b.name.replace(/\.[^/.]+$/, '')
  
  // If base names are the same, sort by extension
  if (aBase === bBase) {
    return a.name.localeCompare(b.name)
  }
  
  // Natural numeric sort on base filename
  const regex = /(\d+)/g
  const aParts = aBase.split(regex).filter(Boolean)
  const bParts = bBase.split(regex).filter(Boolean)
  
  const maxLength = Math.max(aParts.length, bParts.length)
  
  for (let i = 0; i < maxLength; i++) {
    const aPart = aParts[i] || ''
    const bPart = bParts[i] || ''
    
    // If both parts are numbers, compare numerically
    if (/^\d+$/.test(aPart) && /^\d+$/.test(bPart)) {
      const diff = parseInt(aPart, 10) - parseInt(bPart, 10)
      if (diff !== 0) return diff
    } else {
      // String comparison
      const diff = aPart.localeCompare(bPart)
      if (diff !== 0) return diff
    }
  }
  
  return 0
}

const convertToPdf = async () => {
  if (selectedFiles.length === 0) return
  
  isConverting.value = true
  progress.value = { current: 0, total: selectedFiles.length, percentage: 0, status: 'Preparing...' }
  
  try {
    // Sort files naturally
    const sortedFiles = [...selectedFiles].sort(naturalSort)
    
    const formData = new FormData()
    sortedFiles.forEach(file => {
      formData.append('images', file)
    })
    
    // Show fallback message for large batches
    if (selectedFiles.length > 100) {
      progress.value = { 
        current: 0, 
        total: selectedFiles.length, 
        percentage: 0, 
        status: `Processing ${selectedFiles.length} images... This may take 15-30 minutes. Please keep this tab open.` 
      }
    }
    
    const response = await axios.post('/api/convert', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'X-Socket-ID': socket?.id || '',
        'X-Quality': quality.value.toString(),
        'X-Max-Size': maxSize.value.toString()
      },
      responseType: 'blob',
      timeout: 30 * 60 * 1000 // 30 minute timeout
    })
    
    // Create download link
    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'merged_images.pdf'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    
    // Clear files after successful conversion
    selectedFiles.splice(0)
    progress.value = { current: 0, total: 0, percentage: 0, status: '' }
    
  } catch (error) {
    console.error('Error converting to PDF:', error)
    if (error.code === 'ECONNABORTED') {
      alert('Processing timeout. The file might be too large. Try with fewer images.')
    } else {
      alert('Error converting images to PDF. Please try again.')
    }
  } finally {
    isConverting.value = false
  }
}

onMounted(() => {
  socket = io('http://localhost:3002', {
    timeout: 60000,
    forceNew: true
  })
  
  socket.on('progress', (data) => {
    progress.value = data
  })
  
  socket.on('error', (error) => {
    console.error('Server error:', error)
    alert(`Server error: ${error.message}`)
    isConverting.value = false
  })
  
  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason)
    if (isConverting.value) {
      console.log('Attempting to reconnect...')
      socket.connect()
    }
  })
  
  socket.on('connect', () => {
    console.log('Socket connected:', socket.id)
  })
})

onUnmounted(() => {
  if (socket) {
    socket.disconnect()
  }
})
</script>