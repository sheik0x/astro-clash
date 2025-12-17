# Deployment Guide for Neon Breach

This guide covers multiple deployment options for your space shooter game.

## Quick Deploy Options

### Option 1: GitHub Pages (Recommended - Free & Easy)

1. **Create a GitHub repository:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit - Neon Breach game"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/neon-breach.git
   git push -u origin main
   ```

2. **Enable GitHub Pages:**
   - Go to your repository on GitHub
   - Click **Settings** → **Pages**
   - Under "Source", select **main branch** and **/ (root)**
   - Click **Save**
   - Your game will be live at: `https://YOUR_USERNAME.github.io/neon-breach/`

### Option 2: Netlify (Drag & Drop - Easiest)

1. **Go to [netlify.com](https://netlify.com)** and sign up/login
2. **Drag and drop** your `topdown-shooter` folder onto Netlify
3. **Done!** Your game gets a URL like `https://random-name-123.netlify.app`
4. **Optional:** Add a custom domain in settings

### Option 3: Vercel (Fast & Free)

1. **Install Vercel CLI:**
   ```bash
   npm install -g vercel
   ```

2. **Deploy:**
   ```bash
   cd topdown-shooter
   vercel
   ```

3. **Follow the prompts** - your game will be live instantly!

### Option 4: Surge.sh (Simple CLI)

1. **Install Surge:**
   ```bash
   npm install -g surge
   ```

2. **Deploy:**
   ```bash
   cd topdown-shooter
   surge
   ```

3. **Follow prompts** - choose a domain or use the random one provided

## File Structure Required

Make sure your deployment includes:
```
topdown-shooter/
├── index.html
├── style.css
├── main.js
├── assets/          (optional - game works without assets)
└── README.md
```

## Important Notes

- ✅ **No build step required** - pure HTML/CSS/JS
- ✅ **Works offline** - can be downloaded and played locally
- ✅ **Mobile-friendly** - responsive design included
- ✅ **No server needed** - static files only

## Testing Before Deployment

1. **Test locally:**
   - Open `index.html` in your browser
   - Test all features (movement, shooting, power-ups, bosses)
   - Test on mobile if possible

2. **Check browser console:**
   - Open DevTools (F12)
   - Look for any errors
   - Test in Chrome, Firefox, and Safari

## Post-Deployment Checklist

- [ ] Game loads correctly
- [ ] Controls work (keyboard, mouse, touch)
- [ ] All features functional (power-ups, bosses, helpers)
- [ ] Mobile controls work
- [ ] No console errors
- [ ] Performance is smooth

## Custom Domain (Optional)

Most hosting services allow custom domains:
- **GitHub Pages:** Add CNAME file with your domain
- **Netlify:** Settings → Domain management
- **Vercel:** Project Settings → Domains

## Need Help?

- Check browser console for errors
- Ensure all files are uploaded
- Verify file paths are correct (case-sensitive on some servers)
- Test in incognito mode to avoid cache issues
