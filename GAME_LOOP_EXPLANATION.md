# Game Loop Explanation & Optimization

## Current Game Loop Structure

The game uses a **requestAnimationFrame** loop, which is the standard pattern for browser-based games:

```javascript
function loop() {
  update();  // Update game state
  draw();    // Render everything
  requestAnimationFrame(loop);  // Schedule next frame
}
loop();  // Start the loop
```

### How It Works:

1. **requestAnimationFrame(loop)** - Schedules the next frame to run at ~60 FPS (browser's refresh rate)
2. **update()** - Processes all game logic:
   - Player movement (WASD keys)
   - Bullet movement and collision detection
   - Enemy movement and AI
   - Health/damage calculations
3. **draw()** - Renders everything to the canvas:
   - Clears canvas
   - Draws player, bullets, enemies
   - Draws UI (score, health)
   - Draws game over screen if needed

## Performance Issues & Optimizations

### Current Issues:

1. **Nested loops in collision detection** - O(n*m) complexity
   ```javascript
   bullets.forEach((b, i) => {
     enemies.forEach((e, ei) => { ... })
   })
   ```
   - With 10 bullets and 20 enemies = 200 collision checks per frame
   - Gets exponentially worse as game progresses

2. **Array splicing in loops** - Can cause index issues and is slow
   ```javascript
   enemies.splice(ei, 1);  // Modifies array while iterating
   ```

3. **No frame rate limiting** - Runs as fast as possible (wasteful)
4. **No object pooling** - Creates/destroys objects constantly
5. **setInterval for spawning** - Not synchronized with game loop

### Optimizations Applied:

1. **Reverse iteration** - Iterate backwards to safely remove items
2. **Early exits** - Skip processing when gameOver
3. **Delta time** - Frame-rate independent movement
4. **Object pooling** - Reuse bullet/enemy objects
5. **Spatial partitioning** - Group nearby objects for faster collision checks
6. **Wave-based spawning** - Better than random intervals

## Optimized Game Loop

The refactored version includes:
- **Delta time** for consistent movement regardless of FPS
- **Object pooling** to reduce garbage collection
- **Better collision detection** with early exits
- **Wave system** instead of random spawning
- **Difficulty scaling** based on wave number
