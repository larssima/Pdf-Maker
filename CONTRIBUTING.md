# Contributing to Image to PDF Converter

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## 🚀 Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/yourusername/image-to-pdf-converter.git
   cd image-to-pdf-converter
   ```
3. **Install dependencies**:
   ```bash
   pnpm install
   ```
4. **Start the development servers**:
   ```bash
   pnpm start
   ```

## 🔧 Development Workflow

### Branch Naming
- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation updates
- `refactor/description` - Code refactoring

### Code Style
- Use **TypeScript** for all new frontend code
- Follow **Vue 3 Composition API** patterns
- Use **ESLint** and **Prettier** for code formatting
- Write **descriptive commit messages**

### Testing Your Changes
1. Test both individual and batch upload functionality
2. Verify quality and size controls work correctly
3. Test with various image formats (JPG, PNG, TIF, etc.)
4. Ensure progress tracking works for large batches
5. Test the shutdown functionality

## 📝 Pull Request Process

1. **Create a feature branch** from `main`
2. **Make your changes** with clear, focused commits
3. **Test thoroughly** on different browsers and file types
4. **Update documentation** if needed
5. **Submit a pull request** with:
   - Clear description of changes
   - Screenshots/GIFs for UI changes
   - Test results for new features

## 🐛 Bug Reports

When reporting bugs, please include:
- **Browser and version**
- **Node.js version**
- **Steps to reproduce**
- **Expected vs actual behavior**
- **Error messages or console logs**
- **Sample files** (if applicable)

## 💡 Feature Requests

For new features, please:
- **Check existing issues** first
- **Describe the use case** clearly
- **Explain the expected behavior**
- **Consider implementation complexity**

## 🏗️ Architecture Notes

### Frontend (Vue 3 + TypeScript)
- **Components**: Reusable UI components
- **Views**: Page-level components
- **Composables**: Shared reactive logic
- **WebSocket**: Real-time progress updates

### Backend (Node.js + Express)
- **Routes**: API endpoints for conversion
- **Image Processing**: Jimp for format conversion
- **PDF Generation**: pdf-lib for PDF creation
- **File Handling**: Multer for uploads, AdmZip for extraction

### Key Files
- `src/views/Home.vue` - Individual upload interface
- `src/views/BatchUpload.vue` - ZIP upload interface
- `server/index.js` - Main server with all API routes
- `vite.config.ts` - Frontend build configuration

## 🔍 Code Review Guidelines

### For Reviewers
- Check for **security issues** (file validation, size limits)
- Verify **error handling** is comprehensive
- Test **edge cases** (empty files, corrupted images)
- Ensure **performance** isn't degraded
- Review **user experience** improvements

### For Contributors
- **Self-review** your code before submitting
- **Add comments** for complex logic
- **Handle errors gracefully**
- **Consider accessibility** in UI changes
- **Test with large files** (1000+ images)

## 📚 Resources

- [Vue 3 Documentation](https://vuejs.org/guide/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [pdf-lib Documentation](https://pdf-lib.js.org/)
- [Jimp Documentation](https://github.com/jimp-dev/jimp)
- [Express.js Guide](https://expressjs.com/en/guide/)

## 🎯 Areas for Contribution

### High Priority
- **Performance optimizations** for very large batches
- **Additional image formats** support
- **PDF optimization** features
- **Error handling** improvements

### Medium Priority
- **UI/UX enhancements**
- **Additional quality presets**
- **Batch processing options**
- **Progress tracking improvements**

### Low Priority
- **Internationalization** (i18n)
- **Dark mode** support
- **Keyboard shortcuts**
- **Advanced PDF features** (metadata, bookmarks)

## 📞 Questions?

If you have questions about contributing, feel free to:
- **Open an issue** for discussion
- **Check existing issues** for similar questions
- **Review the documentation** in the README

Thank you for contributing! 🙏