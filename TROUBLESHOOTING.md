# Troubleshooting Guide - UI Not Showing

## Quick Checks

1. **Make sure the dev server is running:**
   ```bash
   npm run dev
   ```
   You should see output like:
   ```
   VITE v5.x.x  ready in xxx ms
   ➜  Local:   http://localhost:5173/
   ```

2. **Open the correct URL:**
   - The default Vite dev server runs on `http://localhost:5173`
   - Check the terminal output for the exact URL

3. **Check browser console:**
   - Press F12 to open Developer Tools
   - Look for any red error messages in the Console tab
   - Check the Network tab to see if files are loading

4. **Clear browser cache:**
   - Press Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac) to hard refresh
   - Or clear browser cache manually

## Common Issues

### Issue: Blank white page
**Solution:**
- Check browser console for errors
- Verify all imports are correct
- Make sure `npm install` was run successfully

### Issue: "Cannot find module" errors
**Solution:**
```bash
npm install
```

### Issue: Port already in use
**Solution:**
- Close other applications using port 5173
- Or change the port in `vite.config.js`

### Issue: Components not rendering
**Solution:**
- Check browser console for React errors
- Verify `src/main.jsx` is correctly importing App
- Check that `index.html` has `<div id="root"></div>`

## Verify Installation

Run these commands to verify everything is installed:
```bash
npm list react
npm list react-dom
npm list react-router-dom
npm list vite
```

All should show version numbers without errors.

## Testing Steps

1. Start the dev server:
   ```bash
   npm run dev
   ```

2. Open browser to the URL shown in terminal (usually http://localhost:5173)

3. You should see:
   - A login page with gradient background (purple/blue)
   - "Login" heading
   - Username and Password input fields
   - "Sign up here" link at the bottom

4. If you see a blank page:
   - Open browser console (F12)
   - Check for errors
   - Look for "App component rendered" and "Login component rendered" messages

5. Try navigating:
   - Click "Sign up here" - should go to signup page
   - Or manually go to `http://localhost:5173/signup`

## Still Not Working?

1. **Check file structure:**
   ```
   src/
     ├── App.jsx
     ├── App.css
     ├── Login.jsx
     ├── Login.css
     ├── Signup.jsx
     ├── Signup.css
     ├── main.jsx
     └── index.css
   ```

2. **Verify imports:**
   - All imports should use correct paths
   - File extensions (.jsx) should match

3. **Restart everything:**
   ```bash
   # Stop the dev server (Ctrl+C)
   # Then restart
   npm run dev
   ```

4. **Check for syntax errors:**
   ```bash
   npm run lint
   ```



