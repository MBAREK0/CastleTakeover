class CastleTakeoverGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.currentPlayer = 'blue';
        this.selectedPiece = null;
        this.validMoves = [];
        this.gameOver = false;
        
        // Celebration animation properties
        this.confetti = [];
        this.celebrationFrame = 0;
        this.animationId = null;
        this.winner = null;
        
        // Define the 12 nodes with their positions
        // Two squares connected only by middle vertical line
        this.nodes = [
            // Top square - upper row (Red's starting positions)
            { id: 0, x: 150, y: 100, row: 'top', col: 'left' },
            { id: 1, x: 300, y: 100, row: 'top', col: 'center' },
            { id: 2, x: 450, y: 100, row: 'top', col: 'right' },
            
            // Top square - lower row
            { id: 3, x: 150, y: 250, row: 'upper-mid', col: 'left' },
            { id: 4, x: 300, y: 250, row: 'upper-mid', col: 'center' },
            { id: 5, x: 450, y: 250, row: 'upper-mid', col: 'right' },
            
            // Bottom square - upper row
            { id: 6, x: 150, y: 450, row: 'lower-mid', col: 'left' },
            { id: 7, x: 300, y: 450, row: 'lower-mid', col: 'center' },
            { id: 8, x: 450, y: 450, row: 'lower-mid', col: 'right' },
            
            // Bottom square - lower row (Blue's starting positions)
            { id: 9, x: 150, y: 600, row: 'bottom', col: 'left' },
            { id: 10, x: 300, y: 600, row: 'bottom', col: 'center' },
            { id: 11, x: 450, y: 600, row: 'bottom', col: 'right' }
        ];
        
        // Define connections between nodes 
        // Horizontal and vertical movement only (no diagonals within squares)
        // TWO SQUARES connected by THREE BRIDGES (left, middle, right)
        this.connections = [];
        
        // Helper function to add bidirectional connection
        const addConnection = (a, b) => {
            this.connections.push([a, b]);
        };
        
        // TOP SQUARE (nodes 0-5) - arranged as:
        // 0 - 1 - 2
        // 3 - 4 - 5
        
        // Horizontal connections
        addConnection(0, 1);
        addConnection(1, 2);
        addConnection(3, 4);
        addConnection(4, 5);
        
        // Vertical connections
        addConnection(0, 3);
        addConnection(1, 4);
        addConnection(2, 5);
        
        // NO DIAGONAL CONNECTIONS IN TOP SQUARE
        
        // THREE BRIDGE CONNECTIONS between squares
        addConnection(3, 6);  // LEFT BRIDGE
        addConnection(4, 7);  // MIDDLE BRIDGE
        addConnection(5, 8);  // RIGHT BRIDGE
        
        // BOTTOM SQUARE (nodes 6-11) - arranged as:
        // 6 - 7 - 8
        // 9 - 10 - 11
        
        // Horizontal connections
        addConnection(6, 7);
        addConnection(7, 8);
        addConnection(9, 10);
        addConnection(10, 11);
        
        // Vertical connections
        addConnection(6, 9);
        addConnection(7, 10);
        addConnection(8, 11);
        
        // NO DIAGONAL CONNECTIONS IN BOTTOM SQUARE
        
        // Initialize pieces
        this.pieces = {
            red: [
                { nodeId: 0, color: 'red' },
                { nodeId: 1, color: 'red' },
                { nodeId: 2, color: 'red' }
            ],
            blue: [
                { nodeId: 9, color: 'blue' },
                { nodeId: 10, color: 'blue' },
                { nodeId: 11, color: 'blue' }
            ]
        };
        
        // Red's goal nodes (Blue's starting positions)
        this.redGoals = [9, 10, 11];
        
        // Blue's goal nodes (Red's starting positions)
        this.blueGoals = [0, 1, 2];
        
        this.init();
    }
    
    init() {
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        document.getElementById('resetBtn').addEventListener('click', () => this.reset());
        this.updateTurnIndicator();
        this.draw();
    }
    
    handleClick(event) {
        if (this.gameOver) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const canvasX = x * scaleX;
        const canvasY = y * scaleY;
        
        // Find clicked node
        const clickedNode = this.getNodeAt(canvasX, canvasY);
        
        if (!clickedNode) return;
        
        // Check if it's a valid move
        if (this.selectedPiece && this.validMoves.includes(clickedNode.id)) {
            this.movePiece(this.selectedPiece, clickedNode.id);
            this.selectedPiece = null;
            this.validMoves = [];
            this.checkWinCondition();
            if (!this.gameOver) {
                this.switchTurn();
            }
        } else {
            // Try to select a piece
            const piece = this.getPieceAt(clickedNode.id);
            if (piece && piece.color === this.currentPlayer) {
                this.selectedPiece = piece;
                this.validMoves = this.getValidMoves(piece);
            } else {
                this.selectedPiece = null;
                this.validMoves = [];
            }
        }
        
        this.draw();
    }
    
    getNodeAt(x, y) {
        const radius = 25;
        for (const node of this.nodes) {
            const dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2);
            if (dist <= radius) {
                return node;
            }
        }
        return null;
    }
    
    getPieceAt(nodeId) {
        for (const piece of [...this.pieces.red, ...this.pieces.blue]) {
            if (piece.nodeId === nodeId) {
                return piece;
            }
        }
        return null;
    }
    
    getValidMoves(piece) {
        const validMoves = [];
        const currentNode = piece.nodeId;
        
        // Find all connected nodes
        for (const connection of this.connections) {
            let targetNode = null;
            if (connection[0] === currentNode) {
                targetNode = connection[1];
            } else if (connection[1] === currentNode) {
                targetNode = connection[0];
            }
            
            if (targetNode !== null) {
                // Check if target node is empty (no piece there)
                const occupyingPiece = this.getPieceAt(targetNode);
                if (!occupyingPiece) {
                    validMoves.push(targetNode);
                }
                // Pieces cannot move to occupied nodes (by either color)
            }
        }
        
        return validMoves;
    }
    
    movePiece(piece, targetNodeId) {
        piece.nodeId = targetNodeId;
        
        // Show move feedback
        const status = document.getElementById('gameStatus');
        status.className = 'status info';
        status.textContent = `${piece.color.charAt(0).toUpperCase() + piece.color.slice(1)} moved!`;
        setTimeout(() => {
            if (!this.gameOver) {
                status.textContent = '';
                status.className = 'status';
            }
        }, 1500);
    }
    
    switchTurn() {
        this.currentPlayer = this.currentPlayer === 'blue' ? 'red' : 'blue';
        this.updateTurnIndicator();
    }
    
    updateTurnIndicator() {
        const indicator = document.getElementById('currentPlayer');
        indicator.textContent = this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1);
        indicator.className = this.currentPlayer;
    }
    
    checkWinCondition() {
        // Check if blue has all pieces in red's starting positions (top row)
        const blueInGoal = this.pieces.blue.filter(p => this.blueGoals.includes(p.nodeId));
        if (blueInGoal.length === 3) {
            this.endGame('Blue');
            return;
        }
        
        // Check if red has all pieces in blue's starting positions (bottom row)
        const redInGoal = this.pieces.red.filter(p => this.redGoals.includes(p.nodeId));
        if (redInGoal.length === 3) {
            this.endGame('Red');
            return;
        }
    }
    
    endGame(winner) {
        this.gameOver = true;
        this.winner = winner;
        const status = document.getElementById('gameStatus');
        status.className = 'status winner';
        status.textContent = `🎉 ${winner} Wins! All pieces reached the goal! 🎉`;
        
        // Start celebration animation
        this.startCelebration();
    }
    
    startCelebration() {
        // Add celebration class to body for CSS effects
        document.body.classList.add('celebrating');
        
        // Create confetti particles
        this.confetti = [];
        const colors = this.winner.toLowerCase() === 'blue' 
            ? ['#4169E1', '#6B9FFF', '#1E90FF', '#87CEEB', '#B0E0E6']
            : ['#DC143C', '#FF6B6B', '#FF69B4', '#FFB6C1', '#FFA07A'];
        
        // Create more confetti for bigger celebration
        for (let i = 0; i < 150; i++) {
            this.confetti.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height - this.canvas.height,
                vx: (Math.random() - 0.5) * 6,
                vy: Math.random() * 3 + 1,
                size: Math.random() * 8 + 4,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: Math.random() * 360,
                rotationSpeed: (Math.random() - 0.5) * 15,
                shape: Math.random() > 0.5 ? 'square' : 'circle'
            });
        }
        
        // Create firework burst effect
        this.createFireworks();
        
        // Start animation loop
        this.celebrationFrame = 0;
        this.animateCelebration();
    }
    
    createFireworks() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const colors = ['#FFD700', '#FF69B4', '#00CED1', '#32CD32', '#FF6347'];
        
        for (let i = 0; i < 50; i++) {
            const angle = (Math.PI * 2 * i) / 50;
            const velocity = 5 + Math.random() * 5;
            this.confetti.push({
                x: centerX,
                y: centerY,
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity,
                size: Math.random() * 6 + 2,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: 0,
                rotationSpeed: Math.random() * 20,
                shape: 'star',
                life: 1
            });
        }
    }
    
    animateCelebration() {
        if (!this.gameOver) return;
        
        this.celebrationFrame++;
        
        // Regular game draw
        this.draw();
        
        // Draw celebration overlay
        this.drawCelebration();
        
        // Continue animation
        this.animationId = requestAnimationFrame(() => this.animateCelebration());
    }
    
    drawCelebration() {
        // Update and draw confetti
        for (let i = this.confetti.length - 1; i >= 0; i--) {
            const particle = this.confetti[i];
            
            // Update position
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += 0.15; // gravity
            particle.rotation += particle.rotationSpeed;
            
            // Update life for firework particles
            if (particle.life !== undefined) {
                particle.life -= 0.02;
                if (particle.life <= 0) {
                    this.confetti.splice(i, 1);
                    continue;
                }
            }
            
            // Remove if off screen
            if (particle.y > this.canvas.height + 20) {
                this.confetti.splice(i, 1);
                // Add new confetti from top
                if (this.celebrationFrame < 300) {
                    const colors = this.winner.toLowerCase() === 'blue' 
                        ? ['#4169E1', '#6B9FFF', '#1E90FF', '#87CEEB', '#B0E0E6']
                        : ['#DC143C', '#FF6B6B', '#FF69B4', '#FFB6C1', '#FFA07A'];
                    this.confetti.push({
                        x: Math.random() * this.canvas.width,
                        y: -20,
                        vx: (Math.random() - 0.5) * 4,
                        vy: Math.random() * 3 + 2,
                        size: Math.random() * 8 + 4,
                        color: colors[Math.floor(Math.random() * colors.length)],
                        rotation: Math.random() * 360,
                        rotationSpeed: (Math.random() - 0.5) * 10,
                        shape: Math.random() > 0.5 ? 'square' : 'circle'
                    });
                }
                continue;
            }
            
            // Draw confetti with different shapes
            this.ctx.save();
            this.ctx.translate(particle.x, particle.y);
            this.ctx.rotate(particle.rotation * Math.PI / 180);
            
            // Apply fade for particles with life
            if (particle.life !== undefined) {
                this.ctx.globalAlpha = particle.life;
            }
            
            this.ctx.fillStyle = particle.color;
            
            if (particle.shape === 'circle') {
                this.ctx.beginPath();
                this.ctx.arc(0, 0, particle.size/2, 0, Math.PI * 2);
                this.ctx.fill();
            } else if (particle.shape === 'star') {
                this.drawStar(0, 0, particle.size/2, particle.size/4, 5);
            } else {
                this.ctx.fillRect(-particle.size/2, -particle.size/2, particle.size, particle.size);
            }
            
            this.ctx.restore();
        }
        
        // Draw animated winner text with enhanced effects
        const pulse = Math.sin(this.celebrationFrame * 0.1) * 0.2 + 1;
        const glow = Math.abs(Math.sin(this.celebrationFrame * 0.05)) * 30;
        const rotation = Math.sin(this.celebrationFrame * 0.02) * 5;
        
        this.ctx.save();
        this.ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.rotate(rotation * Math.PI / 180);
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        // Draw multiple glow layers
        for (let i = 3; i > 0; i--) {
            this.ctx.shadowColor = this.winner.toLowerCase() === 'blue' ? '#4169E1' : '#DC143C';
            this.ctx.shadowBlur = glow * i;
            this.ctx.globalAlpha = 0.3;
            this.ctx.font = `${60 * pulse}px Arial`;
            this.ctx.fillStyle = '#FFD700';
            this.ctx.fillText('🏆', 0, -50);
        }
        
        this.ctx.globalAlpha = 1;
        
        // Draw trophy
        this.ctx.font = `${60 * pulse}px Arial`;
        this.ctx.fillStyle = '#FFD700';
        this.ctx.shadowBlur = glow + 10;
        this.ctx.fillText('🏆', 0, -50);
        
        // Draw winner text with outline
        this.ctx.font = `bold ${36 * pulse}px Arial`;
        this.ctx.fillStyle = this.winner.toLowerCase() === 'blue' ? '#4169E1' : '#DC143C';
        this.ctx.strokeStyle = 'white';
        this.ctx.lineWidth = 6;
        this.ctx.strokeText(`${this.winner.toUpperCase()} WINS!`, 0, 20);
        this.ctx.fillText(`${this.winner.toUpperCase()} WINS!`, 0, 20);
        
        // Draw "VICTORY!" text
        this.ctx.font = `bold ${24 * pulse}px Arial`;
        this.ctx.fillStyle = '#FFD700';
        this.ctx.strokeStyle = '#FF6347';
        this.ctx.lineWidth = 3;
        this.ctx.strokeText('VICTORY!', 0, 70);
        this.ctx.fillText('VICTORY!', 0, 70);
        
        this.ctx.restore();
        
        // Draw rotating emoji circle
        const emojiCircle = ['👏', '🎉', '🎊', '✨', '🌟', '🎯', '💫', '🏅', '🥳', '🙌', '🎈', '🎆'];
        for (let i = 0; i < emojiCircle.length; i++) {
            const angle = (i / emojiCircle.length) * Math.PI * 2 + this.celebrationFrame * 0.03;
            const radius = 140 + Math.sin(this.celebrationFrame * 0.05 + i) * 30;
            const x = this.canvas.width / 2 + Math.cos(angle) * radius;
            const y = this.canvas.height / 2 + Math.sin(angle) * radius;
            const size = 25 + Math.sin(this.celebrationFrame * 0.1 + i) * 10;
            
            this.ctx.font = `${size}px Arial`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(emojiCircle[i], x, y);
        }
        
        // Add periodic fireworks
        if (this.celebrationFrame % 60 === 0 && this.celebrationFrame < 300) {
            this.createFireworks();
        }
    }
    
    drawStar(cx, cy, outerRadius, innerRadius, points) {
        this.ctx.beginPath();
        for (let i = 0; i < points * 2; i++) {
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            const angle = (i * Math.PI) / points;
            const x = cx + Math.cos(angle) * radius;
            const y = cy + Math.sin(angle) * radius;
            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
        }
        this.ctx.closePath();
        this.ctx.fill();
    }
    
    reset() {
        // Stop celebration animation if running
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
        // Remove celebrating class from body
        document.body.classList.remove('celebrating');
        
        // Reset pieces to starting positions
        this.pieces.red[0].nodeId = 0;
        this.pieces.red[1].nodeId = 1;
        this.pieces.red[2].nodeId = 2;
        
        this.pieces.blue[0].nodeId = 9;
        this.pieces.blue[1].nodeId = 10;
        this.pieces.blue[2].nodeId = 11;
        
        this.currentPlayer = 'blue';
        this.selectedPiece = null;
        this.validMoves = [];
        this.gameOver = false;
        this.confetti = [];
        this.celebrationFrame = 0;
        this.winner = null;
        
        const status = document.getElementById('gameStatus');
        status.className = 'status';
        status.textContent = '';
        
        this.updateTurnIndicator();
        this.draw();
    }
    
    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw square backgrounds first to show the two separate regions
        this.drawSquareIndicators();
        
        // Draw connections (including diagonals for king-like movement)
        for (const connection of this.connections) {
            const node1 = this.nodes[connection[0]];
            const node2 = this.nodes[connection[1]];
            
            this.ctx.beginPath();
            this.ctx.moveTo(node1.x, node1.y);
            this.ctx.lineTo(node2.x, node2.y);
            
            // Make the three bridge connections distinctive
            if ((connection[0] === 3 && connection[1] === 6) || 
                (connection[0] === 4 && connection[1] === 7) ||
                (connection[0] === 5 && connection[1] === 8)) {
                // Bridge connections - make them stand out
                this.ctx.strokeStyle = '#9932CC';
                this.ctx.lineWidth = 4;
                this.ctx.setLineDash([8, 4]);
            } else {
                // Regular connections within squares
                this.ctx.strokeStyle = '#555';
                this.ctx.lineWidth = 2;
                this.ctx.setLineDash([]);
            }
            this.ctx.stroke();
        }
        
        // Draw nodes
        for (const node of this.nodes) {
            this.ctx.beginPath();
            this.ctx.arc(node.x, node.y, 20, 0, Math.PI * 2);
            
            // Highlight valid moves
            if (this.validMoves.includes(node.id)) {
                this.ctx.fillStyle = '#90EE90';
                this.ctx.fill();
                this.ctx.strokeStyle = '#228B22';
                this.ctx.lineWidth = 3;
                this.ctx.stroke();
            } else {
                this.ctx.fillStyle = '#f0f0f0';
                this.ctx.fill();
                this.ctx.strokeStyle = '#666';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
            }
        }
        
        // Draw goal indicators
        this.drawGoalIndicators();
        
        // Draw pieces
        for (const piece of [...this.pieces.red, ...this.pieces.blue]) {
            const node = this.nodes[piece.nodeId];
            
            // Draw piece shadow for depth
            this.ctx.beginPath();
            this.ctx.arc(node.x + 2, node.y + 2, 18, 0, Math.PI * 2);
            this.ctx.fillStyle = 'rgba(0,0,0,0.2)';
            this.ctx.fill();
            
            // Draw the piece
            this.ctx.beginPath();
            this.ctx.arc(node.x, node.y, 18, 0, Math.PI * 2);
            
            if (piece === this.selectedPiece) {
                // Highlight selected piece with animation effect
                this.ctx.fillStyle = piece.color === 'red' ? '#FF6B6B' : '#6B9FFF';
                this.ctx.fill();
                this.ctx.strokeStyle = '#FFD700';
                this.ctx.lineWidth = 4;
                this.ctx.stroke();
            } else {
                this.ctx.fillStyle = piece.color === 'red' ? '#DC143C' : '#4169E1';
                this.ctx.fill();
                this.ctx.strokeStyle = piece.color === 'red' ? '#8B0000' : '#00008B';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
            }
        }
    }
    
    drawGoalIndicators() {
        // Draw subtle goal zone indicators
        this.ctx.save();
        
        // Red's goal (bottom row)
        this.ctx.strokeStyle = '#DC143C';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        this.ctx.globalAlpha = 0.3;
        
        this.ctx.strokeRect(120, 570, 360, 60);
        
        // Blue's goal (top row)
        this.ctx.strokeStyle = '#4169E1';
        this.ctx.strokeRect(120, 70, 360, 60);
        
        this.ctx.restore();
        
        // Add text labels
        this.ctx.fillStyle = '#DC143C';
        this.ctx.font = 'bold 14px Arial';
        this.ctx.globalAlpha = 0.5;
        this.ctx.fillText('Red Goal', 270, 625);
        
        this.ctx.fillStyle = '#4169E1';
        this.ctx.fillText('Blue Goal', 265, 90);
        
        this.ctx.globalAlpha = 1;
    }
    
    drawSquareIndicators() {
        // Draw subtle indicators showing the two separate squares
        this.ctx.save();
        
        // Top square background
        this.ctx.globalAlpha = 0.08;
        this.ctx.fillStyle = '#4169E1';
        this.ctx.fillRect(120, 70, 360, 210);
        
        // Bottom square background  
        this.ctx.fillStyle = '#DC143C';
        this.ctx.fillRect(120, 420, 360, 210);
        
        // Draw "BRIDGES" label between the squares
        this.ctx.globalAlpha = 0.6;
        this.ctx.fillStyle = '#9932CC';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('3 BRIDGES', 300, 350);
        
        this.ctx.restore();
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new CastleTakeoverGame();
});
