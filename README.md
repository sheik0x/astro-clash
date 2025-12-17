# Neon Breach - Space Shooter Game

A sci-fi top-down shooter game built with HTML5 Canvas and JavaScript. Battle alien spaceships, collect planet power-ups, and survive increasingly difficult waves!

## Features

- 🚀 **Space-themed gameplay** - Battle alien spaceships in space
- 👾 **Alien enemies** - Space aliens with jetpacks
- 🛸 **Boss fights** - Regular bosses and mega bosses every 5 waves
- 🌍 **Planet power-ups** - Collect different planets for upgrades
- 🤖 **AI helpers** - Astronaut companions that assist you
- 📱 **Mobile support** - Touch controls and virtual joystick
- 🎯 **Auto-fire mode** - Toggle automatic shooting
- 💥 **Screen shake** - Impact feedback on damage
- 🎨 **Sci-fi HUD** - Futuristic space ship interface
- 🌊 **Wave system** - Increasing difficulty with boss fights

## Controls

### Desktop
- **WASD** or **Arrow Keys**: Move player
- **Mouse**: Aim and target
- **Click** or **Space**: Shoot
- **Space**: Toggle auto-fire

### Mobile
- **Virtual Joystick**: Move (bottom-left)
- **Touch screen**: Aim and shoot
- **Auto-fire button**: Toggle automatic shooting

## Getting Started

1. Open `index.html` in a web browser
2. The game starts immediately!
3. Use **WASD** to move, **mouse** to aim, **click** to shoot
4. Survive waves, defeat bosses, collect power-ups!

The game works immediately even without assets - it uses beautiful fallback graphics (space man, alien spaceships, planets).

## Deployment

See `DEPLOYMENT.md` for detailed deployment instructions, or `QUICK_DEPLOY.md` for the fastest options.

**Quick deploy:** Drag folder to [netlify.com/drop](https://app.netlify.com/drop) - instant deployment!

## Assets

Place your game assets in the `assets/` directory:
- `player.png` - Player sprite (48x48 recommended)
- `enemy.png` - Enemy sprite (40x40 recommended)
- `bullet.png` - Bullet sprite (16x16 recommended)
- `hit.wav` - Hit sound effect
- `shoot.wav` - Shoot sound effect
- `music.mp3` - Background music (optional)

**Note:** The game includes fallback rendering! If assets aren't loaded, the game will automatically draw neon-colored shapes instead. See `ASSETS_GUIDE.md` for detailed instructions on creating or finding assets.

## Customization

The game is fully customizable. You can modify:
- Player speed and size
- Enemy spawn rate and speed
- Bullet speed and damage
- Health and ammo values
- Colors and visual effects

## Browser Compatibility

Works best in modern browsers that support:
- HTML5 Canvas
- ES6 JavaScript
- Web Audio API
