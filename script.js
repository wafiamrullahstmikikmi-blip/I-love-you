const canvas = document.getElementById('treeCanvas');
const ctx = canvas.getContext('2d');

let width, height;
let treeGrown = false;

// Resize canvas
function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    // Redraw if needed, but for now we just rely on the main loop or restart
}
window.addEventListener('resize', resize);
resize();

// --- Configuration ---
const config = {
    maxDepth: 11,
    branchAngle: 20, // degrees
    growSpeed: 6, // frames per branch segment
    trunkColor: '#c44918ff', // Dark wood
    heartColors: ['#ff4d4d', '#ff99cc', '#ffcc00', '#ff0048ff', '#ff66b2'], // Red, Pink, Yellow, Orange, Light Pink
};

// --- Classes ---

class Branch {
    constructor(x, y, angle, length, depth) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.length = length;
        this.depth = depth;
        this.currentLength = 0;
        this.done = false;
        this.leftBranch = null;
        this.rightBranch = null;
        this.width = Math.max(1, depth * 0.8);
    }

    update() {
        if (this.currentLength < this.length) {
            this.currentLength += (this.length - this.currentLength) * 0.1;
            if (this.length - this.currentLength < 0.5) {
                this.currentLength = this.length;
            }
        } else if (!this.done && this.depth > 0) {
            this.done = true;
            this.spawnChildren();
            return true; // Just finished growing
        }

        // Return true if this branch itself is still growing or recently finished
        return this.currentLength < this.length;
    }

    spawnChildren() {
        const leftAngle = this.angle - (config.branchAngle + (Math.random() * 10 - 5)) * (Math.PI / 180);
        const rightAngle = this.angle + (config.branchAngle + (Math.random() * 10 - 5)) * (Math.PI / 180);
        const newLength = this.length * 0.75 + (Math.random() * 5); // Slight random length

        const endX = this.x + Math.sin(this.angle) * this.length;
        const endY = this.y - Math.cos(this.angle) * this.length;

        this.leftBranch = new Branch(endX, endY, leftAngle, newLength, this.depth - 1);
        this.rightBranch = new Branch(endX, endY, rightAngle, newLength, this.depth - 1);

        branches.push(this.leftBranch);
        branches.push(this.rightBranch);

        // Chance to spawn a leaf at the split
        // Modified to fill all branches as requested
        if (this.depth < config.maxDepth - 2) {
            spawnLeaf(endX, endY);
            // Add extra density: chance to spawn a second leaf nearby
            if (Math.random() < 0.7) {
                spawnLeaf(endX + (Math.random() * 10 - 5), endY + (Math.random() * 10 - 5));
            }
        }
    }

    draw() {
        const endX = this.x + Math.sin(this.angle) * this.currentLength;
        const endY = this.y - Math.cos(this.angle) * this.currentLength;

        ctx.strokeStyle = config.trunkColor;
        ctx.lineWidth = this.width;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();
    }
}

class Heart {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 0;
        this.targetSize = Math.random() * 10 + 8; // Random size 8-18
        this.color = config.heartColors[Math.floor(Math.random() * config.heartColors.length)];
        this.glow = Math.random() * 20;
        this.growSpeed = 0.2 + Math.random() * 0.2;
        this.tick = Math.random() * 100;
    }

    update() {
        if (this.size < this.targetSize) {
            this.size += this.growSpeed;
        }
        this.tick += 0.05;
    }

    draw() {
        // Pulse effect
        const currentSize = this.size + Math.sin(this.tick) * 1.5;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.shadowBlur = 10 + Math.sin(this.tick) * 5; // Glowing effect
        ctx.shadowColor = this.color;

        ctx.fillStyle = this.color;

        // Draw Heart Shape
        ctx.beginPath();
        // SVG-like path for heart
        // Top left curve
        ctx.moveTo(0, 0);

        const r = currentSize / 2;

        // Formula for heart shape
        // We'll use a simpler bezier curve approach relative to r
        // Starting from bottom point
        // Actually let's use the parametric equation or composite standard shapes
        // Easier: two circles and a triangle approach or just bezier

        // Bezier method:
        // M 0, -r*0.5
        // C -r, -r*1.5, -r*2, r*0.5, 0, r*1.5
        // C r*2, r*0.5, r, -r*1.5, 0, -r*0.5

        // Let's adjust for correct orientation (canvas Y is down)
        // We want the tip at (0, 0) and the lobes up? Or center at (0,0)
        // Let's center at (0,0) roughly

        const topH = -r;
        const bottomH = r;

        // Custom path
        ctx.beginPath();
        ctx.moveTo(0, r * 0.6); // Bottom tip
        ctx.bezierCurveTo(-r * 1.5, -r * 0.5, -r * 1.5, -r * 1.5, 0, -r * 0.8); // Left side
        ctx.bezierCurveTo(r * 1.5, -r * 1.5, r * 1.5, -r * 0.5, 0, r * 0.6); // Right side

        ctx.fill();
        ctx.restore();
    }
}

// --- State ---
const branches = [];
const leaves = []; // Hearts
let animFrame;
let treeStarted = false;

function init() {
    // Start tree from bottom center
    // Adjust Y to start lower on screen
    const startX = width / 2;
    const startY = height;

    // Initial branch (Trunk)
    const root = new Branch(startX, startY, 0, 120, config.maxDepth);
    branches.push(root);

    loop();
}

function spawnLeaf(x, y) {
    leaves.push(new Heart(x, y));
}

function loop() {
    ctx.clearRect(0, 0, width, height);

    // Filter Logic for efficiency? 
    // Actually just redraw everything for smooth animation

    // Update and Draw Branches
    // We only need to process active branches for update, but draw all?
    // Canvas persistence is an option, but for dynamic glowing leaves we need to redraw
    // To optimize: maybe cache the tree trunk?
    // For now, simple redraw loop is fine for modern devices

    let stillGrowing = false;

    branches.forEach(branch => {
        const growing = branch.update();
        if (growing) stillGrowing = true;
        branch.draw();
    });

    // Update and Draw Leaves
    leaves.forEach(leaf => {
        leaf.update();
        leaf.draw();
    });

    if (!stillGrowing && !treeGrown && branches.length > 50) { // arbitrary length check
        treeGrown = true;
        startTextReveal();
    }

    animFrame = requestAnimationFrame(loop);
}

// --- Text Reveal Logic ---
function startTextReveal() {
    console.log("Tree bloomed. Showing text...");
    const title = document.querySelector('.title');
    const lines = document.querySelectorAll('.message-line');
    const highlight = document.querySelector('.highlight-line');

    let delay = 500;

    // Reveal Title
    setTimeout(() => {
        title.style.opacity = '1';
        title.style.transform = 'translateY(0)';
    }, delay);

    delay += 2000;

    // Reveal Lines
    lines.forEach((line, index) => {
        setTimeout(() => {
            line.style.opacity = '1';
            line.style.transform = 'translateY(0)';
        }, delay + (index * 2500)); // Slow pace
    });

    // Reveal Highlight
    setTimeout(() => {
        highlight.style.opacity = '1';
        highlight.style.transform = 'translateY(0)';
    }, delay + (lines.length * 2500) + 1000);
}

// Start everything
init();

// Additional polish: Handle mobile orientation changes properly
window.addEventListener('resize', () => {
    // Ideally reset or adjust, but for now simple resize is ok
    // If we clear, we lose the tree. 
    // Maybe better to just prevent resizing from clearing or accept it.
});
