const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const { PDFDocument } = require('pdf-lib');
const Jimp = require('jimp');
const AdmZip = require('adm-zip');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3001"],
    methods: ["GET", "POST"]
  },
  pingTimeout: 60000,
  pingInterval: 25000
});
const PORT = 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Disable ETag generation globally for large files
app.set('etag', false);

// Configure multer for file uploads - OPTIMIZED
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { 
    fileSize: 500 * 1024 * 1024, // 500MB limit per file
    files: 2000 // Allow up to 2000 files
  }
});

// Natural sort function - sorts by filename without extension, then by extension
function naturalSort(a, b) {
  // Remove file extensions for comparison
  const aBase = a.replace(/\.[^/.]+$/, '');
  const bBase = b.replace(/\.[^/.]+$/, '');
  
  // If base names are the same, sort by extension
  if (aBase === bBase) {
    return a.localeCompare(b);
  }
  
  // Natural numeric sort on base filename
  const regex = /(\d+)/g;
  const aParts = aBase.split(regex).filter(Boolean);
  const bParts = bBase.split(regex).filter(Boolean);
  
  const maxLength = Math.max(aParts.length, bParts.length);
  
  for (let i = 0; i < maxLength; i++) {
    const aPart = aParts[i] || '';
    const bPart = bParts[i] || '';
    
    // If both parts are numbers, compare numerically
    if (/^\d+$/.test(aPart) && /^\d+$/.test(bPart)) {
      const diff = parseInt(aPart, 10) - parseInt(bPart, 10);
      if (diff !== 0) return diff;
    } else {
      // String comparison
      const diff = aPart.localeCompare(bPart);
      if (diff !== 0) return diff;
    }
  }
  
  return 0;
}

// Convert images to PDF with progress tracking - OPTIMIZED VERSION
async function imagesToPdf(imageBuffers, filenames, socketId = null, options = {}) {
  const { quality = 85, maxSize = 2000 } = options;
  try {
    console.log(`Starting PDF creation with ${imageBuffers.length} images`);
    
    if (!imageBuffers || imageBuffers.length === 0) {
      throw new Error('No image buffers provided');
    }
    
    const pdfDoc = await PDFDocument.create();
    
    // Sort filenames naturally and reorder buffers accordingly
    const sortedIndices = filenames
      .map((name, index) => ({ name, index }))
      .sort((a, b) => naturalSort(a.name, b.name))
      .map(item => item.index);
    
    const totalImages = sortedIndices.length;
    const BATCH_SIZE = 3; // Reduce to 3 images at a time for stability
  
  // Emit initial progress
  if (socketId) {
    io.to(socketId).emit('progress', {
      current: 0,
      total: totalImages,
      percentage: 0,
      status: 'Starting conversion...'
    });
  }
  
  // Process images in batches for better performance
  for (let batchStart = 0; batchStart < sortedIndices.length; batchStart += BATCH_SIZE) {
    const batchEnd = Math.min(batchStart + BATCH_SIZE, sortedIndices.length);
    const batch = sortedIndices.slice(batchStart, batchEnd);
    
    console.log(`Processing batch ${Math.floor(batchStart / BATCH_SIZE) + 1}/${Math.ceil(totalImages / BATCH_SIZE)} (images ${batchStart + 1}-${batchEnd})`);
    
    // Process batch in parallel
    const batchPromises = batch.map(async (index, batchIndex) => {
      const imageBuffer = imageBuffers[index];
      const filename = filenames[index];
      const globalIndex = batchStart + batchIndex;
      
      try {
        // Emit progress update (check if socket is still connected)
        if (socketId && io.sockets.sockets.get(socketId)) {
          io.to(socketId).emit('progress', {
            current: globalIndex + 1,
            total: totalImages,
            percentage: Math.round(((globalIndex + 1) / totalImages) * 100),
            status: `Processing ${filename}... (${globalIndex + 1}/${totalImages})`
          });
        }
        
        // Check if it's already a JPEG to skip conversion
        const isJpeg = filename.toLowerCase().match(/\.(jpg|jpeg)$/);
        let jpegBuffer;
        
        if (isJpeg) {
          // Use original JPEG buffer if it's already JPEG
          jpegBuffer = imageBuffer;
          console.log(`Using original JPEG ${filename}: ${(imageBuffer.length / 1024).toFixed(1)}KB`);
        } else {
          // Convert other formats to JPEG with optimized quality
          try {
            const image = await Jimp.read(imageBuffer);
            
            // Resize very large images based on user setting
            if (image.getWidth() > maxSize || image.getHeight() > maxSize) {
              console.log(`Resizing large image ${filename}: ${image.getWidth()}x${image.getHeight()} -> max ${maxSize}px`);
              image.scaleToFit(maxSize, maxSize);
            }
            
            // Apply user-selected quality setting
            jpegBuffer = await image.quality(quality).getBufferAsync(Jimp.MIME_JPEG);
            console.log(`Converted ${filename}: ${(imageBuffer.length / 1024).toFixed(1)}KB -> ${(jpegBuffer.length / 1024).toFixed(1)}KB`);
          } catch (jimpError) {
            console.error(`Jimp failed to process ${filename}:`, jimpError.message);
            throw new Error(`Failed to process image ${filename}: ${jimpError.message}`);
          }
        }
        
        return { jpegBuffer, filename, globalIndex };
        
      } catch (error) {
        console.error(`Error processing image ${filename}:`, error);
        return null;
      }
    });
    
    // Wait for batch to complete
    const batchResults = await Promise.all(batchPromises);
    
    // Add processed images to PDF
    for (const result of batchResults) {
      if (!result) continue;
      
      try {
        const { jpegBuffer, filename } = result;
        
        if (!jpegBuffer || jpegBuffer.length === 0) {
          console.warn(`Empty buffer for ${filename}, skipping`);
          continue;
        }
        
        // Embed image in PDF
        const jpegImage = await pdfDoc.embedJpg(jpegBuffer);
        const { width, height } = jpegImage.scale(1);
        
        // Calculate page size to fit image (optimized)
        const maxWidth = 595; // A4 width in points
        const maxHeight = 842; // A4 height in points
        
        let pageWidth = width;
        let pageHeight = height;
        
        // Scale down if image is too large
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          pageWidth = width * ratio;
          pageHeight = height * ratio;
        }
        
        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        page.drawImage(jpegImage, {
          x: 0,
          y: 0,
          width: pageWidth,
          height: pageHeight,
        });
        
      } catch (pdfError) {
        console.error(`Error adding image to PDF:`, pdfError.message);
        // Continue with other images instead of failing completely
      }
    }
    
    // Force garbage collection hint after each batch
    if (global.gc) {
      global.gc();
    }
    
    // Small delay to prevent blocking the event loop
    await new Promise(resolve => setImmediate(resolve));
  }
  
  // Emit final progress
  if (socketId) {
    io.to(socketId).emit('progress', {
      current: totalImages,
      total: totalImages,
      percentage: 100,
      status: 'Generating PDF file...'
    });
  }
  
  // Save PDF with compression to reduce file size
  return await pdfDoc.save({
    useObjectStreams: false, // Better compression
    addDefaultPage: false
  });
  
  } catch (error) {
    console.error('Error in imagesToPdf:', error);
    throw error;
  }
}

// Route: Convert multiple images to PDF - OPTIMIZED
app.post('/api/convert', upload.array('images'), async (req, res) => {
  // Set a longer timeout for large batches
  req.setTimeout(30 * 60 * 1000); // 30 minutes
  res.setTimeout(30 * 60 * 1000);
  
  let socketId;
  
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No images uploaded' });
    }
    
    socketId = req.headers['x-socket-id'];
    const quality = parseInt(req.headers['x-quality']) || 85;
    const maxSize = parseInt(req.headers['x-max-size']) || 2000;
    
    console.log(`Processing ${req.files.length} images... Socket ID: ${socketId}, Quality: ${quality}%, Max Size: ${maxSize}px`);
    
    // Validate files
    const validFiles = req.files.filter(file => {
      const isValid = file && file.buffer && file.originalname;
      if (!isValid) {
        console.warn(`Invalid file detected: ${file?.originalname || 'unknown'}`);
      }
      return isValid;
    });
    
    if (validFiles.length === 0) {
      return res.status(400).json({ error: 'No valid image files found' });
    }
    
    console.log(`Valid files: ${validFiles.length}/${req.files.length}`);
    
    const imageBuffers = validFiles.map(file => file.buffer);
    const filenames = validFiles.map(file => file.originalname);
    
    const startTime = Date.now();
    
    // Process images with error handling
    const pdfBuffer = await imagesToPdf(imageBuffers, filenames, socketId, { quality, maxSize });
    
    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new Error('PDF generation failed - empty result');
    }
    
    const endTime = Date.now();
    console.log(`PDF generation completed in ${(endTime - startTime) / 1000}s, size: ${(pdfBuffer.length / 1024 / 1024).toFixed(2)}MB`);
    
    // For PDFs larger than 50MB, use file streaming to be safe
    if (pdfBuffer.length > 50 * 1024 * 1024) { // If larger than 50MB
      console.log('Using file streaming for large PDF');
      const tempFilePath = path.join(__dirname, 'temp_individual_pdf.pdf');
      
      try {
        // Write PDF to temporary file
        await fs.writeFile(tempFilePath, pdfBuffer);
        
        // Stream the file to client
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="merged_images.pdf"');
        res.setHeader('Content-Length', pdfBuffer.length);
        
        const fileStream = fsSync.createReadStream(tempFilePath);
        fileStream.pipe(res);
        
        // Clean up temp file after streaming
        fileStream.on('end', async () => {
          try {
            await fs.unlink(tempFilePath);
          } catch (cleanupError) {
            console.error('Error cleaning up temp file:', cleanupError);
          }
        });
        
      } catch (fileError) {
        console.error('Error handling large PDF file:', fileError);
        res.status(500).json({ error: 'Failed to process large PDF file' });
      }
    } else {
      // For smaller PDFs, send directly
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="merged_images.pdf"');
      res.setHeader('Content-Length', pdfBuffer.length);
      res.end(pdfBuffer);
    }
    
  } catch (error) {
    console.error('Error converting images to PDF:', error);
    console.error('Error stack:', error.stack);
    
    // Send error to client via socket if available
    if (socketId && io.sockets.sockets.get(socketId)) {
      io.to(socketId).emit('error', { message: error.message });
    }
    
    // Make sure we send a proper JSON error response
    if (!res.headersSent) {
      res.status(500).json({ 
        error: `Failed to convert images to PDF: ${error.message}`,
        details: error.stack
      });
    }
  }
});

// Route: Convert ZIP file to PDF
app.post('/api/convert-zip', upload.single('zipfile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No ZIP file uploaded' });
    }
    
    const socketId = req.headers['x-socket-id'];
    const quality = parseInt(req.headers['x-quality']) || 85;
    const maxSize = parseInt(req.headers['x-max-size']) || 2000;
    
    console.log(`Processing ZIP file... Socket ID: ${socketId}, Quality: ${quality}%, Max Size: ${maxSize}px`);
    
    // Extract ZIP file
    const zip = new AdmZip(req.file.buffer);
    const zipEntries = zip.getEntries();
    
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.webp'];
    const imageBuffers = [];
    const filenames = [];
    
    zipEntries.forEach(entry => {
      if (!entry.isDirectory) {
        const ext = path.extname(entry.entryName).toLowerCase();
        if (imageExtensions.includes(ext)) {
          imageBuffers.push(entry.getData());
          filenames.push(path.basename(entry.entryName));
        }
      }
    });
    
    if (imageBuffers.length === 0) {
      return res.status(400).json({ error: 'No valid images found in ZIP file' });
    }
    
    const pdfBuffer = await imagesToPdf(imageBuffers, filenames, socketId, { quality, maxSize });
    
    console.log(`ZIP PDF generation completed, size: ${(pdfBuffer.length / 1024 / 1024).toFixed(2)}MB`);
    
    // For PDFs larger than 50MB, use file streaming to be safe
    if (pdfBuffer.length > 50 * 1024 * 1024) { // If larger than 50MB
      console.log('Using file streaming for large ZIP PDF');
      const tempFilePath = path.join(__dirname, 'temp_batch_pdf.pdf');
      
      try {
        // Write PDF to temporary file
        await fs.writeFile(tempFilePath, pdfBuffer);
        
        // Stream the file to client
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="batch_merged_images.pdf"');
        res.setHeader('Content-Length', pdfBuffer.length);
        
        const fileStream = fsSync.createReadStream(tempFilePath);
        fileStream.pipe(res);
        
        // Clean up temp file after streaming
        fileStream.on('end', async () => {
          try {
            await fs.unlink(tempFilePath);
          } catch (cleanupError) {
            console.error('Error cleaning up temp file:', cleanupError);
          }
        });
        
      } catch (fileError) {
        console.error('Error handling large PDF file:', fileError);
        res.status(500).json({ error: 'Failed to process large PDF file' });
      }
    } else {
      // For smaller PDFs, send directly
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="batch_merged_images.pdf"');
      res.setHeader('Content-Length', pdfBuffer.length);
      res.end(pdfBuffer);
    }
    
  } catch (error) {
    console.error('Error converting ZIP to PDF:', error);
    console.error('Error stack:', error.stack);
    console.error('Error code:', error.code);
    console.error('Error name:', error.name);
    
    // Send error to client via socket if available
    if (socketId && io.sockets.sockets.get(socketId)) {
      io.to(socketId).emit('error', { message: error.message });
    }
    
    // Make sure we send a proper JSON error response
    if (!res.headersSent) {
      res.status(500).json({ 
        error: `Failed to process ZIP file: ${error.message}`,
        code: error.code,
        details: error.stack
      });
    }
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Image to PDF Converter API is running' });
});

// Shutdown endpoint
app.post('/api/shutdown', (req, res) => {
  console.log('Shutdown request received');
  res.json({ message: 'Server shutting down...' });
  
  // Give time for response to be sent, then shutdown
  setTimeout(() => {
    console.log('Shutting down server...');
    
    // Try to kill the parent process (concurrently) to stop both servers
    if (process.env.NODE_ENV !== 'production') {
      try {
        // Kill the entire process group to stop both frontend and backend
        process.kill(-process.pid, 'SIGTERM');
      } catch (error) {
        console.log('Could not kill process group, exiting normally');
        process.exit(0);
      }
    } else {
      process.exit(0);
    }
  }, 1000);
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('API endpoints:');
  console.log('  POST /api/convert - Convert multiple images to PDF');
  console.log('  POST /api/convert-zip - Convert ZIP file to PDF');
  console.log('  GET /api/health - Health check');
  console.log('WebSocket server ready for progress updates');
});