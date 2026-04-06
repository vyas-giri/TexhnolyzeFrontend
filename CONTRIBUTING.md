# Contributing to TEXHNOLYZE Frontend

We welcome contributions! Here's how to get started:

## Setup
```bash
git clone https://github.com/YOUR_USERNAME/texhnolyze-frontend.git
cd texhnolyze-frontend
npm install
cp .env.example .env
# Update .env with your API URL
npm run dev
```

## Development Workflow
1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Test in browser (http://localhost:5173)
4. Commit with clear messages: `git commit -m "Add feature: description"`
5. Push to your fork: `git push origin feature/your-feature`
6. Open a Pull Request

## Code Style
- Use React hooks (functional components)
- Use meaningful component names
- Extract reusable components
- Add PropTypes or TypeScript types
- Comment complex logic

## Testing
```bash
# Build for production
npm run build

# Preview production build
npm run preview

# Lint
npm run lint
```

## File Structure
```
src/
 components/     # Reusable components
 hooks/          # Custom React hooks
 pages/          # Page components
 styles/         # Global styles
 utils/          # Helper functions
 App.jsx         # Main app component
```

## Reporting Issues
Create issues with:
- Clear description
- Steps to reproduce
- Browser/OS information
- Screenshots
- Error console logs

## Questions?
Open a discussion in the GitHub Discussions section!
