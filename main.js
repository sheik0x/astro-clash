const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Mobile detection - use touch capability instead of user agent
const isMobileDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

// Set canvas size - simple approach that works on all devices
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Handle window resize
window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  if (game) game.handleResize();
});

// Handle orientation change on mobile
window.addEventListener("orientationchange", () => {
  setTimeout(() => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    if (game) game.handleResize();
  }, 100);
});

// ==================== CLASSES ====================

class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = 48;
    this.speed = 5;
    this.health = 100;
    this.maxHealth = 100;
    this.damage = 1; // Damage multiplier for power-ups
    this.tripleFire = false; // Triple fire power-up
    this.shield = 0; // Shield power-up (time remaining in frames)
    this.shieldMax = 900; // 15 seconds at 60fps
  }

  update(keys, deltaTime) {
    const moveSpeed = this.speed * deltaTime;
    if (keys["w"]) this.y = Math.max(this.size / 2, this.y - moveSpeed);
    if (keys["s"]) this.y = Math.min(canvas.height - this.size / 2, this.y + moveSpeed);
    if (keys["a"]) this.x = Math.max(this.size / 2, this.x - moveSpeed);
    if (keys["d"]) this.x = Math.min(canvas.width - this.size / 2, this.x + moveSpeed);
  }

  draw(img, imgLoaded, characterColor = null) {
    // Draw shield if active
    if (this.shield > 0) {
      const shieldAlpha = 0.3 + (Math.sin(Date.now() / 100) * 0.2);
      ctx.strokeStyle = `rgba(0, 255, 255, ${shieldAlpha})`;
      ctx.lineWidth = 3;
      ctx.shadowBlur = 20;
      ctx.shadowColor = "#00ffff";
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size / 2 + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    
    if (imgLoaded) {
      ctx.drawImage(img, this.x - 24, this.y - 24, 48, 48);
    } else {
      // Fallback: Space man astronaut with character color
      ctx.save();
      
      // Determine suit color based on character
      let suitColor = "#ffffff"; // Default white (Rashood)
      let suitStroke = "#cccccc";
      
      if (characterColor === "dashdoush") {
        suitColor = "#ffff00"; // Yellow
        suitStroke = "#cccc00";
      } else if (characterColor === "burgandy") {
        suitColor = "#8b4513"; // Brown
        suitStroke = "#654321";
      } else if (characterColor === "shambo") {
        suitColor = "#ff0000"; // Red
        suitStroke = "#cc0000";
      }
      
      // Body (colored space suit)
      ctx.fillStyle = suitColor;
      ctx.strokeStyle = suitStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      // Helmet visor (tinted gold/blue)
      ctx.fillStyle = "rgba(100, 200, 255, 0.6)";
      ctx.beginPath();
      ctx.arc(this.x, this.y - 2, 16, 0, Math.PI * 2);
      ctx.fill();
      
      // Helmet rim
      ctx.strokeStyle = "#888888";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y - 2, 16, 0, Math.PI * 2);
      ctx.stroke();
      
      // Visor reflection
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.beginPath();
      ctx.ellipse(this.x - 4, this.y - 6, 6, 4, -0.5, 0, Math.PI * 2);
      ctx.fill();
      
      // Backpack (life support)
      ctx.fillStyle = "#444444";
      ctx.beginPath();
      ctx.arc(this.x, this.y + 12, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#666666";
      ctx.lineWidth = 1;
      ctx.stroke();
      
      // Backpack details
      ctx.fillStyle = "#00ff00";
      ctx.beginPath();
      ctx.arc(this.x - 3, this.y + 10, 2, 0, Math.PI * 2);
      ctx.arc(this.x + 3, this.y + 10, 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Arms (extended for shooting) - colored
      ctx.fillStyle = suitColor;
      ctx.strokeStyle = suitStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x - 14, this.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.x + 14, this.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      // Legs - colored
      ctx.beginPath();
      ctx.arc(this.x - 6, this.y + 18, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.x + 6, this.y + 18, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      ctx.restore();
    }
  }

  takeDamage(amount) {
    // Shield absorbs damage
    if (this.shield > 0) {
      this.shield = Math.max(0, this.shield - amount * 10); // Shield depletes faster
      return false; // Shield prevents damage and death
    }
    // No shield - take damage
    this.health -= amount;
    return this.health <= 0; // Returns true if dead
  }

  reset() {
    this.x = canvas.width / 2;
    this.y = canvas.height / 2;
    this.health = this.maxHealth;
    this.speed = 5;
    this.damage = 1;
    this.tripleFire = false;
    this.shield = 0;
  }
}

class Bullet {
  constructor(x, y, dx, dy, isHelperBullet = false) {
    this.x = x;
    this.y = y;
    this.dx = dx;
    this.dy = dy;
    this.speed = 10;
    this.size = 8;
    this.active = true;
    this.isHelperBullet = isHelperBullet; // Red laser from AI helpers
  }

  update(deltaTime) {
    const len = Math.hypot(this.dx, this.dy);
    if (len === 0) {
      this.active = false;
      return;
    }
    this.x += (this.dx / len) * this.speed * deltaTime;
    this.y += (this.dy / len) * this.speed * deltaTime;

    // Deactivate if out of bounds
    if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
      this.active = false;
    }
  }

  draw(img, imgLoaded) {
    if (!this.active) return;
    
    if (this.isHelperBullet) {
      // Red laser from AI helpers
      ctx.strokeStyle = "#ff0000";
      ctx.fillStyle = "#ff4444";
      ctx.lineWidth = 3;
      ctx.shadowBlur = 15;
      ctx.shadowColor = "#ff0000";
      
      // Draw laser beam
      const len = Math.hypot(this.dx, this.dy);
      if (len > 0) {
        const angle = Math.atan2(this.dy, this.dx);
        ctx.beginPath();
        ctx.moveTo(this.x - Math.cos(angle) * 8, this.y - Math.sin(angle) * 8);
        ctx.lineTo(this.x + Math.cos(angle) * 8, this.y + Math.sin(angle) * 8);
        ctx.stroke();
      }
      
      // Draw laser core
      ctx.beginPath();
      ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (imgLoaded) {
      ctx.drawImage(img, this.x - 8, this.y - 8, 16, 16);
    } else {
      // Regular yellow bullet
      ctx.fillStyle = "#ffff00";
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#ffff00";
      ctx.beginPath();
      ctx.arc(this.x, this.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  checkCollision(enemy) {
    const dist = Math.hypot(this.x - enemy.x, this.y - enemy.y);
    return dist < enemy.size / 2;
  }
}

class Enemy {
  constructor(x, y, speed = 2, isBoss = false, isMegaBoss = false) {
    this.x = x;
    this.y = y;
    this.size = isMegaBoss ? 180 : (isBoss ? 100 : 40);
    this.speed = speed;
    this.active = true;
    this.isBoss = isBoss;
    this.isMegaBoss = isMegaBoss;
    this.health = isMegaBoss ? 200 : (isBoss ? 50 : undefined); // Mega bosses have more health
    this.maxHealth = isMegaBoss ? 200 : (isBoss ? 50 : undefined); // Store max health for health bar
    this.lastShot = 0; // For boss shooting cooldown
    this.shootDelay = isMegaBoss ? 1500 : 2000; // Mega bosses shoot faster
    this.angle = 0; // For boss spaceship rotation
    this.attackPattern = 0; // For mega boss: 0=direct, 1=spread, 2=rapid
    this.rapidFireCount = 0; // For rapid fire pattern
    this.rapidFireDelay = 200; // Delay between rapid shots
  }

  update(player, deltaTime, currentTime) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) return;
    
    this.x += (dx / len) * this.speed * deltaTime;
    this.y += (dy / len) * this.speed * deltaTime;
    
    // Store movement angle for boss spaceship rotation
    if (this.isBoss) {
      this.angle = Math.atan2(dy, dx);
    }
    
    // Boss shooting logic
    if (this.isBoss && this.active) {
      if (this.isMegaBoss) {
        // Mega boss with 3 attack patterns
        const timeSinceLastShot = currentTime - this.lastShot;
        
        if (this.attackPattern === 0) {
          // Pattern 1: Direct shot
          if (timeSinceLastShot >= this.shootDelay) {
            this.lastShot = currentTime;
            this.attackPattern = 1; // Switch to spread next
            return {
              x: this.x,
              y: this.y,
              dx: dx / len,
              dy: dy / len,
              pattern: 'direct'
            };
          }
        } else if (this.attackPattern === 1) {
          // Pattern 2: Spread shot (5 missiles in a cone)
          if (timeSinceLastShot >= this.shootDelay) {
            this.lastShot = currentTime;
            this.attackPattern = 2; // Switch to rapid next
            const spreadAngle = 0.6; // Cone spread
            const missiles = [];
            for (let i = -2; i <= 2; i++) {
              const angle = Math.atan2(dy, dx) + (i * spreadAngle / 4);
              missiles.push({
                x: this.x,
                y: this.y,
                dx: Math.cos(angle),
                dy: Math.sin(angle),
                pattern: 'spread'
              });
            }
            return missiles; // Return array of missiles
          }
        } else if (this.attackPattern === 2) {
          // Pattern 3: Rapid fire burst
          if (timeSinceLastShot >= this.rapidFireDelay && this.rapidFireCount < 5) {
            this.lastShot = currentTime;
            this.rapidFireCount++;
            return {
              x: this.x,
              y: this.y,
              dx: dx / len,
              dy: dy / len,
              pattern: 'rapid'
            };
          } else if (timeSinceLastShot >= this.shootDelay && this.rapidFireCount >= 5) {
            // Reset rapid fire and cycle back to pattern 0
            this.rapidFireCount = 0;
            this.attackPattern = 0;
            this.lastShot = currentTime;
          }
        }
      } else {
        // Regular boss - single direct shot
        if (currentTime - this.lastShot >= this.shootDelay) {
          this.lastShot = currentTime;
          return {
            x: this.x,
            y: this.y,
            dx: dx / len,
            dy: dy / len,
            pattern: 'direct'
          };
        }
      }
    }
    
    return null;
  }

  draw(img, imgLoaded) {
    if (!this.active) return;
    
    if (this.isBoss) {
      // Draw boss as alien spaceship (regular or mega)
      if (imgLoaded) {
        const drawSize = this.isMegaBoss ? 180 : 100;
        ctx.drawImage(img, this.x - drawSize/2, this.y - drawSize/2, drawSize, drawSize);
      } else {
        ctx.save();
        
        // Alien spaceship design - triangular/arrowhead shape
        // Use stored angle (facing direction of movement toward player)
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        // Outer glow
        ctx.shadowBlur = 30;
        ctx.shadowColor = "#ff00ff";
        
        // Main body (purple/alien colored triangular ship)
        // Mega bosses are larger
        const shipWidth = this.isMegaBoss ? 140 : 80;
        const shipHeight = this.isMegaBoss ? 100 : 60;
        
        // Ship body gradient
        const shipGradient = ctx.createLinearGradient(-shipWidth/2, -shipHeight/2, shipWidth/2, shipHeight/2);
        shipGradient.addColorStop(0, "#8b00ff");
        shipGradient.addColorStop(0.5, "#6a00cc");
        shipGradient.addColorStop(1, "#4a0088");
        
        ctx.fillStyle = shipGradient;
        ctx.beginPath();
        // Pointed front (nose)
        ctx.moveTo(0, -shipHeight/2);
        // Left wing
        ctx.lineTo(-shipWidth/2, shipHeight/3);
        // Left back
        ctx.lineTo(-shipWidth/3, shipHeight/2);
        // Right back
        ctx.lineTo(shipWidth/3, shipHeight/2);
        // Right wing
        ctx.lineTo(shipWidth/2, shipHeight/3);
        ctx.closePath();
        ctx.fill();
        
        // Ship outline
        ctx.strokeStyle = "#ff00ff";
        ctx.lineWidth = 3;
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#ff00ff";
        ctx.stroke();
        
        // Central core/engine (glowing) - larger for mega bosses
        const coreSize = this.isMegaBoss ? 20 : 12;
        const innerCoreSize = this.isMegaBoss ? 10 : 6;
        
        ctx.fillStyle = "#ff00ff";
        ctx.shadowBlur = this.isMegaBoss ? 30 : 20;
        ctx.shadowColor = "#ff00ff";
        ctx.beginPath();
        ctx.arc(0, shipHeight/4, coreSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner core (bright white)
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = this.isMegaBoss ? 15 : 10;
        ctx.shadowColor = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, shipHeight/4, innerCoreSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Mega boss has additional side engines
        if (this.isMegaBoss) {
          ctx.fillStyle = "#ff0088";
          ctx.shadowBlur = 15;
          ctx.shadowColor = "#ff0088";
          // Left side engine
          ctx.beginPath();
          ctx.arc(-shipWidth/3, shipHeight/3, 8, 0, Math.PI * 2);
          ctx.fill();
          // Right side engine
          ctx.beginPath();
          ctx.arc(shipWidth/3, shipHeight/3, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        
        // Wing details (alien tech patterns)
        ctx.strokeStyle = "#00ffff";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 8;
        ctx.shadowColor = "#00ffff";
        
        // Left wing pattern
        ctx.beginPath();
        ctx.moveTo(-shipWidth/3, 0);
        ctx.lineTo(-shipWidth/2, shipHeight/4);
        ctx.stroke();
        
        // Right wing pattern
        ctx.beginPath();
        ctx.moveTo(shipWidth/3, 0);
        ctx.lineTo(shipWidth/2, shipHeight/4);
        ctx.stroke();
        
        // Engine exhaust (glowing trails)
        ctx.fillStyle = "#ff0088";
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#ff0088";
        ctx.beginPath();
        ctx.ellipse(0, shipHeight/2 + 5, 8, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
        ctx.shadowBlur = 0;
        
        // Boss health bar (above ship) - larger for mega bosses
        const barWidth = this.isMegaBoss ? 150 : 80;
        const barHeight = this.isMegaBoss ? 12 : 8;
        const barY = this.isMegaBoss ? this.y - 90 : this.y - 60;
        const maxHealth = this.isMegaBoss ? (this.maxHealth || 200) : 50;
        
        ctx.fillStyle = "#000000";
        ctx.fillRect(this.x - barWidth / 2, barY, barWidth, barHeight);
        
        // Health bar gradient (purple/alien themed)
        const healthGradient = ctx.createLinearGradient(this.x - barWidth / 2, barY, this.x + barWidth / 2, barY);
        healthGradient.addColorStop(0, "#ff00ff");
        healthGradient.addColorStop(1, "#8b00ff");
        ctx.fillStyle = healthGradient;
        ctx.fillRect(this.x - barWidth / 2, barY, (this.health / maxHealth) * barWidth, barHeight);
        
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = this.isMegaBoss ? 3 : 2;
        ctx.shadowBlur = this.isMegaBoss ? 10 : 5;
        ctx.shadowColor = "#ff00ff";
        ctx.strokeRect(this.x - barWidth / 2, barY, barWidth, barHeight);
        
        // Mega boss label
        if (this.isMegaBoss) {
          ctx.font = "bold 14px 'Courier New', monospace";
          ctx.fillStyle = "#ff00ff";
          ctx.textAlign = "center";
          ctx.shadowBlur = 8;
          ctx.shadowColor = "#ff00ff";
          ctx.fillText("MEGA BOSS", this.x, barY - 15);
          ctx.shadowBlur = 0;
          ctx.textAlign = "left";
        }
        
        ctx.shadowBlur = 0;
      }
    } else {
      // Regular enemy - Space alien with jetpack
      if (imgLoaded) {
        ctx.drawImage(img, this.x - 20, this.y - 20, 40, 40);
      } else {
        ctx.save();
        
        // Calculate movement direction for jetpack flame animation
        const movementAngle = Math.atan2(this.y - (this.y - 1), this.x - (this.x - 1));
        const flamePulse = Math.sin(Date.now() / 100) * 0.3 + 0.7; // Pulsing flame effect
        
        // Jetpack flames (behind alien, animated)
        ctx.fillStyle = `rgba(255, 100, 0, ${flamePulse})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#ff6600";
        
        // Left flame
        ctx.beginPath();
        ctx.ellipse(
          this.x - 8 + Math.cos(movementAngle + Math.PI) * 12,
          this.y + 8 + Math.sin(movementAngle + Math.PI) * 12,
          3, 8, movementAngle + Math.PI, 0, Math.PI * 2
        );
        ctx.fill();
        
        // Right flame
        ctx.beginPath();
        ctx.ellipse(
          this.x + 8 + Math.cos(movementAngle + Math.PI) * 12,
          this.y + 8 + Math.sin(movementAngle + Math.PI) * 12,
          3, 8, movementAngle + Math.PI, 0, Math.PI * 2
        );
        ctx.fill();
        
        // Inner flame (brighter)
        ctx.fillStyle = `rgba(255, 200, 0, ${flamePulse})`;
        ctx.shadowBlur = 5;
        ctx.shadowColor = "#ffcc00";
        ctx.beginPath();
        ctx.ellipse(
          this.x + Math.cos(movementAngle + Math.PI) * 12,
          this.y + 10 + Math.sin(movementAngle + Math.PI) * 12,
          2, 6, movementAngle + Math.PI, 0, Math.PI * 2
        );
        ctx.fill();
        
        // Jetpack body (backpack)
        ctx.fillStyle = "#333333";
        ctx.strokeStyle = "#555555";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 5;
        ctx.shadowColor = "#333333";
        ctx.beginPath();
        ctx.arc(this.x, this.y + 10, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Jetpack details (thrusters)
        ctx.fillStyle = "#666666";
        ctx.beginPath();
        ctx.arc(this.x - 6, this.y + 12, 3, 0, Math.PI * 2);
        ctx.arc(this.x + 6, this.y + 12, 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Alien body (head/body combined - top-down view)
        ctx.fillStyle = "#00ff44";
        ctx.strokeStyle = "#00cc33";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#00ff44";
        
        // Main body (oval/head shape)
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 2, 12, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Large alien eyes (glowing)
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 8;
        ctx.shadowColor = "#ffffff";
        ctx.beginPath();
        ctx.arc(this.x - 5, this.y - 6, 5, 0, Math.PI * 2);
        ctx.arc(this.x + 5, this.y - 6, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Eye pupils (black, menacing)
        ctx.fillStyle = "#000000";
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(this.x - 5, this.y - 6, 3, 0, Math.PI * 2);
        ctx.arc(this.x + 5, this.y - 6, 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Eye glow (red/pink for menacing look)
        ctx.fillStyle = "rgba(255, 0, 100, 0.4)";
        ctx.beginPath();
        ctx.arc(this.x - 5, this.y - 6, 4, 0, Math.PI * 2);
        ctx.arc(this.x + 5, this.y - 6, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Alien arms (extended, menacing)
        ctx.strokeStyle = "#00ff44";
        ctx.fillStyle = "#00ff44";
        ctx.lineWidth = 3;
        ctx.shadowBlur = 5;
        ctx.shadowColor = "#00ff44";
        
        // Left arm
        ctx.beginPath();
        ctx.arc(this.x - 14, this.y + 2, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(this.x - 10, this.y);
        ctx.lineTo(this.x - 16, this.y + 4);
        ctx.stroke();
        
        // Right arm
        ctx.beginPath();
        ctx.arc(this.x + 14, this.y + 2, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(this.x + 10, this.y);
        ctx.lineTo(this.x + 16, this.y + 4);
        ctx.stroke();
        
        // Alien legs (small, top-down view)
        ctx.beginPath();
        ctx.arc(this.x - 4, this.y + 12, 3, 0, Math.PI * 2);
        ctx.arc(this.x + 4, this.y + 12, 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Alien mouth/teeth (small detail)
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(this.x, this.y + 2, 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.restore();
      }
    }
  }

  checkCollision(player) {
    const dist = Math.hypot(this.x - player.x, this.y - player.y);
    return dist < (this.size / 2 + player.size / 2);
  }
}

class AIHelper {
  constructor(x, y, spawnWave) {
    this.x = x;
    this.y = y;
    this.size = 36;
    this.speed = 3;
    this.angle = 0;
    this.shootCooldown = 0;
    this.shootDelay = 1000; // Shoot every second
    this.spawnWave = spawnWave; // Track which wave this helper was spawned in
  }

  update(player, enemies, deltaTime) {
    // Follow player at a distance
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    
    // Maintain distance from player (orbit around)
    const desiredDist = 80;
    if (dist > desiredDist + 10) {
      // Too far, move closer
      this.x += (dx / dist) * this.speed * deltaTime;
      this.y += (dy / dist) * this.speed * deltaTime;
    } else if (dist < desiredDist - 10) {
      // Too close, move away
      this.x -= (dx / dist) * this.speed * deltaTime;
      this.y -= (dy / dist) * this.speed * deltaTime;
    } else {
      // Orbit around player
      const angle = Math.atan2(dy, dx) + 0.02;
      this.x = player.x + Math.cos(angle) * desiredDist;
      this.y = player.y + Math.sin(angle) * desiredDist;
    }
    
    // Keep in bounds
    this.x = Math.max(this.size / 2, Math.min(canvas.width - this.size / 2, this.x));
    this.y = Math.max(this.size / 2, Math.min(canvas.height - this.size / 2, this.y));
    
    // Find nearest enemy and aim at it
    let nearestEnemy = null;
    let nearestDist = Infinity;
    enemies.forEach(e => {
      if (e.active) {
        const d = Math.hypot(e.x - this.x, e.y - this.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestEnemy = e;
        }
      }
    });
    
    if (nearestEnemy) {
      this.angle = Math.atan2(nearestEnemy.y - this.y, nearestEnemy.x - this.x);
      
      // Shoot at nearest enemy
      this.shootCooldown -= deltaTime * 16.67;
      if (this.shootCooldown <= 0 && nearestDist < 400) {
        this.shootCooldown = this.shootDelay;
        return {
          x: this.x,
          y: this.y,
          dx: nearestEnemy.x - this.x,
          dy: nearestEnemy.y - this.y
        };
      }
    }
    
    return null;
  }

  draw() {
    ctx.save();
    
    // Body (white space suit - smaller than player)
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cccccc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Helmet visor
    ctx.fillStyle = "rgba(100, 200, 255, 0.6)";
    ctx.beginPath();
    ctx.arc(this.x, this.y - 1, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Helmet rim
    ctx.strokeStyle = "#888888";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y - 1, 12, 0, Math.PI * 2);
    ctx.stroke();
    
    // Backpack
    ctx.fillStyle = "#444444";
    ctx.beginPath();
    ctx.arc(this.x, this.y + 10, 6, 0, Math.PI * 2);
    ctx.fill();
    
    // Arms
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cccccc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.x - 11, this.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(this.x + 11, this.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Legs
    ctx.beginPath();
    ctx.arc(this.x - 5, this.y + 14, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(this.x + 5, this.y + 14, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    ctx.restore();
  }
}

class Game {
  constructor() {
    this.player = new Player(canvas.width / 2, canvas.height / 2);
    this.bullets = [];
    this.enemies = [];
    this.powerUps = [];
    this.helpers = []; // AI astronaut helpers
    this.bossMissiles = []; // Green missiles shot by bosses
    this.score = 0;
    this.wave = 1;
    this.enemiesRemaining = 0;
    this.gameOver = false;
    this.characterSelected = false; // Track if character has been selected
    this.selectedCharacter = null; // Store selected character: "rashood", "dashdoush", "burgandy", "shambo"
    this.gameOverButtons = null; // Store game over button areas for click detection
    this.lastTime = performance.now();
    this.deltaTime = 0;
    this.shake = 0;
    this.lastEnemySpawn = 0; // Track continuous enemy spawning during boss fights
    // Mobile has slower enemy spawning due to smaller screen
    this.enemySpawnDelay = this.isMobile ? 3000 : 2000; // Spawn enemy every 3 seconds on mobile, 2 seconds on desktop during boss fights
    
    // Space background stars
    this.stars = [];
    for (let i = 0; i < 200; i++) {
      this.stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 0.5 + 0.1,
        brightness: Math.random()
      });
    }
    
    // Object pools
    this.bulletPool = [];
    this.enemyPool = [];
    
    this.setupInput();
    this.loadAssets();
    
    // Start first wave
    this.spawnWave();
    
    // Spawn power-ups periodically
    this.powerUpSpawnInterval = setInterval(() => {
      if (!this.gameOver) {
        this.spawnPowerUp();
      }
    }, 8000);
  }

  setupInput() {
    this.keys = {};
    this.mouse = { x: 0, y: 0 };
    this.touchControls = { 
      active: false, 
      x: 0, y: 0, 
      joystickX: 0, 
      joystickY: 0,
      shootActive: false,
      shootX: 0,
      shootY: 0
    };
    // Better mobile detection using touch capability
    this.isMobile = isMobileDevice;
    
    // Mobile-specific settings (only apply if actually mobile)
    if (this.isMobile) {
      this.mobileScale = Math.min(window.innerWidth / 800, window.innerHeight / 600, 1.5);
      this.mobileFontScale = Math.max(window.innerWidth / 400, 1.2);
    } else {
      this.mobileScale = 1;
      this.mobileFontScale = 1;
    }
    // Mobile always uses auto-fire, desktop starts with manual
    this.autoFire = this.isMobile ? true : false;
    this.lastAutoFire = 0;
    this.autoFireDelay = 200; // ms between auto-fire shots

    window.addEventListener("keydown", e => {
      this.keys[e.key.toLowerCase()] = true;
      // Space bar for auto-fire toggle (desktop)
      if (e.key === " " && !this.isMobile) {
        e.preventDefault();
        this.autoFire = !this.autoFire;
      }
    });
    window.addEventListener("keyup", e => this.keys[e.key.toLowerCase()] = false);
    
    window.addEventListener("mousemove", e => {
      if (!this.touchControls.shootActive) {
        const rect = canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - rect.left;
        this.mouse.y = e.clientY - rect.top;
      }
    });
    
    window.addEventListener("mousedown", () => {
      if (!this.isMobile) {
        this.shoot();
      }
    });
    
    // Mobile touch controls
    canvas.addEventListener("touchstart", (e) => this.handleTouchStart(e), { passive: false });
    canvas.addEventListener("touchmove", (e) => this.handleTouchMove(e), { passive: false });
    canvas.addEventListener("touchend", (e) => this.handleTouchEnd(e), { passive: false });
    
    // Initialize joystick position for mobile (larger and better positioned)
    if (this.isMobile) {
      this.touchControls.joystickX = canvas.width * 0.2;
      this.touchControls.joystickY = canvas.height * 0.8;
      this.touchControls.joystickRadius = Math.min(canvas.width, canvas.height) * 0.12; // Larger joystick
    }
  }

  handleTouchStart(e) {
    e.preventDefault();
    
    // Handle character selection first
    if (!this.characterSelected) {
      const touch = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      const x = (touch.clientX - rect.left) * (canvas.width / rect.width);
      const y = (touch.clientY - rect.top) * (canvas.height / rect.height);
      if (this.handleCharacterSelection(x, y)) {
        return;
      }
    }
    
    // Handle multiple touches
    for (let i = 0; i < e.touches.length; i++) {
      const touch = e.touches[i];
      const rect = canvas.getBoundingClientRect();
      const x = touch.clientX - rect.left;
      const y = touch.clientY - rect.top;
      
      // Check if touch is on auto-fire button (mobile) - updated position
      const buttonX = canvas.width - 110;
      // Check if touch is in joystick area (left side)
      if (x < canvas.width * 0.4 && y > canvas.height * 0.5) {
        this.touchControls.active = true;
        this.touchControls.joystickX = canvas.width * 0.15;
        this.touchControls.joystickY = canvas.height * 0.85;
        // Calculate offset from joystick center
        this.touchControls.x = x - this.touchControls.joystickX;
        this.touchControls.y = y - this.touchControls.joystickY;
      } else {
        // Shooting area (right side or anywhere else) - mobile always auto-fires, just update aim
        this.touchControls.shootActive = true;
        this.touchControls.shootX = x;
        this.touchControls.shootY = y;
        this.mouse.x = x;
        this.mouse.y = y;
        // Mobile always auto-fires, no manual shooting
      }
    }
  }

  handleTouchMove(e) {
    e.preventDefault();
    
    // Handle multiple touches
    for (let i = 0; i < e.touches.length; i++) {
      const touch = e.touches[i];
      const rect = canvas.getBoundingClientRect();
      const x = touch.clientX - rect.left;
      const y = touch.clientY - rect.top;
      
      // Check if this touch is in joystick area
      if (x < canvas.width * 0.4 && y > canvas.height * 0.5) {
        this.touchControls.active = true;
        const dx = x - this.touchControls.joystickX;
        const dy = y - this.touchControls.joystickY;
        const dist = Math.hypot(dx, dy);
        const maxDist = 60;
        
        if (dist > maxDist) {
          this.touchControls.x = (dx / dist) * maxDist;
          this.touchControls.y = (dy / dist) * maxDist;
        } else {
          this.touchControls.x = dx;
          this.touchControls.y = dy;
        }
      } else {
        // Update shooting aim
        this.touchControls.shootActive = true;
        this.touchControls.shootX = x;
        this.touchControls.shootY = y;
        this.mouse.x = x;
        this.mouse.y = y;
      }
    }
  }

  handleTouchEnd(e) {
    // Check if game is over first - allow restart on mobile
    if (this.gameOver && e.changedTouches.length > 0) {
      e.preventDefault();
      e.stopPropagation();
      location.reload();
      return;
    }
    
    e.preventDefault();
    
    // If no touches left, reset controls
    if (e.touches.length === 0) {
      this.touchControls.active = false;
      this.touchControls.shootActive = false;
      this.touchControls.x = 0;
      this.touchControls.y = 0;
      // Mobile always auto-fires, don't reset it
      if (!this.isMobile) {
        this.autoFire = false;
      }
    } else {
      // Still have touches, check which ones remain
      const rect = canvas.getBoundingClientRect();
      let hasJoystick = false;
      let hasShoot = false;
      
      for (let i = 0; i < e.touches.length; i++) {
        const touch = e.touches[i];
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;
        
        if (x < canvas.width * 0.4 && y > canvas.height * 0.5) {
          hasJoystick = true;
        } else {
          hasShoot = true;
        }
      }
      
      if (!hasJoystick) {
        this.touchControls.active = false;
        this.touchControls.x = 0;
        this.touchControls.y = 0;
      }
      if (!hasShoot) {
        this.touchControls.shootActive = false;
        // Mobile always auto-fires, don't reset it
        if (!this.isMobile) {
          this.autoFire = false;
        }
      }
    }
  }

  loadAssets() {
    this.playerImg = new Image();
    this.playerImg.src = "assets/player.png";
    this.playerImgLoaded = false;
    this.playerImg.onload = () => this.playerImgLoaded = true;
    this.playerImg.onerror = () => console.log("Player image not found, using fallback");

    this.enemyImg = new Image();
    this.enemyImg.src = "assets/enemy.png";
    this.enemyImgLoaded = false;
    this.enemyImg.onload = () => this.enemyImgLoaded = true;
    this.enemyImg.onerror = () => console.log("Enemy image not found, using fallback");

    this.bulletImg = new Image();
    this.bulletImg.src = "assets/bullet.png";
    this.bulletImgLoaded = false;
    this.bulletImg.onload = () => this.bulletImgLoaded = true;
    this.bulletImg.onerror = () => console.log("Bullet image not found, using fallback");

    this.shootSound = new Audio("assets/shoot.wav");
    this.shootSound.volume = 0.3;
    this.shootSound.onerror = () => console.log("Shoot sound not found");

    this.hitSound = new Audio("assets/hit.wav");
    this.hitSound.volume = 0.3;
    this.hitSound.onerror = () => console.log("Hit sound not found");
  }

  getBulletFromPool() {
    // Reuse bullet from pool or create new one
    let bullet = this.bulletPool.find(b => !b.active);
    if (!bullet) {
      bullet = new Bullet(0, 0, 0, 0, false);
      this.bulletPool.push(bullet);
    }
    // Reset helper bullet flag when reusing
    bullet.isHelperBullet = false;
    return bullet;
  }

  getEnemyFromPool() {
    let enemy = this.enemyPool.find(e => !e.active);
    if (!enemy) {
      enemy = new Enemy(0, 0, 2, false); // Default speed, will be set in spawnWave
      this.enemyPool.push(enemy);
    }
    return enemy;
  }

  shoot() {
    if (this.gameOver) return;
    
    const angle = Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x);
    const spreadAngle = 0.3; // Spread for triple fire
    
    if (this.player.tripleFire) {
      // Shoot 3 bullets in a spread
      for (let i = -1; i <= 1; i++) {
        const bullet = this.getBulletFromPool();
        const bulletAngle = angle + (i * spreadAngle);
        bullet.x = this.player.x;
        bullet.y = this.player.y;
        bullet.dx = Math.cos(bulletAngle);
        bullet.dy = Math.sin(bulletAngle);
        bullet.active = true;
        
        if (!this.bullets.includes(bullet)) {
          this.bullets.push(bullet);
        }
      }
    } else {
      // Single bullet
      const bullet = this.getBulletFromPool();
      bullet.x = this.player.x;
      bullet.y = this.player.y;
      bullet.dx = this.mouse.x - this.player.x;
      bullet.dy = this.mouse.y - this.player.y;
      bullet.active = true;
      
      if (!this.bullets.includes(bullet)) {
        this.bullets.push(bullet);
      }
    }
    
    try {
      this.shootSound.currentTime = 0;
      this.shootSound.play().catch(() => {});
    } catch (e) {}
  }

  spawnWave() {
    // Mobile has fewer enemies per wave due to smaller screen
    const enemiesPerWave = this.isMobile ? this.wave * 2 : this.wave * 5;
    this.enemiesRemaining = enemiesPerWave;
    // Mobile enemies move slower due to smaller screen
    const baseEnemySpeed = this.isMobile ? 1.0 : 1.5;
    const speedIncrease = this.isMobile ? this.wave * 0.15 : this.wave * 0.2;
    const enemySpeed = baseEnemySpeed + speedIncrease;

    // Spawn regular enemies
    for (let i = 0; i < this.enemiesRemaining; i++) {
      const enemy = this.getEnemyFromPool();
      enemy.x = Math.random() * canvas.width;
      enemy.y = Math.random() * canvas.height;
      enemy.speed = enemySpeed;
      enemy.active = true;
      enemy.isBoss = false;
      enemy.health = undefined;
      enemy.size = 40;
      
      if (!this.enemies.includes(enemy)) {
        this.enemies.push(enemy);
      }
    }
    
    // Boss spawning logic
    if (this.wave % 5 === 0 && this.wave > 0) {
      // Wave 5, 10, 15, etc. - MEGA BOSS FIGHT
      // Regular enemies still spawn (already spawned above)
      
      // Spawn mega boss (giant alien spaceship)
      const megaBoss = this.getEnemyFromPool();
      megaBoss.x = canvas.width / 2;
      megaBoss.y = -150;
      megaBoss.size = 180; // Much larger
      megaBoss.speed = 0.8; // Slightly slower but more menacing
      const megaBossWaveLevel = Math.floor(this.wave / 5);
      megaBoss.health = 200 + megaBossWaveLevel * 50; // Scales with wave (200, 250, 300, etc.)
      megaBoss.maxHealth = megaBoss.health; // Store max health for health bar
      megaBoss.isBoss = true;
      megaBoss.isMegaBoss = true;
      megaBoss.active = true;
      megaBoss.attackPattern = 0;
      megaBoss.rapidFireCount = 0;
      
      if (!this.enemies.includes(megaBoss)) {
        this.enemies.push(megaBoss);
        this.enemiesRemaining++; // Mega boss counts as an enemy
      }
    } else if (this.wave > 5 && this.wave % 5 !== 0) {
      // After wave 5, each wave has 1-2 bosses
      const bossCount = Math.floor(Math.random() * 2) + 1; // 1 or 2 bosses
      
      for (let b = 0; b < bossCount; b++) {
        const boss = this.getEnemyFromPool();
        // Spawn bosses from different sides
        const side = Math.floor(Math.random() * 4);
        switch(side) {
          case 0: // Top
            boss.x = Math.random() * canvas.width;
            boss.y = -100;
            break;
          case 1: // Right
            boss.x = canvas.width + 100;
            boss.y = Math.random() * canvas.height;
            break;
          case 2: // Bottom
            boss.x = Math.random() * canvas.width;
            boss.y = canvas.height + 100;
            break;
          case 3: // Left
            boss.x = -100;
            boss.y = Math.random() * canvas.height;
            break;
        }
        boss.size = 100;
        boss.speed = 1 + (this.wave - 5) * 0.1; // Bosses get slightly faster
        boss.health = 50 + (this.wave - 5) * 10; // Bosses get more health
        boss.maxHealth = boss.health; // Store max health for health bar
        boss.isBoss = true;
        boss.active = true;
        
        if (!this.enemies.includes(boss)) {
          this.enemies.push(boss);
          this.enemiesRemaining++; // Each boss counts as an enemy
        }
      }
    }
  }

  spawnEnemyDuringBossFight() {
    // Spawn a regular enemy during boss fights
    // Mobile enemies move slower due to smaller screen
    const baseEnemySpeed = this.isMobile ? 1.0 : 1.5;
    const speedIncrease = this.isMobile ? this.wave * 0.15 : this.wave * 0.2;
    const enemySpeed = baseEnemySpeed + speedIncrease;
    const enemy = this.getEnemyFromPool();
    
    // Spawn from random edge
    const side = Math.floor(Math.random() * 4);
    switch(side) {
      case 0: // Top
        enemy.x = Math.random() * canvas.width;
        enemy.y = -50;
        break;
      case 1: // Right
        enemy.x = canvas.width + 50;
        enemy.y = Math.random() * canvas.height;
        break;
      case 2: // Bottom
        enemy.x = Math.random() * canvas.width;
        enemy.y = canvas.height + 50;
        break;
      case 3: // Left
        enemy.x = -50;
        enemy.y = Math.random() * canvas.height;
        break;
    }
    
    enemy.speed = enemySpeed;
    enemy.active = true;
    enemy.isBoss = false;
    enemy.health = undefined;
    enemy.size = 40;
    
    if (!this.enemies.includes(enemy)) {
      this.enemies.push(enemy);
      this.enemiesRemaining++; // Count towards wave completion
    }
  }

  spawnPowerUp() {
    // Ensure we have all 5 power-up types including tripleFire and shield
    const powerUpTypes = ["health", "speed", "damage", "tripleFire", "shield"];
    const randomType = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
    
    this.powerUps.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      type: randomType,
      size: 15,
      pulse: 0
    });
  }

  update() {
    // Don't update game if character hasn't been selected
    if (!this.characterSelected) return;
    if (this.gameOver) return;

    this.currentTime = performance.now();
    this.deltaTime = Math.min((this.currentTime - this.lastTime) / 16.67, 2); // Cap at 2x speed
    this.lastTime = this.currentTime;

    // Handle movement (keyboard or touch joystick)
    if (this.touchControls.active && this.isMobile) {
      const moveSpeed = this.player.speed * this.deltaTime;
      if (this.touchControls.x !== 0 || this.touchControls.y !== 0) {
        const len = Math.hypot(this.touchControls.x, this.touchControls.y);
        const maxDist = this.isMobile ? 75 : 60;
        const normalizedLen = Math.min(len / maxDist, 1); // Normalize to 0-1
        this.player.x = Math.max(this.player.size / 2, 
          Math.min(canvas.width - this.player.size / 2, 
            this.player.x + (this.touchControls.x / len) * moveSpeed * normalizedLen));
        this.player.y = Math.max(this.player.size / 2, 
          Math.min(canvas.height - this.player.size / 2, 
            this.player.y + (this.touchControls.y / len) * moveSpeed * normalizedLen));
      }
    } else {
      this.player.update(this.keys, this.deltaTime);
    }
    
    // Auto-fire for mobile or desktop
    if (this.autoFire && !this.gameOver) {
      const currentTime = performance.now();
      if (currentTime - this.lastAutoFire > this.autoFireDelay) {
        this.shoot();
        this.lastAutoFire = currentTime;
      }
    }

    // Update bullets (iterate backwards for safe removal)
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      if (!bullet.active) {
        this.bullets.splice(i, 1);
        continue;
      }
      
      bullet.update(this.deltaTime);
      
      // Check collision with enemies (iterate backwards)
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const enemy = this.enemies[j];
        if (!enemy.active) continue;
        
        if (bullet.checkCollision(enemy)) {
          bullet.active = false;
          
          // Handle boss vs regular enemy damage
          if (enemy.health !== undefined) {
            // Boss - reduce health
            enemy.health--;
            this.score += enemy.isMegaBoss ? 50 : 20; // More points for mega boss hits
            
            if (enemy.health <= 0) {
              enemy.active = false;
              this.enemies.splice(j, 1);
              this.enemiesRemaining--;
              this.score += enemy.isMegaBoss ? 500 : 100; // Much bigger bonus for mega boss
              
              // Spawn AI astronaut helper when boss is defeated (only regular bosses, not mega bosses)
              if (!enemy.isMegaBoss) {
                this.helpers.push(new AIHelper(this.player.x + 50, this.player.y + 50, this.wave));
              }
            }
          } else {
            // Regular enemy - instant kill
            enemy.active = false;
            this.enemies.splice(j, 1);
            this.enemiesRemaining--;
            this.score += 10;
          }
          
          try {
            this.hitSound.currentTime = 0;
            this.hitSound.play().catch(() => {});
          } catch (e) {}
          
          // Check if wave is complete (only if no bosses remain)
          const activeBosses = this.enemies.filter(e => e.isBoss && e.active);
          if (this.enemiesRemaining <= 0 && activeBosses.length === 0) {
            this.wave++;
            this.spawnWave();
            this.lastEnemySpawn = 0; // Reset spawn timer
          }
          break;
        }
      }
    }

    // Update enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (!enemy.active) {
        this.enemies.splice(i, 1);
        continue;
      }
      
      const missileData = enemy.update(this.player, this.deltaTime, this.currentTime);
      
      // Boss shoots green missiles
      if (missileData) {
        // Handle array of missiles (spread shot) or single missile
        const missiles = Array.isArray(missileData) ? missileData : [missileData];
        
        missiles.forEach(missile => {
          this.bossMissiles.push({
            x: missile.x,
            y: missile.y,
            dx: missile.dx * 3, // Missile speed
            dy: missile.dy * 3,
            size: enemy.isMegaBoss ? 14 : 12, // Mega boss missiles slightly larger
            active: true,
            trail: [], // For missile trail effect
            isMegaBossMissile: enemy.isMegaBoss // Track if from mega boss
          });
        });
      }
      
      // Check collision with player
      if (enemy.checkCollision(this.player)) {
        const oldHealth = this.player.health;
        const isDead = this.player.takeDamage(0.5 * this.deltaTime);
        
        // Screen shake only when health actually decreases (not blocked by shield)
        if (this.player.health < oldHealth) {
          this.shake = 15;
        }
        
        if (isDead) {
          this.gameOver = true;
        }
      }
    }
    
    // Update boss missiles
    for (let i = this.bossMissiles.length - 1; i >= 0; i--) {
      const missile = this.bossMissiles[i];
      if (!missile.active) {
        this.bossMissiles.splice(i, 1);
        continue;
      }
      
      // Store position for trail
      missile.trail.push({ x: missile.x, y: missile.y });
      if (missile.trail.length > 5) {
        missile.trail.shift(); // Keep trail short
      }
      
      // Move missile
      missile.x += missile.dx * this.deltaTime;
      missile.y += missile.dy * this.deltaTime;
      
      // Remove if out of bounds
      if (missile.x < -50 || missile.x > canvas.width + 50 ||
          missile.y < -50 || missile.y > canvas.height + 50) {
        missile.active = false;
        continue;
      }
      
      // Check collision with player
      const dist = Math.hypot(missile.x - this.player.x, missile.y - this.player.y);
      if (dist < this.player.size / 2 + missile.size / 2) {
        const oldHealth = this.player.health;
        const isDead = this.player.takeDamage(5); // Boss missiles do more damage
        
        // Screen shake on hit
        if (this.player.health < oldHealth) {
          this.shake = 20;
        }
        
        missile.active = false;
        
        if (isDead) {
          this.gameOver = true;
        }
      }
    }

    // Update shield timer
    if (this.player.shield > 0) {
      this.player.shield = Math.max(0, this.player.shield - this.deltaTime * 10);
    }
    
    // Continuous enemy spawning during boss fights
    const activeBosses = this.enemies.filter(e => e.isBoss && e.active);
    if (activeBosses.length > 0) {
      // There are active bosses - keep spawning regular enemies
      if (this.currentTime - this.lastEnemySpawn >= this.enemySpawnDelay) {
        this.lastEnemySpawn = this.currentTime;
        this.spawnEnemyDuringBossFight();
      }
    }

    // Update AI helpers and remove if they've been around for 2+ waves
    for (let i = this.helpers.length - 1; i >= 0; i--) {
      const helper = this.helpers[i];
      
      // Remove helper if it's been around for 2+ waves
      if (this.wave - helper.spawnWave >= 2) {
        this.helpers.splice(i, 1);
        continue;
      }
      
      const bulletData = helper.update(this.player, this.enemies, this.deltaTime);
      if (bulletData) {
        // Helper shoots red laser
        const bullet = this.getBulletFromPool();
        bullet.x = bulletData.x;
        bullet.y = bulletData.y;
        bullet.dx = bulletData.dx;
        bullet.dy = bulletData.dy;
        bullet.isHelperBullet = true; // Mark as helper bullet (red laser)
        bullet.active = true;
        
        if (!this.bullets.includes(bullet)) {
          this.bullets.push(bullet);
        }
      }
    }

    // Check power-up pickups
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const powerUp = this.powerUps[i];
      const dist = Math.hypot(this.player.x - powerUp.x, this.player.y - powerUp.y);
      
      if (dist < 30) {
        // Pickup power-up
        if (powerUp.type === "health") {
          this.player.health = Math.min(this.player.maxHealth, this.player.health + 30);
        } else if (powerUp.type === "speed") {
          this.player.speed += 1;
        } else if (powerUp.type === "damage") {
          this.player.damage = (this.player.damage || 1) + 1;
        } else if (powerUp.type === "tripleFire") {
          this.player.tripleFire = true;
        } else if (powerUp.type === "shield") {
          this.player.shield = this.player.shieldMax; // 15 seconds
        }
        this.powerUps.splice(i, 1);
      } else {
        // Update power-up pulse animation
        powerUp.pulse += 0.1;
      }
    }
  }

  draw() {
    // Show character selection screen if no character selected
    if (!this.characterSelected) {
      this.drawCharacterSelection();
      return;
    }
    
    // Draw space background
    ctx.fillStyle = "#000011";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw stars (reduced count on mobile for performance)
    const starCount = this.isMobile ? Math.min(this.stars.length, 100) : this.stars.length;
    for (let i = 0; i < starCount; i++) {
      const star = this.stars[i];
      star.y += star.speed * this.deltaTime;
      if (star.y > canvas.height) {
        star.y = 0;
        star.x = Math.random() * canvas.width;
      }
      
      ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Draw nebula effect (gradient circles)
    const gradient1 = ctx.createRadialGradient(
      canvas.width * 0.2, canvas.height * 0.3, 0,
      canvas.width * 0.2, canvas.height * 0.3, 300
    );
    gradient1.addColorStop(0, "rgba(100, 50, 200, 0.3)");
    gradient1.addColorStop(1, "rgba(100, 50, 200, 0)");
    ctx.fillStyle = gradient1;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const gradient2 = ctx.createRadialGradient(
      canvas.width * 0.8, canvas.height * 0.7, 0,
      canvas.width * 0.8, canvas.height * 0.7, 250
    );
    gradient2.addColorStop(0, "rgba(200, 100, 50, 0.2)");
    gradient2.addColorStop(1, "rgba(200, 100, 50, 0)");
    ctx.fillStyle = gradient2;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Apply screen shake (only affects game sprites)
    ctx.save();
    if (this.shake > 0) {
      ctx.translate(
        Math.random() * this.shake - this.shake / 2,
        Math.random() * this.shake - this.shake / 2
      );
      this.shake--;
    }

    // Draw game sprites (affected by shake)
    this.player.draw(this.playerImg, this.playerImgLoaded, this.selectedCharacter);
    
    // Draw AI helpers
    this.helpers.forEach(helper => helper.draw());
    
    // Draw boss missiles (green missiles)
    this.bossMissiles.forEach(missile => {
      if (!missile.active) return;
      
      ctx.save();
      
      // Draw trail
      for (let i = 0; i < missile.trail.length; i++) {
        const point = missile.trail[i];
        const alpha = (i + 1) / missile.trail.length * 0.5;
        ctx.fillStyle = `rgba(0, 255, 0, ${alpha})`;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 4 * (i + 1) / missile.trail.length, 0, Math.PI * 2);
        ctx.fill();
      }
      
      // Draw missile body (green, missile-like shape)
      const angle = Math.atan2(missile.dy, missile.dx);
      
      ctx.translate(missile.x, missile.y);
      ctx.rotate(angle);
      
      // Green glow
      ctx.shadowBlur = 20;
      ctx.shadowColor = "#00ff00";
      
      // Missile body (pointed shape)
      ctx.fillStyle = "#00ff00";
      ctx.beginPath();
      ctx.moveTo(missile.size, 0); // Tip
      ctx.lineTo(-missile.size / 2, -missile.size / 3);
      ctx.lineTo(-missile.size / 2, missile.size / 3);
      ctx.closePath();
      ctx.fill();
      
      // Missile core (brighter green)
      ctx.fillStyle = "#00ff88";
      ctx.beginPath();
      ctx.moveTo(missile.size * 0.8, 0);
      ctx.lineTo(-missile.size / 3, -missile.size / 4);
      ctx.lineTo(-missile.size / 3, missile.size / 4);
      ctx.closePath();
      ctx.fill();
      
      // Exhaust flame
      ctx.fillStyle = "#88ff00";
      ctx.beginPath();
      ctx.arc(-missile.size / 2, 0, missile.size / 4, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
      ctx.restore();
    });
    
    this.bullets.forEach(b => b.draw(this.bulletImg, this.bulletImgLoaded));
    this.enemies.forEach(e => e.draw(this.enemyImg, this.enemyImgLoaded));
    
    // Draw power-ups as planets
    this.powerUps.forEach(p => {
      ctx.save();
      const pulseSize = p.size + Math.sin(p.pulse) * 3;
      const rotation = p.pulse * 0.1; // Slow rotation animation
      
      // Planet glow (outer atmosphere)
      ctx.shadowBlur = 15;
      
      if (p.type === "health") {
        // Green planet (Earth-like with continents)
        ctx.shadowColor = "#00ff00";
        ctx.fillStyle = "#00aa44";
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Continents/land masses
        ctx.fillStyle = "#00cc55";
        ctx.beginPath();
        ctx.arc(p.x - pulseSize * 0.3, p.y - pulseSize * 0.2, pulseSize * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x + pulseSize * 0.4, p.y + pulseSize * 0.3, pulseSize * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        // Water/atmosphere highlight
        ctx.fillStyle = "rgba(0, 200, 255, 0.3)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseSize, 0, Math.PI * 2);
        ctx.fill();
        
      } else if (p.type === "speed") {
        // Blue ice planet (frozen world)
        ctx.shadowColor = "#0088ff";
        const iceGradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, pulseSize);
        iceGradient.addColorStop(0, "#88ccff");
        iceGradient.addColorStop(0.7, "#4488ff");
        iceGradient.addColorStop(1, "#0066cc");
        ctx.fillStyle = iceGradient;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Ice cracks/patterns
        ctx.strokeStyle = "rgba(200, 230, 255, 0.6)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x - pulseSize * 0.4, p.y, pulseSize * 0.6, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - pulseSize * 0.5);
        ctx.lineTo(p.x, p.y + pulseSize * 0.5);
        ctx.stroke();
        
        // Bright ice highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        ctx.beginPath();
        ctx.arc(p.x - pulseSize * 0.3, p.y - pulseSize * 0.3, pulseSize * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
      } else if (p.type === "damage") {
        // Red planet (Mars-like, rocky)
        ctx.shadowColor = "#ff4444";
        const marsGradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, pulseSize);
        marsGradient.addColorStop(0, "#ff8866");
        marsGradient.addColorStop(0.6, "#cc4422");
        marsGradient.addColorStop(1, "#882200");
        ctx.fillStyle = marsGradient;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Rocky surface features
        ctx.fillStyle = "#aa3311";
        ctx.beginPath();
        ctx.arc(p.x - pulseSize * 0.5, p.y + pulseSize * 0.3, pulseSize * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x + pulseSize * 0.4, p.y - pulseSize * 0.4, pulseSize * 0.25, 0, Math.PI * 2);
        ctx.fill();
        
        // Dust clouds
        ctx.fillStyle = "rgba(200, 100, 50, 0.3)";
        ctx.beginPath();
        ctx.arc(p.x + pulseSize * 0.2, p.y + pulseSize * 0.5, pulseSize * 0.4, 0, Math.PI * 2);
        ctx.fill();
        
      } else if (p.type === "tripleFire") {
        // Purple/pink exotic planet (alien world)
        ctx.shadowColor = "#ff00ff";
        const exoticGradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, pulseSize);
        exoticGradient.addColorStop(0, "#ff88ff");
        exoticGradient.addColorStop(0.5, "#cc00cc");
        exoticGradient.addColorStop(1, "#880088");
        ctx.fillStyle = exoticGradient;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Swirling patterns (rotated)
        ctx.translate(p.x, p.y);
        ctx.rotate(rotation);
        ctx.strokeStyle = "#ff44ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, pulseSize * 0.7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, pulseSize * 0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-rotation);
        ctx.translate(-p.x, -p.y);
        
        // Glowing core
        ctx.fillStyle = "#ff00ff";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseSize * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
      } else if (p.type === "shield") {
        // Cyan gas giant with rings
        ctx.shadowColor = "#00ffff";
        const gasGradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, pulseSize);
        gasGradient.addColorStop(0, "#88ffff");
        gasGradient.addColorStop(0.5, "#44ccff");
        gasGradient.addColorStop(1, "#0088aa");
        ctx.fillStyle = gasGradient;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Gas band patterns (horizontal stripes)
        ctx.fillStyle = "rgba(0, 200, 255, 0.4)";
        ctx.fillRect(p.x - pulseSize, p.y - pulseSize * 0.3, pulseSize * 2, pulseSize * 0.2);
        ctx.fillRect(p.x - pulseSize, p.y + pulseSize * 0.1, pulseSize * 2, pulseSize * 0.2);
        
        // Planet rings (rotating)
        ctx.translate(p.x, p.y);
        ctx.rotate(rotation * 0.5);
        ctx.strokeStyle = "rgba(0, 255, 255, 0.6)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, pulseSize * 1.3, pulseSize * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, pulseSize * 1.5, pulseSize * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-rotation * 0.5);
        ctx.translate(-p.x, -p.y);
        
        // Bright core
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseSize * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      
      ctx.shadowBlur = 0;
      ctx.restore();
    });
    
    // Restore canvas after shake (UI should not shake)
    ctx.restore();

    // ========== SCI-FI HUD DRAWING ==========
    this.drawHUD();
    
    // Draw mobile joystick (always visible on mobile) - keep existing joystick code

    // Draw mobile joystick (always visible on mobile) - Sci-Fi Style
    if (this.isMobile) {
      const centerX = this.touchControls.joystickX || canvas.width * 0.2;
      const centerY = this.touchControls.joystickY || canvas.height * 0.8;
      const radius = Math.min(canvas.width, canvas.height) * 0.12; // Larger, responsive joystick
      
      ctx.save();
      
      // Outer circle (base) - Sci-Fi style
      const joystickGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
      joystickGradient.addColorStop(0, "rgba(0, 255, 255, 0.2)");
      joystickGradient.addColorStop(1, "rgba(0, 100, 150, 0.4)");
      ctx.fillStyle = joystickGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = "#00ffff";
      ctx.lineWidth = 3;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#00ffff";
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.stroke();
      
      // Inner circle (thumb) - follows touch or returns to center (larger on mobile)
      const thumbX = centerX + this.touchControls.x;
      const thumbY = centerY + this.touchControls.y;
      const thumbSize = radius * 0.4; // Proportional to joystick size
      const thumbGradient = ctx.createRadialGradient(thumbX, thumbY, 0, thumbX, thumbY, thumbSize);
      thumbGradient.addColorStop(0, this.touchControls.active ? "#00ffff" : "rgba(0, 255, 255, 0.5)");
      thumbGradient.addColorStop(1, this.touchControls.active ? "rgba(0, 200, 255, 0.8)" : "rgba(0, 255, 255, 0.3)");
      ctx.fillStyle = thumbGradient;
      ctx.shadowBlur = this.touchControls.active ? 15 : 5;
      ctx.shadowColor = "#00ffff";
      ctx.beginPath();
      ctx.arc(thumbX, thumbY, thumbSize, 0, Math.PI * 2);
      ctx.fill();
      
      // Center dot
      ctx.fillStyle = "#00ffff";
      ctx.beginPath();
      ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
      ctx.restore();
      
      // Draw shooting area indicator (right side) - Sci-Fi style
      if (this.touchControls.shootActive) {
        const shootX = this.touchControls.shootX || canvas.width * 0.85;
        const shootY = this.touchControls.shootY || canvas.height * 0.85;
        
        ctx.save();
        ctx.strokeStyle = "#ffff00";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#ffff00";
        ctx.beginPath();
        ctx.arc(shootX, shootY, 30, 0, Math.PI * 2);
        ctx.stroke();
        
        // Draw aim line from player to shoot point
        ctx.strokeStyle = "rgba(255, 255, 0, 0.4)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(this.player.x, this.player.y);
        ctx.lineTo(shootX, shootY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      
    }

    // Game over screen (Sci-Fi Style)
    if (this.gameOver) {
      // Dark overlay
      ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Game over panel - smaller on mobile
      const gameOverPanelWidth = this.isMobile ? Math.min(canvas.width - 40, 320) : 500;
      const gameOverPanelHeight = this.isMobile ? 220 : 300;
      const gameOverPanelX = canvas.width / 2 - gameOverPanelWidth / 2;
      const gameOverPanelY = canvas.height / 2 - gameOverPanelHeight / 2;
      
      // Panel background
      const gradient = ctx.createLinearGradient(
        gameOverPanelX, gameOverPanelY,
        gameOverPanelX + gameOverPanelWidth, gameOverPanelY + gameOverPanelHeight
      );
      gradient.addColorStop(0, "rgba(0, 20, 40, 0.95)");
      gradient.addColorStop(1, "rgba(0, 10, 20, 0.98)");
      ctx.fillStyle = gradient;
      ctx.fillRect(gameOverPanelX, gameOverPanelY, gameOverPanelWidth, gameOverPanelHeight);
      
      // Glowing red border
      ctx.strokeStyle = "#ff0000";
      ctx.lineWidth = 4;
      ctx.shadowBlur = 20;
      ctx.shadowColor = "#ff0000";
      ctx.strokeRect(gameOverPanelX, gameOverPanelY, gameOverPanelWidth, gameOverPanelHeight);
      
      // Corner brackets
      const bracketSize = this.isMobile ? 15 : 25;
      ctx.lineWidth = 4;
      
      // Top-left
      ctx.beginPath();
      ctx.moveTo(gameOverPanelX, gameOverPanelY + bracketSize);
      ctx.lineTo(gameOverPanelX, gameOverPanelY);
      ctx.lineTo(gameOverPanelX + bracketSize, gameOverPanelY);
      ctx.stroke();
      
      // Top-right
      ctx.beginPath();
      ctx.moveTo(gameOverPanelX + gameOverPanelWidth - bracketSize, gameOverPanelY);
      ctx.lineTo(gameOverPanelX + gameOverPanelWidth, gameOverPanelY);
      ctx.lineTo(gameOverPanelX + gameOverPanelWidth, gameOverPanelY + bracketSize);
      ctx.stroke();
      
      // Bottom-left
      ctx.beginPath();
      ctx.moveTo(gameOverPanelX, gameOverPanelY + gameOverPanelHeight - bracketSize);
      ctx.lineTo(gameOverPanelX, gameOverPanelY + gameOverPanelHeight);
      ctx.lineTo(gameOverPanelX + bracketSize, gameOverPanelY + gameOverPanelHeight);
      ctx.stroke();
      
      // Bottom-right
      ctx.beginPath();
      ctx.moveTo(gameOverPanelX + gameOverPanelWidth - bracketSize, gameOverPanelY + gameOverPanelHeight);
      ctx.lineTo(gameOverPanelX + gameOverPanelWidth, gameOverPanelY + gameOverPanelHeight);
      ctx.lineTo(gameOverPanelX + gameOverPanelWidth, gameOverPanelY + gameOverPanelHeight - bracketSize);
      ctx.stroke();
      
      ctx.shadowBlur = 0;
      
      // Game Over text
      const titleFontSize = this.isMobile ? 28 : 48;
      ctx.font = `bold ${titleFontSize}px 'Courier New', monospace`;
      ctx.fillStyle = "#ff0000";
      ctx.textAlign = "center";
      ctx.shadowBlur = 15;
      ctx.shadowColor = "#ff0000";
      ctx.fillText("SYSTEM FAILURE", canvas.width / 2, gameOverPanelY + (this.isMobile ? 35 : 60));
      
      // Mission summary
      const summaryFontSize = this.isMobile ? 14 : 20;
      ctx.font = `bold ${summaryFontSize}px 'Courier New', monospace`;
      ctx.fillStyle = "#00ffff";
      ctx.shadowBlur = 8;
      ctx.shadowColor = "#00ffff";
      ctx.fillText("MISSION SUMMARY", canvas.width / 2, gameOverPanelY + (this.isMobile ? 65 : 110));
      
      const detailFontSize = this.isMobile ? 12 : 18;
      ctx.font = `${detailFontSize}px 'Courier New', monospace`;
      ctx.fillStyle = "#ffffff";
      ctx.shadowBlur = 5;
      ctx.shadowColor = "#ffffff";
      ctx.fillText("FINAL SCORE: " + this.score.toLocaleString(), canvas.width / 2, gameOverPanelY + (this.isMobile ? 90 : 150));
      ctx.fillText("WAVES SURVIVED: " + (this.wave - 1), canvas.width / 2, gameOverPanelY + (this.isMobile ? 110 : 180));
      
      // Buttons
      const buttonWidth = this.isMobile ? 120 : 180;
      const buttonHeight = this.isMobile ? 35 : 45;
      const buttonSpacing = this.isMobile ? 15 : 20;
      const buttonY = gameOverPanelY + (this.isMobile ? 140 : 220);
      const totalButtonWidth = buttonWidth * 2 + buttonSpacing;
      const buttonStartX = canvas.width / 2 - totalButtonWidth / 2;
      
      // Restart button
      const restartButtonX = buttonStartX;
      const restartButtonY = buttonY;
      const pulse = Math.sin(this.currentTime / 200) * 0.3 + 0.7;
      
      ctx.fillStyle = `rgba(0, 255, 0, ${0.3 + pulse * 0.2})`;
      ctx.strokeStyle = "#00ff00";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#00ff00";
      ctx.fillRect(restartButtonX, restartButtonY, buttonWidth, buttonHeight);
      ctx.strokeRect(restartButtonX, restartButtonY, buttonWidth, buttonHeight);
      
      ctx.font = `bold ${this.isMobile ? 12 : 16}px 'Courier New', monospace`;
      ctx.fillStyle = "#ffffff";
      ctx.shadowBlur = 5;
      ctx.shadowColor = "#00ff00";
      ctx.fillText("RESTART", restartButtonX + buttonWidth / 2, restartButtonY + buttonHeight / 2 + (this.isMobile ? 4 : 5));
      
      // Quit to Menu button
      const quitButtonX = buttonStartX + buttonWidth + buttonSpacing;
      const quitButtonY = buttonY;
      
      ctx.fillStyle = `rgba(255, 100, 0, ${0.3 + pulse * 0.2})`;
      ctx.strokeStyle = "#ff6600";
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#ff6600";
      ctx.fillRect(quitButtonX, quitButtonY, buttonWidth, buttonHeight);
      ctx.strokeRect(quitButtonX, quitButtonY, buttonWidth, buttonHeight);
      
      ctx.fillStyle = "#ffffff";
      ctx.shadowBlur = 5;
      ctx.shadowColor = "#ff6600";
      ctx.fillText("QUIT TO MENU", quitButtonX + buttonWidth / 2, quitButtonY + buttonHeight / 2 + (this.isMobile ? 4 : 5));
      
      // Store button areas for click detection
      this.gameOverButtons = {
        restart: { x: restartButtonX, y: restartButtonY, width: buttonWidth, height: buttonHeight },
        quit: { x: quitButtonX, y: quitButtonY, width: buttonWidth, height: buttonHeight }
      };
      
      ctx.shadowBlur = 0;
      ctx.textAlign = "left";
    }
  }

  drawHUD() {
    // Mobile scaling factors (safe defaults)
    const scale = (this.isMobile && this.mobileScale) ? this.mobileScale : 1;
    const fontScale = (this.isMobile && this.mobileFontScale) ? this.mobileFontScale : 1;
    
    // Helper function to draw HUD panel
    const drawPanel = (x, y, width, height, color = "#00ffff") => {
      // Scale dimensions for mobile
      const scaledWidth = width * scale;
      const scaledHeight = height * scale;
      const scaledX = x * (this.isMobile ? 0.8 : 1);
      const scaledY = y * (this.isMobile ? 0.9 : 1);
      const bracketSize = 15 * scale;
      
      ctx.save();
      
      // Panel background (semi-transparent dark)
      const gradient = ctx.createLinearGradient(scaledX, scaledY, scaledX + scaledWidth, scaledY + scaledHeight);
      gradient.addColorStop(0, "rgba(0, 20, 40, 0.8)");
      gradient.addColorStop(1, "rgba(0, 10, 20, 0.9)");
      ctx.fillStyle = gradient;
      ctx.fillRect(scaledX, scaledY, scaledWidth, scaledHeight);
      
      // Glowing border
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 * scale;
      ctx.shadowBlur = 10 * scale;
      ctx.shadowColor = color;
      ctx.strokeRect(scaledX, scaledY, scaledWidth, scaledHeight);
      
      // Corner brackets (sci-fi style)
      ctx.lineWidth = 3 * scale;
      ctx.shadowBlur = 5 * scale;
      
      // Top-left corner
      ctx.beginPath();
      ctx.moveTo(scaledX, scaledY + bracketSize);
      ctx.lineTo(scaledX, scaledY);
      ctx.lineTo(scaledX + bracketSize, scaledY);
      ctx.stroke();
      
      // Top-right corner
      ctx.beginPath();
      ctx.moveTo(scaledX + scaledWidth - bracketSize, scaledY);
      ctx.lineTo(scaledX + scaledWidth, scaledY);
      ctx.lineTo(scaledX + scaledWidth, scaledY + bracketSize);
      ctx.stroke();
      
      // Bottom-left corner
      ctx.beginPath();
      ctx.moveTo(scaledX, scaledY + scaledHeight - bracketSize);
      ctx.lineTo(scaledX, scaledY + scaledHeight);
      ctx.lineTo(scaledX + bracketSize, scaledY + scaledHeight);
      ctx.stroke();
      
      // Bottom-right corner
      ctx.beginPath();
      ctx.moveTo(scaledX + scaledWidth - bracketSize, scaledY + scaledHeight);
      ctx.lineTo(scaledX + scaledWidth, scaledY + scaledHeight);
      ctx.lineTo(scaledX + scaledWidth, scaledY + scaledHeight - bracketSize);
      ctx.stroke();
      
      ctx.shadowBlur = 0;
      ctx.restore();
    };
    
    // Helper function to draw sci-fi text (scaled for mobile)
    const drawHUDText = (text, x, y, size = 16, color = "#00ffff", align = "left") => {
      ctx.save();
      const scaledSize = size * fontScale;
      const scaledX = x * (this.isMobile ? 0.8 : 1);
      const scaledY = y * (this.isMobile ? 0.9 : 1);
      ctx.font = `bold ${scaledSize}px 'Courier New', monospace`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.shadowBlur = 8 * scale;
      ctx.shadowColor = color;
      ctx.fillText(text, scaledX, scaledY);
      ctx.shadowBlur = 0;
      ctx.restore();
    };
    
    // Helper function to draw health bar (scaled for mobile)
    const drawHealthBar = (x, y, width, height, current, max, label) => {
      if (this.isMobile) {
        // MOBILE: Draw health bar without box
        const panelPadding = 8;
        const labelFontSize = Math.floor(10 * this.mobileFontScale);
        const valueFontSize = Math.floor(9 * this.mobileFontScale);
        const labelHeight = labelFontSize + 4;
        const barHeight = height - labelHeight - valueFontSize - 8; // Reserve space for label and value
        
        // No panel box on mobile
        
        // Label at top
        drawHUDText(label, x + panelPadding, y + labelFontSize + 2, labelFontSize, "#00ff00");
        
        // Bar background
        const barX = x + panelPadding;
        const barY = y + labelHeight + 4;
        const barWidth = width - (panelPadding * 2);
        
        ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
        ctx.fillRect(barX, barY, barWidth, barHeight);
        
        // Health fill
        const healthPercent = Math.max(0, Math.min(1, current / max));
        const healthGradient = ctx.createLinearGradient(barX, barY, barX + barWidth, barY);
        if (healthPercent > 0.5) {
          healthGradient.addColorStop(0, "#00ff00");
          healthGradient.addColorStop(1, "#00aa00");
        } else if (healthPercent > 0.25) {
          healthGradient.addColorStop(0, "#ffff00");
          healthGradient.addColorStop(1, "#ffaa00");
        } else {
          healthGradient.addColorStop(0, "#ff0000");
          healthGradient.addColorStop(1, "#aa0000");
        }
        
        ctx.fillStyle = healthGradient;
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
        
        // Bar border
        ctx.strokeStyle = "#00ff00";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 5;
        ctx.shadowColor = "#00ff00";
        ctx.strokeRect(barX, barY, barWidth, barHeight);
        
        // Health segments (sci-fi style)
        ctx.strokeStyle = "rgba(0, 255, 0, 0.3)";
        ctx.lineWidth = 1;
        for (let i = 1; i < 10; i++) {
          const segmentX = barX + (barWidth / 10) * i;
          ctx.beginPath();
          ctx.moveTo(segmentX, barY);
          ctx.lineTo(segmentX, barY + barHeight);
          ctx.stroke();
        }
        
        // Health value text below the bar with proper spacing
        const valueTextY = barY + barHeight + valueFontSize + 4; // Position below bar with spacing
        drawHUDText(Math.floor(current) + "/" + max, barX + barWidth / 2, valueTextY, valueFontSize, "#00ff00", "center");
      } else {
        // DESKTOP: Original implementation
        const scaledX = x;
        const scaledY = y;
        const scaledWidth = width * scale;
        const scaledHeight = height * scale;
        
        // Panel background
        drawPanel(scaledX, scaledY, scaledWidth + 20 * scale, scaledHeight + 30 * scale, "#00ff00");
        
        // Label
        drawHUDText(label, scaledX + 10 * scale, scaledY + 20 * scale, 14, "#00ff00");
        
        // Bar background
        const barX = scaledX + 10 * scale;
        const barY = scaledY + 30 * scale;
        const barWidth = scaledWidth;
        const barHeight = scaledHeight;
        
        ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
        ctx.fillRect(barX, barY, barWidth, barHeight);
        
        // Health fill
        const healthPercent = Math.max(0, Math.min(1, current / max));
        const healthGradient = ctx.createLinearGradient(barX, barY, barX + barWidth, barY);
        if (healthPercent > 0.5) {
          healthGradient.addColorStop(0, "#00ff00");
          healthGradient.addColorStop(1, "#00aa00");
        } else if (healthPercent > 0.25) {
          healthGradient.addColorStop(0, "#ffff00");
          healthGradient.addColorStop(1, "#ffaa00");
        } else {
          healthGradient.addColorStop(0, "#ff0000");
          healthGradient.addColorStop(1, "#aa0000");
        }
        
        ctx.fillStyle = healthGradient;
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
        
        // Bar border
        ctx.strokeStyle = "#00ff00";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 5;
        ctx.shadowColor = "#00ff00";
        ctx.strokeRect(barX, barY, barWidth, barHeight);
        
        // Health segments (sci-fi style)
        ctx.strokeStyle = "rgba(0, 255, 0, 0.3)";
        ctx.lineWidth = 1;
        for (let i = 1; i < 10; i++) {
          const segmentX = barX + (barWidth / 10) * i;
          ctx.beginPath();
          ctx.moveTo(segmentX, barY);
          ctx.lineTo(segmentX, barY + barHeight);
          ctx.stroke();
        }
        
        // Health value text
        drawHUDText(Math.floor(current) + "/" + max, barX + barWidth / 2, barY + barHeight + 15, 12, "#00ff00", "center");
      }
      
      ctx.shadowBlur = 0;
    };
    
    // ========== MOBILE LAYOUT vs DESKTOP LAYOUT ==========
    if (this.isMobile) {
      // MOBILE: Health bar at the very top - ensure everything fits in box
      const healthBarX = 10;
      const healthBarY = 5;
      const healthBarWidth = Math.min(canvas.width - 20, 280);
      const healthBarHeight = 50; // Increased to fit label, bar, and value text
      drawHealthBar(healthBarX, healthBarY, healthBarWidth, healthBarHeight, this.player.health, 100, "HULL INTEGRITY");
      
      // MOBILE: Score & Wave - top-left, below health bar - no box
      const topPanelX = 10;
      const topPanelY = 60; // Below health bar
      const topPanelWidth = Math.min(canvas.width * 0.4, 150);
      const topPanelHeight = 50; // Height to fit all text
      // No panel box on mobile
      
      // Smaller font sizes to fit in box
      const scoreFontSize = Math.floor(7 * this.mobileFontScale);
      const scoreValueFontSize = Math.floor(10 * this.mobileFontScale);
      const waveFontSize = Math.floor(7 * this.mobileFontScale);
      const waveValueFontSize = Math.floor(10 * this.mobileFontScale);
      const padding = 6;
      const lineSpacing = 12;
      
      // SCORE label and value
      const scoreLabelY = topPanelY + scoreFontSize + 2;
      drawHUDText("SCORE", topPanelX + padding, scoreLabelY, scoreFontSize, "#00ffff");
      // Truncate score if too long - always use compact format on mobile
      ctx.save();
      ctx.font = `bold ${scoreValueFontSize}px 'Courier New', monospace`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      const maxScoreWidth = topPanelWidth - (padding * 2);
      let displayScore = this.score >= 1000000 ? `${Math.floor(this.score / 1000000)}M` : 
                         this.score >= 1000 ? `${Math.floor(this.score / 1000)}K` : 
                         this.score.toString();
      let scoreWidth = ctx.measureText(displayScore).width;
      // If still too wide, use even shorter format
      if (scoreWidth > maxScoreWidth && this.score >= 1000000) {
        displayScore = `${(this.score / 1000000).toFixed(1)}M`;
        scoreWidth = ctx.measureText(displayScore).width;
      }
      const scoreValueY = scoreLabelY + lineSpacing;
      ctx.fillText(displayScore, topPanelX + padding, scoreValueY);
      ctx.restore();
      
      // WAVE label and value - increased spacing from score section
      const spacingBetweenSections = 8; // Extra spacing between score and wave
      const waveY = scoreValueY + scoreValueFontSize + spacingBetweenSections;
      drawHUDText("WAVE", topPanelX + padding, waveY, waveFontSize, "#00ffff");
      drawHUDText(this.wave.toString(), topPanelX + padding, waveY + lineSpacing, waveValueFontSize, "#ffff00");
      
      // MOBILE: Radar - top-right, at the very top - no box, no label
      const radarSize = Math.min(canvas.width * 0.22, 75);
      const radarX = canvas.width - radarSize - 20; // Very top right
      const radarY = 30; // At the top, below health bar
      
      // No panel box on mobile, no label text on mobile
      
      // Radar background circle - positioned directly
      const radarCenterX = radarX + radarSize / 2;
      const radarCenterY = radarY + radarSize / 2;
      const radarRadius = radarSize / 2 - 2;
      
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
      ctx.beginPath();
      ctx.arc(radarCenterX, radarCenterY, radarRadius, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = "#00ff00";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 5;
      ctx.shadowColor = "#00ff00";
      ctx.beginPath();
      ctx.arc(radarCenterX, radarCenterY, radarRadius, 0, Math.PI * 2);
      ctx.stroke();
      
      // Radar sweep line (animated)
      const sweepAngle = (this.currentTime / 20) % (Math.PI * 2);
      ctx.strokeStyle = "rgba(0, 255, 0, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(radarCenterX, radarCenterY);
      ctx.lineTo(
        radarCenterX + Math.cos(sweepAngle) * radarRadius,
        radarCenterY + Math.sin(sweepAngle) * radarRadius
      );
      ctx.stroke();
      
      // Draw enemies on radar
      this.enemies.forEach(enemy => {
        if (!enemy.active) return;
        const dx = enemy.x - this.player.x;
        const dy = enemy.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        const maxDist = Math.max(canvas.width, canvas.height);
        
        if (dist < maxDist) {
          const angle = Math.atan2(dy, dx);
          const radarDist = (dist / maxDist) * radarRadius;
          const radarXPos = radarCenterX + Math.cos(angle) * radarDist;
          const radarYPos = radarCenterY + Math.sin(angle) * radarDist;
          
          ctx.fillStyle = enemy.isBoss ? "#ff0000" : "#ff8800";
          ctx.shadowBlur = 5;
          ctx.shadowColor = enemy.isBoss ? "#ff0000" : "#ff8800";
          ctx.beginPath();
          ctx.arc(radarXPos, radarYPos, enemy.isBoss ? 3 : 2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      
      // Player position on radar (center)
      ctx.fillStyle = "#00ffff";
      ctx.shadowBlur = 8;
      ctx.shadowColor = "#00ffff";
      ctx.beginPath();
      ctx.arc(radarCenterX, radarCenterY, 2, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
      ctx.restore();
      
    } else {
      // DESKTOP: Original layout (unchanged)
      // ========== TOP-LEFT: Score & Wave Panel ==========
      const topPanelX = 15;
      const topPanelY = 15;
      const topPanelWidth = 220;
      const topPanelHeight = 100;
      drawPanel(topPanelX, topPanelY, topPanelWidth, topPanelHeight, "#00ffff");
      
      drawHUDText("SCORE", topPanelX + 15, topPanelY + 30, 12, "#00ffff");
      drawHUDText(this.score.toLocaleString(), topPanelX + 15, topPanelY + 50, 24, "#ffffff");
      
      drawHUDText("WAVE", topPanelX + 15, topPanelY + 75, 12, "#00ffff");
      drawHUDText(this.wave.toString(), topPanelX + 15, topPanelY + 95, 20, "#ffff00");
      
      // ========== BOTTOM-LEFT: Health Bar Panel ==========
      const healthBarX = 15;
      const healthBarY = canvas.height - 100;
      const healthBarWidth = 250;
      const healthBarHeight = 20;
      drawHealthBar(healthBarX, healthBarY, healthBarWidth, healthBarHeight, this.player.health, 100, "HULL INTEGRITY");
    
      // ========== TOP-RIGHT: Auto-Fire Button (Sci-Fi Style) ==========
      const buttonX = canvas.width - 140;
      const buttonY = 15;
      const buttonWidth = 120;
      const buttonHeight = 50;
      
      // Button panel
      drawPanel(buttonX, buttonY, buttonWidth, buttonHeight, this.autoFire ? "#00ff00" : "#888888");
      
      // Button label
      drawHUDText("WEAPONS", buttonX + buttonWidth / 2, buttonY + 20, 12, this.autoFire ? "#00ff00" : "#888888", "center");
      
      // Button status
      drawHUDText(
        this.autoFire ? "AUTO" : "MANUAL",
        buttonX + buttonWidth / 2,
        buttonY + 40,
        16,
        this.autoFire ? "#00ff00" : "#ffffff",
        "center"
      );
      
      // ========== BOTTOM-RIGHT: Mini Radar ==========
      const radarX = canvas.width - 150;
      const radarY = canvas.height - 150;
      const radarSize = 120;
      
      drawPanel(radarX, radarY, radarSize + 20, radarSize + 40, "#00ff00");
      drawHUDText("RADAR", radarX + 10, radarY + 20, 12, "#00ff00");
      
      // Radar background circle
      const radarCenterX = radarX + radarSize / 2 + 10;
      const radarCenterY = radarY + radarSize / 2 + 30;
      const radarRadius = radarSize / 2 - 5;
      
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
      ctx.beginPath();
      ctx.arc(radarCenterX, radarCenterY, radarRadius, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = "#00ff00";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 5;
      ctx.shadowColor = "#00ff00";
      ctx.beginPath();
      ctx.arc(radarCenterX, radarCenterY, radarRadius, 0, Math.PI * 2);
      ctx.stroke();
      
      // Radar sweep line (animated)
      const sweepAngle = (this.currentTime / 20) % (Math.PI * 2);
      ctx.strokeStyle = "rgba(0, 255, 0, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(radarCenterX, radarCenterY);
      ctx.lineTo(
        radarCenterX + Math.cos(sweepAngle) * radarRadius,
        radarCenterY + Math.sin(sweepAngle) * radarRadius
      );
      ctx.stroke();
      
      // Draw enemies on radar
      this.enemies.forEach(enemy => {
        if (!enemy.active) return;
        const dx = enemy.x - this.player.x;
        const dy = enemy.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        const maxDist = Math.max(canvas.width, canvas.height);
        
        if (dist < maxDist) {
          const angle = Math.atan2(dy, dx);
          const radarDist = (dist / maxDist) * radarRadius;
          const radarXPos = radarCenterX + Math.cos(angle) * radarDist;
          const radarYPos = radarCenterY + Math.sin(angle) * radarDist;
          
          ctx.fillStyle = enemy.isBoss ? "#ff0000" : "#ff8800";
          ctx.shadowBlur = 5;
          ctx.shadowColor = enemy.isBoss ? "#ff0000" : "#ff8800";
          ctx.beginPath();
          ctx.arc(radarXPos, radarYPos, enemy.isBoss ? 4 : 2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      
      // Player position on radar (center)
      ctx.fillStyle = "#00ffff";
      ctx.shadowBlur = 8;
      ctx.shadowColor = "#00ffff";
      ctx.beginPath();
      ctx.arc(radarCenterX, radarCenterY, 3, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
      ctx.restore();
    }
    
    // ========== Power-ups Panel (same for both mobile and desktop) ==========
    const powerUpPanelX = this.isMobile ? 10 : 15;
    const powerUpPanelY = this.isMobile ? 155 : (canvas.height - 180); // Below radar on mobile, original position on desktop
    const powerUpPanelWidth = this.isMobile ? Math.min(canvas.width - 20, 200) : 280;
    let powerUpCount = 0;
    
    if (this.player.tripleFire || this.player.shield > 0 || this.helpers.length > 0) {
      // Mobile: no box, desktop: keep box
      if (!this.isMobile) {
        drawPanel(powerUpPanelX, powerUpPanelY, powerUpPanelWidth, 70, "#ff00ff");
        drawHUDText("SYSTEMS ACTIVE", powerUpPanelX + 10, powerUpPanelY + 18, 12, "#ff00ff");
      }
      
      let powerUpY = this.isMobile ? powerUpPanelY : powerUpPanelY + 35;
      
      if (this.player.tripleFire) {
        drawHUDText("▶ TRIPLE FIRE", powerUpPanelX + 15, powerUpY, this.isMobile ? 12 : 14, "#ff00ff");
        powerUpY += this.isMobile ? 18 : 20;
        powerUpCount++;
      }
      
      if (this.player.shield > 0) {
        const shieldTime = Math.ceil(this.player.shield / 60);
        drawHUDText("▶ SHIELD [" + shieldTime + "s]", powerUpPanelX + 15, powerUpY, this.isMobile ? 12 : 14, "#00ffff");
        powerUpY += this.isMobile ? 18 : 20;
        powerUpCount++;
      }
      
      if (this.helpers.length > 0) {
        drawHUDText("▶ ALLIES [" + this.helpers.length + "]", powerUpPanelX + 15, powerUpY, this.isMobile ? 12 : 14, "#00ff00");
        powerUpCount++;
      }
    }
    
    // ========== CENTER: Targeting Reticle ==========
    if (!this.gameOver) {
      ctx.save();
      const reticleSize = 30;
      const reticleX = this.mouse.x || canvas.width / 2;
      const reticleY = this.mouse.y || canvas.height / 2;
      
      // Outer ring
      ctx.strokeStyle = "rgba(0, 255, 255, 0.6)";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#00ffff";
      ctx.beginPath();
      ctx.arc(reticleX, reticleY, reticleSize, 0, Math.PI * 2);
      ctx.stroke();
      
      // Inner crosshair
      ctx.strokeStyle = "rgba(0, 255, 255, 0.8)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(reticleX - reticleSize / 2, reticleY);
      ctx.lineTo(reticleX + reticleSize / 2, reticleY);
      ctx.moveTo(reticleX, reticleY - reticleSize / 2);
      ctx.lineTo(reticleX, reticleY + reticleSize / 2);
      ctx.stroke();
      
      // Center dot
      ctx.fillStyle = "#00ffff";
      ctx.beginPath();
      ctx.arc(reticleX, reticleY, 2, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
      ctx.restore();
    }
    
    // ========== Boss Warning ==========
    const activeBosses = this.enemies.filter(e => e.isBoss && e.active);
    const activeMegaBosses = this.enemies.filter(e => e.isMegaBoss && e.active);
    
    if (activeMegaBosses.length > 0) {
      // Mega boss warning (more dramatic)
      ctx.save();
      
      if (this.isMobile) {
        // MOBILE: Position to the right of joystick at bottom - ensure text fits in box
        const joystickX = this.touchControls.joystickX || canvas.width * 0.2;
        const joystickY = this.touchControls.joystickY || canvas.height * 0.8;
        const joystickRadius = Math.min(canvas.width, canvas.height) * 0.12;
        const spacing = 15;
        
        const warningX = joystickX + joystickRadius + spacing;
        const warningY = joystickY - 40; // Center vertically relative to joystick
        const warningWidth = Math.min(canvas.width - warningX - 10, 180);
        const warningHeight = 60; // Reduced to fit text properly
        
        // No warning panel box on mobile
        
        // Pulsing warning text - faster pulse for mega boss
        const pulse = Math.sin(this.currentTime / 50) * 0.4 + 0.6;
        const padding = 8;
        const line1Size = Math.floor(14 * this.mobileFontScale);
        const line2Size = Math.floor(10 * this.mobileFontScale);
        
        ctx.font = `bold ${line1Size}px 'Courier New', monospace`;
        ctx.fillStyle = `rgba(255, 0, 255, ${pulse})`;
        ctx.textAlign = "left";
        ctx.shadowBlur = 25;
        ctx.shadowColor = "#ff00ff";
        
        // Measure text to ensure it fits
        let line1Text = "⚠⚠⚠ MEGA BOSS ⚠⚠⚠";
        let line1Width = ctx.measureText(line1Text).width;
        if (line1Width > warningWidth - (padding * 2)) {
          line1Text = "⚠ MEGA BOSS ⚠";
          line1Width = ctx.measureText(line1Text).width;
        }
        ctx.fillText(line1Text, warningX + padding, warningY + line1Size + 4);
        
        ctx.font = `bold ${line2Size}px 'Courier New', monospace`;
        let line2Text = "EXTREME THREAT";
        let line2Width = ctx.measureText(line2Text).width;
        if (line2Width > warningWidth - (padding * 2)) {
          line2Text = "EXTREME";
          line2Width = ctx.measureText(line2Text).width;
        }
        ctx.fillText(line2Text, warningX + padding, warningY + line1Size + line2Size + 8);
      } else {
        // DESKTOP: Center top (original position)
        const warningY = 80;
        const warningHeight = 80;
        
        // Warning panel - larger and more intense
        drawPanel(canvas.width / 2 - 250, warningY, 500, warningHeight, "#ff00ff");
        
        // Pulsing warning text - faster pulse for mega boss
        const pulse = Math.sin(this.currentTime / 50) * 0.4 + 0.6;
        ctx.font = `bold 32px 'Courier New', monospace`;
        ctx.fillStyle = `rgba(255, 0, 255, ${pulse})`;
        ctx.textAlign = "center";
        ctx.shadowBlur = 25;
        ctx.shadowColor = "#ff00ff";
        
        ctx.fillText("⚠⚠⚠ MEGA BOSS DETECTED ⚠⚠⚠", canvas.width / 2, warningY + 40);
        ctx.font = `bold 20px 'Courier New', monospace`;
        ctx.fillText("EXTREME THREAT - MULTIPLE ATTACK PATTERNS", canvas.width / 2, warningY + 65);
      }
      
      ctx.shadowBlur = 0;
      ctx.restore();
    } else if (activeBosses.length > 0) {
      // Regular boss warning
      ctx.save();
      
      if (this.isMobile) {
        // MOBILE: Position to the right of joystick at bottom - ensure text fits in box
        const joystickX = this.touchControls.joystickX || canvas.width * 0.2;
        const joystickY = this.touchControls.joystickY || canvas.height * 0.8;
        const joystickRadius = Math.min(canvas.width, canvas.height) * 0.12;
        const spacing = 15;
        
        const warningX = joystickX + joystickRadius + spacing;
        const warningY = joystickY - 30; // Center vertically relative to joystick
        const warningWidth = Math.min(canvas.width - warningX - 10, 160);
        const warningHeight = 48; // Reduced to fit text properly
        
        // No warning panel box on mobile
        
        // Pulsing warning text
        const pulse = Math.sin(this.currentTime / 100) * 0.3 + 0.7;
        const padding = 8;
        const line1Size = Math.floor(12 * this.mobileFontScale);
        const line2Size = Math.floor(10 * this.mobileFontScale);
        
        ctx.font = `bold ${line1Size}px 'Courier New', monospace`;
        ctx.fillStyle = `rgba(255, 0, 0, ${pulse})`;
        ctx.textAlign = "left";
        ctx.shadowBlur = 20;
        ctx.shadowColor = "#ff0000";
        
        if (activeBosses.length === 1) {
          let line1Text = "⚠ THREAT ⚠";
          let line1Width = ctx.measureText(line1Text).width;
          if (line1Width > warningWidth - (padding * 2)) {
            line1Text = "⚠ THREAT";
            line1Width = ctx.measureText(line1Text).width;
          }
          ctx.fillText(line1Text, warningX + padding, warningY + line1Size + 4);
          ctx.font = `bold ${line2Size}px 'Courier New', monospace`;
          ctx.fillText("BOSS", warningX + padding, warningY + line1Size + line2Size + 6);
        } else {
          let line1Text = "⚠ THREATS ⚠";
          let line1Width = ctx.measureText(line1Text).width;
          if (line1Width > warningWidth - (padding * 2)) {
            line1Text = "⚠ THREATS";
            line1Width = ctx.measureText(line1Text).width;
          }
          ctx.fillText(line1Text, warningX + padding, warningY + line1Size + 4);
          ctx.font = `bold ${line2Size}px 'Courier New', monospace`;
          let line2Text = `${activeBosses.length} BOSSES`;
          let line2Width = ctx.measureText(line2Text).width;
          if (line2Width > warningWidth - (padding * 2)) {
            line2Text = `${activeBosses.length} BOSS`;
            line2Width = ctx.measureText(line2Text).width;
          }
          ctx.fillText(line2Text, warningX + padding, warningY + line1Size + line2Size + 6);
        }
      } else {
        // DESKTOP: Center top (original position)
        const warningY = 80;
        const warningHeight = 60;
        
        // Warning panel
        drawPanel(canvas.width / 2 - 200, warningY, 400, warningHeight, "#ff0000");
        
        // Pulsing warning text
        const pulse = Math.sin(this.currentTime / 100) * 0.3 + 0.7;
        ctx.font = `bold 28px 'Courier New', monospace`;
        ctx.fillStyle = `rgba(255, 0, 0, ${pulse})`;
        ctx.textAlign = "center";
        ctx.shadowBlur = 20;
        ctx.shadowColor = "#ff0000";
        
        if (activeBosses.length === 1) {
          ctx.fillText("⚠ THREAT DETECTED ⚠", canvas.width / 2, warningY + 35);
          ctx.font = `bold 18px 'Courier New', monospace`;
          ctx.fillText("BOSS INCOMING", canvas.width / 2, warningY + 55);
        } else {
          ctx.fillText("⚠ MULTIPLE THREATS ⚠", canvas.width / 2, warningY + 35);
          ctx.font = `bold 18px 'Courier New', monospace`;
          ctx.fillText(`${activeBosses.length} BOSSES INCOMING`, canvas.width / 2, warningY + 55);
        }
      }
      
      ctx.shadowBlur = 0;
      ctx.restore();
    }
    
    // ========== Scan Lines Effect (subtle) ==========
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = "#00ffff";
    ctx.lineWidth = 1;
    for (let y = 0; y < canvas.height; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  restart() {
    this.player.reset();
    this.player.x = canvas.width / 2;
    this.player.y = canvas.height / 2;
    this.bullets = [];
    this.enemies = [];
    this.powerUps = [];
    this.helpers = [];
    this.bossMissiles = [];
    this.score = 0;
    this.wave = 1;
    this.enemiesRemaining = 0;
    this.gameOver = false;
    this.shake = 0;
    this.gameOverButtons = null; // Clear button areas
    // Mobile always uses auto-fire, desktop starts with manual
    this.autoFire = this.isMobile ? true : false;
    this.lastEnemySpawn = 0; // Reset enemy spawn timer
    
    // Reset stars
    this.stars.forEach(star => {
      star.x = Math.random() * canvas.width;
      star.y = Math.random() * canvas.height;
    });
    
    // Clear and restart power-up spawn interval
    if (this.powerUpSpawnInterval) {
      clearInterval(this.powerUpSpawnInterval);
    }
    this.powerUpSpawnInterval = setInterval(() => {
      if (!this.gameOver) {
        this.spawnPowerUp();
      }
    }, 8000);
    
    this.spawnWave();
  }

  quitToMenu() {
    // Reset game state but keep character selection
    this.gameOver = false;
    this.score = 0;
    this.wave = 1;
    this.enemiesRemaining = 0;
    this.shake = 0;
    this.lastEnemySpawn = 0;
    this.bullets = [];
    this.enemies = [];
    this.powerUps = [];
    this.helpers = [];
    this.bossMissiles = [];
    this.player.reset();
    this.player.x = canvas.width / 2;
    this.player.y = canvas.height / 2;
    
    // Clear intervals
    if (this.powerUpSpawnInterval) {
      clearInterval(this.powerUpSpawnInterval);
      this.powerUpSpawnInterval = null;
    }
    
    // Reset to character selection
    this.characterSelected = false;
    this.selectedCharacter = null;
    this.charSelectionAreas = null;
    this.gameOverButtons = null;
  }

  handleResize() {
    this.player.x = Math.min(this.player.x, canvas.width - this.player.size / 2);
    this.player.y = Math.min(this.player.y, canvas.height - this.player.size / 2);
  }

  drawCharacterSelection() {
    // Draw space background
    ctx.fillStyle = "#000011";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw stars
    for (let i = 0; i < Math.min(this.stars.length, 100); i++) {
      const star = this.stars[i];
      ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Title
    ctx.save();
    ctx.font = `bold ${this.isMobile ? 32 : 48}px 'Courier New', monospace`;
    ctx.fillStyle = "#00ffff";
    ctx.textAlign = "center";
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#00ffff";
    ctx.fillText("SELECT YOUR ASTRONAUT", canvas.width / 2, this.isMobile ? 60 : 80);
    ctx.shadowBlur = 0;
    ctx.restore();
    
    // Draw animated laughing alien above characters
    this.drawLaughingAlien();
    
    // Character options
    const characters = [
      { name: "rashood", color: "#ffffff", displayName: "Rashood" },
      { name: "dashdoush", color: "#ffff00", displayName: "Dashdoush" },
      { name: "burgandy", color: "#8b4513", displayName: "Burgandy" },
      { name: "shambo", color: "#ff0000", displayName: "Shambo" }
    ];
    
    const charSize = this.isMobile ? 60 : 80;
    const charSpacing = this.isMobile ? 20 : 30;
    const startX = (canvas.width - (characters.length * charSize + (characters.length - 1) * charSpacing)) / 2;
    const charY = canvas.height / 2;
    
    characters.forEach((char, index) => {
      const charX = startX + index * (charSize + charSpacing) + charSize / 2;
      
      // Draw character preview
      ctx.save();
      this.drawCharacterPreview(charX, charY, charSize, char.name, char.color);
      ctx.restore();
      
      // Draw character name
      ctx.save();
      ctx.font = `bold ${this.isMobile ? 14 : 18}px 'Courier New', monospace`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.shadowBlur = 10;
      ctx.shadowColor = char.color;
      ctx.fillText(char.displayName, charX, charY + charSize / 2 + (this.isMobile ? 25 : 30));
      ctx.shadowBlur = 0;
      ctx.restore();
      
      // Store clickable area
      if (!this.charSelectionAreas) {
        this.charSelectionAreas = [];
      }
      this.charSelectionAreas[index] = {
        x: charX - charSize / 2,
        y: charY - charSize / 2,
        width: charSize,
        height: charSize + (this.isMobile ? 50 : 60),
        character: char.name
      };
    });
    
    // Instructions
    ctx.save();
    ctx.font = `${this.isMobile ? 14 : 20}px 'Courier New', monospace`;
    ctx.fillStyle = "#888888";
    ctx.textAlign = "center";
    ctx.fillText(this.isMobile ? "Tap to select" : "Click to select", canvas.width / 2, canvas.height - (this.isMobile ? 30 : 50));
    ctx.restore();
  }
  
  drawLaughingAlien() {
    const alienX = canvas.width / 2;
    const alienY = this.isMobile ? canvas.height * 0.35 : canvas.height * 0.32;
    const alienSize = this.isMobile ? 50 : 70;
    
    // Animation timing
    const time = this.currentTime || Date.now();
    const bounce = Math.sin(time / 200) * 5; // Bouncing animation
    const laughCycle = Math.sin(time / 150); // Laughing animation (mouth open/close)
    const eyeBlink = Math.sin(time / 800) > 0.7 ? 0 : 1; // Blinking animation
    
    const drawX = alienX;
    const drawY = alienY + bounce;
    
    ctx.save();
    
    // Jetpack flames (animated)
    const flamePulse = Math.sin(time / 100) * 0.3 + 0.7;
    const flameCount = 3;
    for (let i = 0; i < flameCount; i++) {
      const flameOffset = (i - 1) * 8;
      const flameSize = 8 + Math.random() * 4;
      ctx.fillStyle = `rgba(255, ${100 + Math.random() * 50}, 0, ${flamePulse})`;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#ff6600";
      ctx.beginPath();
      ctx.arc(drawX + flameOffset, drawY + alienSize / 2 + 15, flameSize, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    
    // Alien body (green/gray alien with jetpack)
    ctx.fillStyle = "#44aa44";
    ctx.strokeStyle = "#228822";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(drawX, drawY, alienSize / 2 - 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Large head
    ctx.fillStyle = "#66cc66";
    ctx.strokeStyle = "#44aa44";
    ctx.beginPath();
    ctx.arc(drawX, drawY - alienSize / 4, alienSize / 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Large eyes (blinking animation)
    if (eyeBlink > 0) {
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.arc(drawX - alienSize / 6, drawY - alienSize / 3, alienSize / 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(drawX + alienSize / 6, drawY - alienSize / 3, alienSize / 8, 0, Math.PI * 2);
      ctx.fill();
      
      // Eye shine
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(drawX - alienSize / 6 - 2, drawY - alienSize / 3 - 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(drawX + alienSize / 6 - 2, drawY - alienSize / 3 - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Eyes closed (blinking)
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(drawX - alienSize / 6 - alienSize / 8, drawY - alienSize / 3);
      ctx.lineTo(drawX - alienSize / 6 + alienSize / 8, drawY - alienSize / 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(drawX + alienSize / 6 - alienSize / 8, drawY - alienSize / 3);
      ctx.lineTo(drawX + alienSize / 6 + alienSize / 8, drawY - alienSize / 3);
      ctx.stroke();
    }
    
    // Laughing mouth (animated open/close)
    const mouthOpen = laughCycle > 0 ? laughCycle : 0;
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    if (mouthOpen > 0.3) {
      // Open laughing mouth
      ctx.arc(drawX, drawY - alienSize / 8, alienSize / 6 * mouthOpen, 0, Math.PI * 2);
      ctx.fill();
      
      // Teeth
      ctx.fillStyle = "#ffffff";
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(drawX + i * (alienSize / 12), drawY - alienSize / 8, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Closed/smiling mouth
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(drawX, drawY - alienSize / 8, alienSize / 8, 0, Math.PI);
      ctx.stroke();
    }
    
    // Antenna
    ctx.strokeStyle = "#66cc66";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(drawX, drawY - alienSize / 2.5);
    ctx.lineTo(drawX, drawY - alienSize / 1.8);
    ctx.stroke();
    
    // Antenna ball
    ctx.fillStyle = "#ff00ff";
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#ff00ff";
    ctx.beginPath();
    ctx.arc(drawX, drawY - alienSize / 1.8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // Jetpack
    ctx.fillStyle = "#333333";
    ctx.strokeStyle = "#555555";
    ctx.lineWidth = 2;
    ctx.fillRect(drawX - alienSize / 3, drawY + alienSize / 2 - 5, alienSize * 2 / 3, alienSize / 3);
    ctx.strokeRect(drawX - alienSize / 3, drawY + alienSize / 2 - 5, alienSize * 2 / 3, alienSize / 3);
    
    // Jetpack details
    ctx.fillStyle = "#00ff00";
    ctx.beginPath();
    ctx.arc(drawX - alienSize / 6, drawY + alienSize / 2 + 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(drawX + alienSize / 6, drawY + alienSize / 2 + 2, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Arms (waving/laughing gesture)
    const armWave = Math.sin(time / 300) * 0.3;
    ctx.strokeStyle = "#44aa44";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(drawX - alienSize / 2, drawY);
    ctx.lineTo(drawX - alienSize / 2 - 15, drawY + 10 + Math.sin(armWave) * 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(drawX + alienSize / 2, drawY);
    ctx.lineTo(drawX + alienSize / 2 + 15, drawY + 10 + Math.sin(armWave + Math.PI) * 5);
    ctx.stroke();
    
    // "You Can't Win" text above alien
    ctx.save();
    ctx.font = `bold ${this.isMobile ? 16 : 24}px 'Courier New', monospace`;
    ctx.fillStyle = "#ff00ff";
    ctx.textAlign = "center";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ff00ff";
    const haText = "You Can't Win";
    const haOpacity = 0.7 + Math.sin(time / 200) * 0.3;
    ctx.globalAlpha = haOpacity;
    ctx.fillText(haText, alienX, drawY - alienSize / 1.2);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.restore();
    
    ctx.restore();
  }
  
  drawCharacterPreview(x, y, size, characterName, suitColor) {
    const scale = size / 48;
    
    // Body (colored space suit)
    ctx.fillStyle = suitColor;
    ctx.strokeStyle = characterName === "dashdoush" ? "#cccc00" : 
                      characterName === "burgandy" ? "#654321" : 
                      characterName === "shambo" ? "#cc0000" : "#cccccc";
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(x, y, 18 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Helmet visor
    ctx.fillStyle = "rgba(100, 200, 255, 0.6)";
    ctx.beginPath();
    ctx.arc(x, y - 2 * scale, 16 * scale, 0, Math.PI * 2);
    ctx.fill();
    
    // Helmet rim
    ctx.strokeStyle = "#888888";
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.arc(x, y - 2 * scale, 16 * scale, 0, Math.PI * 2);
    ctx.stroke();
    
    // Visor reflection
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.beginPath();
    ctx.ellipse(x - 4 * scale, y - 6 * scale, 6 * scale, 4 * scale, -0.5, 0, Math.PI * 2);
    ctx.fill();
    
    // Backpack
    ctx.fillStyle = "#444444";
    ctx.beginPath();
    ctx.arc(x, y + 12 * scale, 8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#666666";
    ctx.lineWidth = 1 * scale;
    ctx.stroke();
    
    // Backpack details
    ctx.fillStyle = "#00ff00";
    ctx.beginPath();
    ctx.arc(x - 3 * scale, y + 10 * scale, 2 * scale, 0, Math.PI * 2);
    ctx.arc(x + 3 * scale, y + 10 * scale, 2 * scale, 0, Math.PI * 2);
    ctx.fill();
    
    // Arms
    ctx.fillStyle = suitColor;
    ctx.strokeStyle = characterName === "dashdoush" ? "#cccc00" : 
                      characterName === "burgandy" ? "#654321" : 
                      characterName === "shambo" ? "#cc0000" : "#cccccc";
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(x - 14 * scale, y, 6 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 14 * scale, y, 6 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Legs
    ctx.beginPath();
    ctx.arc(x - 6 * scale, y + 18 * scale, 5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 6 * scale, y + 18 * scale, 5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  
  handleCharacterSelection(x, y) {
    if (!this.charSelectionAreas) return false;
    
    for (let area of this.charSelectionAreas) {
      if (x >= area.x && x <= area.x + area.width &&
          y >= area.y && y <= area.y + area.height) {
        this.selectedCharacter = area.character;
        this.characterSelected = true;
        this.charSelectionAreas = null; // Clear selection areas
        return true;
      }
    }
    return false;
  }

  handleClick(x, y) {
    // Handle character selection first
    if (!this.characterSelected) {
      if (this.handleCharacterSelection(x, y)) {
        return;
      }
    }
    
    // Handle game over buttons
    if (this.gameOver && this.gameOverButtons) {
      // Check restart button
      if (x >= this.gameOverButtons.restart.x && x <= this.gameOverButtons.restart.x + this.gameOverButtons.restart.width &&
          y >= this.gameOverButtons.restart.y && y <= this.gameOverButtons.restart.y + this.gameOverButtons.restart.height) {
        this.restart();
        this.gameOverButtons = null; // Clear button areas
        return;
      }
      // Check quit to menu button
      if (x >= this.gameOverButtons.quit.x && x <= this.gameOverButtons.quit.x + this.gameOverButtons.quit.width &&
          y >= this.gameOverButtons.quit.y && y <= this.gameOverButtons.quit.y + this.gameOverButtons.quit.height) {
        this.quitToMenu();
        return;
      }
      return;
    }
    
    if (this.gameOver) return;
    
    // Check if click is on auto-fire button
    const buttonX = canvas.width - 120;
    const buttonY = 20;
    const buttonWidth = 100;
    const buttonHeight = 40;
    
    if (x >= buttonX && x <= buttonX + buttonWidth &&
        y >= buttonY && y <= buttonY + buttonHeight) {
      this.autoFire = !this.autoFire;
      return;
    }
    
    // Otherwise shoot
    this.shoot();
  }
}

// ==================== INITIALIZATION ====================

let game = new Game();

// Handle clicks (including touch)
canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  game.handleClick(e.clientX - rect.left, e.clientY - rect.top);
});

// Handle touch events for mobile
canvas.addEventListener("touchend", (e) => {
  if (game.gameOver) {
    e.preventDefault();
    e.stopPropagation();
    const touch = e.changedTouches[0];
    const rect = canvas.getBoundingClientRect();
    const x = (touch.clientX - rect.left) * (canvas.width / rect.width);
    const y = (touch.clientY - rect.top) * (canvas.height / rect.height);
    game.handleClick(x, y);
  }
}, { passive: false });

// Game loop with delta time
function loop() {
  game.update();
  game.draw();
  requestAnimationFrame(loop);
}

loop();
