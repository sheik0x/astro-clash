# Assets Guide for Neon Breach

This guide will help you create or find the assets needed for the game.

## 🖼️ Image Assets

### Player (player.png)
**Specifications:**
- Size: 48x48 pixels (or larger, will be scaled)
- Format: PNG with transparent background
- Style: Top-down cyberpunk soldier, neon blue armor, glowing visor

**AI Prompt for DALL·E/Midjourney/Leonardo:**
```
Top-down cyberpunk soldier, neon blue armor, glowing visor, transparent background, 2D game sprite, high contrast, pixel art style, 48x48 pixels
```

**Alternative:** Use a pixel art tool like:
- [Piskel](https://www.piskelapp.com/) - Free online pixel art editor
- [Aseprite](https://www.aseprite.org/) - Professional pixel art tool
- [Lospec Pixel Editor](https://lospec.com/pixel-editor)

### Enemy (enemy.png)
**Specifications:**
- Size: 40x40 pixels (or larger, will be scaled)
- Format: PNG with transparent background
- Style: Top-down alien drone enemy, red neon glow, mechanical

**AI Prompt:**
```
Top-down alien drone enemy, red neon glow, mechanical, aggressive, 2D sprite, transparent background, pixel art style, 40x40 pixels
```

### Bullet (bullet.png)
**Specifications:**
- Size: 16x16 pixels (or larger, will be scaled)
- Format: PNG with transparent background
- Style: Small glowing energy projectile, neon yellow

**AI Prompt:**
```
Small glowing energy projectile, neon yellow, simple shape, transparent background, pixel art style, 16x16 pixels, circular energy ball
```

## 🔊 Audio Assets

### shoot.wav
**Description:** Laser pew sound effect

**Options:**
1. **ElevenLabs** - Generate text-to-speech "pew" sound
2. **Freesound.org** - Search for "laser pew" or "sci-fi laser"
   - Recommended: [Laser Sound Effects](https://freesound.org/search/?q=laser+pew)
3. **SFX Generators:**
   - [Zapsplat](https://www.zapsplat.com/) - Free sound effects
   - [OpenGameArt](https://opengameart.org/) - Free game assets
   - [Kenney.nl](https://kenney.nl/assets) - Free game assets

### hit.wav
**Description:** Enemy explosion sound

**Options:**
1. **Freesound.org** - Search for "explosion" or "enemy death"
   - Recommended: [Explosion Sound Effects](https://freesound.org/search/?q=explosion+8bit)
2. **SFX Generators:**
   - Search for "retro explosion" or "8-bit explosion"

### music.mp3
**Description:** Cyberpunk synth loop (optional background music)

**Options:**
1. **Freesound.org** - Search for "cyberpunk synth loop"
2. **Incompetech** - [Kevin MacLeod's Royalty-Free Music](https://incompetech.com/music/)
3. **OpenGameArt** - [Cyberpunk Music](https://opengameart.org/content/cyberpunk-music-pack)
4. **YouTube Audio Library** - Free music for games

## 📁 File Structure

Place all assets in the `assets/` folder:

```
topdown-shooter/
├── assets/
│   ├── player.png
│   ├── enemy.png
│   ├── bullet.png
│   ├── shoot.wav
│   ├── hit.wav
│   └── music.mp3 (optional)
```

## 🎨 Quick Asset Creation Tips

### Using AI Image Generators:

1. **DALL·E 3** (via ChatGPT Plus or Bing)
   - Use the prompts above
   - Request transparent background
   - Specify pixel art or 2D sprite style

2. **Midjourney**
   - Use `/imagine` with the prompts
   - Add `--style raw` for cleaner sprites
   - Use `--ar 1:1` for square sprites

3. **Leonardo.ai**
   - Select "Game Assets" model
   - Use the prompts provided
   - Set output to PNG with transparency

4. **Stable Diffusion** (via Hugging Face or local)
   - Use pixel art models like "pixel-art-diffusion"
   - Set transparent background in post-processing

### Using Free Tools:

- **Piskel** - Great for pixel art sprites
- **GIMP** - Free image editor with transparency support
- **Paint.NET** - Windows image editor
- **Photopea** - Online Photoshop alternative

## 🔧 Fallback Mode

The game includes fallback rendering that draws shapes when images aren't loaded. This allows you to test the game immediately while you create or find assets.

## 📝 License Notes

Make sure any assets you download are:
- Free for commercial use, OR
- Properly licensed for your project
- Attributed if required by the license
