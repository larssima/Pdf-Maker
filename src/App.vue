<template>
  <div id="app">
    <nav class="navbar navbar-expand-lg navbar-dark bg-primary">
      <div class="container">
        <router-link class="navbar-brand" to="/">
          <i class="fas fa-file-pdf"></i> Image to PDF Converter
        </router-link>
        <div class="navbar-nav ms-auto">
          <router-link class="nav-link" to="/">
            <i class="fas fa-upload"></i> Upload Images
          </router-link>
          <router-link class="nav-link" to="/batch">
            <i class="fas fa-file-archive"></i> Batch Upload
          </router-link>
          <button 
            @click="shutdownApp" 
            class="btn btn-outline-light btn-sm ms-2"
            title="Shutdown application"
          >
            <i class="fas fa-power-off"></i> Exit
          </button>
        </div>
      </div>
    </nav>

    <div class="container mt-4">
      <router-view />
    </div>
  </div>
</template>

<script setup lang="ts">
import axios from 'axios'

const shutdownApp = async () => {
  const confirmed = confirm('Are you sure you want to exit the application? This will close both servers and the browser tab.')
  
  if (confirmed) {
    try {
      // Show loading message
      const loadingDiv = document.createElement('div')
      loadingDiv.innerHTML = `
        <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
                    background: rgba(0,0,0,0.8); color: white; display: flex; 
                    align-items: center; justify-content: center; z-index: 9999; 
                    font-size: 24px; font-family: Arial;">
          <div style="text-align: center;">
            <i class="fas fa-spinner fa-spin"></i><br>
            Shutting down servers...<br>
            <small>Backend stopped. Close this tab and press Ctrl+C in terminal to stop frontend.</small>
          </div>
        </div>
      `
      document.body.appendChild(loadingDiv)
      
      // Send shutdown request to server
      await axios.post('/api/shutdown', {}, { timeout: 2000 })
      
    } catch (error) {
      console.log('Server shutdown initiated or already stopped')
    }
    
    // Close the browser tab/window after a short delay
    setTimeout(() => {
      window.close()
      
      // If window.close() doesn't work (some browsers block it), 
      // redirect to a blank page with instructions
      setTimeout(() => {
        document.body.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: center; 
                      height: 100vh; font-family: Arial; text-align: center; 
                      background: #f8f9fa;">
            <div>
              <h2>Application Shutdown</h2>
              <p>The backend server has been stopped.</p>
              <p><strong>To fully exit:</strong></p>
              <p>Go to your terminal and press <kbd>Ctrl+C</kbd> to stop the development server.</p>
              <p>Then you can close this browser tab.</p>
            </div>
          </div>
        `
      }, 500)
    }, 2000)
  }
}
</script>

<style>
.router-link-active {
  font-weight: bold;
}

.drop-zone {
  border: 2px dashed #ccc;
  border-radius: 10px;
  padding: 40px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
}

.drop-zone:hover,
.drop-zone.dragover {
  border-color: #007bff;
  background-color: #f8f9fa;
}

.file-preview {
  max-height: 300px;
  overflow-y: auto;
}

.file-item {
  display: flex;
  align-items: center;
  padding: 8px;
  border: 1px solid #dee2e6;
  border-radius: 5px;
  margin-bottom: 5px;
}

.file-item img {
  width: 50px;
  height: 50px;
  object-fit: cover;
  border-radius: 3px;
  margin-right: 10px;
  background-color: #f8f9fa;
}

.btn-outline-light:hover {
  background-color: rgba(255, 255, 255, 0.1);
  border-color: #fff;
}
</style>