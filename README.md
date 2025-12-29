# Image to PDF Converter

A modern web application for converting images to PDF with advanced quality controls and batch processing capabilities.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)
![Vue.js](https://img.shields.io/badge/vue-3.x-green.svg)
![TypeScript](https://img.shields.io/badge/typescript-5.x-blue.svg)

## ✨ Features

### 🖼️ **Image Processing**
- **Multiple Upload Methods**: Individual files or ZIP batch upload
- **Format Support**: JPG, JPEG, PNG, GIF, BMP, TIFF, WebP
- **Smart Sorting**: Natural numeric ordering (1, 2, 10 instead of 1, 10, 2)
- **Real-time Preview**: See selected images before conversion

### ⚙️ **Quality Controls**
- **Adjustable JPEG Quality**: 50% to 100% compression
- **Image Resizing**: Configurable max dimensions (1000px to 4000px)
- **File Size Optimization**: Balance between quality and file size
- **Batch Processing**: Process multiple images simultaneously

### 🚀 **User Experience**
- **Drag & Drop Interface**: Modern, responsive UI
- **Real-time Progress**: WebSocket-powered progress tracking
- **Large File Support**: Handles 1000+ images efficiently
- **Graceful Shutdown**: Built-in exit functionality

## 🛠️ Tech Stack

- **Frontend**: Vue 3, TypeScript, Vite, Bootstrap 5
- **Backend**: Node.js, Express, Socket.IO
- **PDF Generation**: pdf-lib
- **Image Processing**: Jimp
- **File Handling**: Multer, AdmZip

## 📦 Installation

### Prerequisites
- Node.js (≥16.0.0)
- pnpm (recommended) or npm

### Setup
1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/image-to-pdf-converter.git
   cd image-to-pdf-converter
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Start the application:**
   ```bash
   pnpm start
   ```

4. **Open your browser:**
   ```
   http://localhost:3001
   ```

## 🎯 Usage

### Individual Image Upload
1. Navigate to the main page
2. Adjust quality and size settings using the sliders
3. Drag & drop images or click "Choose Files"
4. Preview your selected images
5. Click "Convert to PDF" to download

### Batch ZIP Upload
1. Go to "Batch Upload (ZIP)" tab
2. Configure quality and size settings
3. Create a ZIP file containing your images
4. Upload the ZIP file
5. Monitor real-time progress
6. Download the generated PDF

### Quality Settings
- **JPEG Quality**: 50% (smallest) to 100% (highest quality)
- **Max Image Size**: 1000px to 4000px (images larger than this are resized)
- **Recommended**: 85% quality, 2000px max size for balanced results

## 🔧 Development

### Available Scripts
```bash
# Start both frontend and backend
pnpm start

# Start backend only
pnpm run server

# Start frontend only
pnpm run dev

# Build for production
pnpm run build

# Type checking
pnpm run type-check
```

### API Endpoints
- `POST /api/convert` - Convert multiple images to PDF
- `POST /api/convert-zip` - Convert ZIP file to PDF
- `POST /api/shutdown` - Graceful server shutdown
- `GET /api/health` - Health check

### Architecture
```
├── src/                    # Vue.js frontend
│   ├── components/         # Reusable components
│   ├── views/             # Page components
│   └── main.ts            # App entry point
├── server/                # Node.js backend
│   └── index.js          # Express server
├── public/               # Static assets
└── dist/                # Production build
```

## 📊 Performance

- **Batch Processing**: Processes 3-5 images simultaneously
- **Memory Optimization**: Automatic garbage collection between batches
- **Large File Support**: Handles files up to 500MB
- **Expected Speed**: ~20-40 images per minute
- **WebSocket Updates**: Real-time progress for large batches

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [pdf-lib](https://github.com/Hopding/pdf-lib) - PDF generation
- [Jimp](https://github.com/jimp-dev/jimp) - Image processing
- [Vue.js](https://vuejs.org/) - Frontend framework
- [Bootstrap](https://getbootstrap.com/) - UI components

## 📞 Support

If you encounter any issues or have questions, please [open an issue](https://github.com/yourusername/image-to-pdf-converter/issues) on GitHub.