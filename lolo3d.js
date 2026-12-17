import * as THREE from 'https://esm.sh/three@0.170.0';
import { RoomEnvironment } from 'https://esm.sh/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';

(function initLolo3D() {
    const container = document.getElementById('ai-pet-container');
    if (!container) return;

    // Clear legacy Lottie element if present
    container.innerHTML = '';

    const SIZE = 148;
    const canvas = document.createElement('canvas');
    canvas.className = 'lolo-3d-canvas';
    canvas.setAttribute('aria-label', 'Lolo AI Assistant');
    container.appendChild(canvas);

    // Renderer
    const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(SIZE, SIZE, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0, 5.2);

    // Studio Chrome Environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    // Warm gold + cool sky rim lights to replicate liquid silver chrome reflections
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(-2.5, 3.5, 4);
    scene.add(keyLight);

    const warmRim = new THREE.DirectionalLight(0xffcf87, 2.4);
    warmRim.position.set(3.2, -2.2, 2.0);
    scene.add(warmRim);

    const coolRim = new THREE.DirectionalLight(0x9ecbff, 1.8);
    coolRim.position.set(-3.2, 1.8, -1.5);
    scene.add(coolRim);

    // Root group for floating + cursor tracking
    const botGroup = new THREE.Group();
    scene.add(botGroup);

    // 1. Puffy Rounded 5-Point Star Shape
    function createRoundedStarShape(outerR = 1.12, innerR = 0.64, points = 5) {
        const shape = new THREE.Shape();
        const step = (Math.PI * 2) / points;
        const startAngle = Math.PI / 2; // Top point straight up

        const vertices = [];
        for (let i = 0; i < points; i++) {
            const outerAngle = startAngle + i * step;
            const innerAngle = outerAngle + step / 2;
            vertices.push({
                x: Math.cos(outerAngle) * outerR,
                y: Math.sin(outerAngle) * outerR,
                type: 'outer'
            });
            vertices.push({
                x: Math.cos(innerAngle) * innerR,
                y: Math.sin(innerAngle) * innerR,
                type: 'inner'
            });
        }

        // Smooth quadratic curves through midpoints for a pillowy, organic star silhouette
        const n = vertices.length;
        const mid0 = {
            x: (vertices[n - 1].x + vertices[0].x) * 0.5,
            y: (vertices[n - 1].y + vertices[0].y) * 0.5
        };
        shape.moveTo(mid0.x, mid0.y);

        for (let i = 0; i < n; i++) {
            const curr = vertices[i];
            const next = vertices[(i + 1) % n];
            const mid = {
                x: (curr.x + next.x) * 0.5,
                y: (curr.y + next.y) * 0.5
            };
            shape.quadraticCurveTo(curr.x, curr.y, mid.x, mid.y);
        }

        return shape;
    }

    const starShape = createRoundedStarShape(1.16, 0.68, 5);
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.24,
        bevelSize: 0.19,
        bevelOffset: 0,
        bevelSegments: 24,
        curveSegments: 32
    });
    starGeo.center();

    const chromeMat = new THREE.MeshPhysicalMaterial({
        color: 0xeef3f8,
        metalness: 1.0,
        roughness: 0.055,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.75
    });

    const starMesh = new THREE.Mesh(starGeo, chromeMat);
    botGroup.add(starMesh);

    // 2. Thin Silver Chrome Bezel Ring
    const bezelGeo = new THREE.TorusGeometry(0.49, 0.032, 24, 64);
    const bezelMesh = new THREE.Mesh(bezelGeo, chromeMat);
    bezelMesh.position.set(0, -0.02, 0.31);
    botGroup.add(bezelMesh);

    // 3. Obsidian Black Circular Face with Animated Orange LED Eyes
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 512;
    faceCanvas.height = 512;
    const fctx = faceCanvas.getContext('2d');

    const faceTexture = new THREE.CanvasTexture(faceCanvas);
    faceTexture.colorSpace = THREE.SRGBColorSpace;
    faceTexture.anisotropy = 4;

    const faceGeo = new THREE.CircleGeometry(0.475, 64);
    const faceMat = new THREE.MeshBasicMaterial({ map: faceTexture });
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.set(0, -0.02, 0.315);
    botGroup.add(faceMesh);

    // 4. Glossy Glass Dome Sheen over the Obsidian Face
    const glassGeo = new THREE.SphereGeometry(0.475, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.35);
    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x05070b,
        transparent: true,
        opacity: 0.16,
        metalness: 0.05,
        roughness: 0.03,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        envMapIntensity: 1.8
    });
    const glassDome = new THREE.Mesh(glassGeo, glassMat);
    glassDome.rotation.x = Math.PI / 2;
    glassDome.scale.set(1, 0.35, 1);
    glassDome.position.set(0, -0.02, 0.305);
    botGroup.add(glassDome);

    // Facial Expression State
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentLookX = 0;
    let currentLookY = 0;
    let isHovered = false;
    let blinkAmount = 0; // 0 = open, 1 = closed
    let nextBlinkTime = performance.now() + 2600;
    let blinkState = 'open'; // 'open' | 'closing' | 'opening'

    function drawFace(lookX, lookY, blink, hovered) {
        const w = faceCanvas.width;
        const h = faceCanvas.height;
        const cx = w / 2;
        const cy = h / 2;

        // Deep obsidian black screen
        const bgGrad = fctx.createRadialGradient(cx, cy - 40, 20, cx, cy, w * 0.52);
        bgGrad.addColorStop(0, '#121418');
        bgGrad.addColorStop(0.7, '#060709');
        bgGrad.addColorStop(1, '#020203');
        fctx.fillStyle = bgGrad;
        fctx.fillRect(0, 0, w, h);

        // Subtle curved glass reflection highlight on top-left
        fctx.save();
        fctx.beginPath();
        fctx.ellipse(cx - 105, cy - 125, 58, 22, -0.55, 0, Math.PI * 2);
        fctx.fillStyle = 'rgba(205, 225, 255, 0.14)';
        fctx.fill();
        fctx.restore();

        // Eye & mouth offset from cursor tracking
        const ox = lookX * 26;
        const oy = -lookY * 18;
        const eyeScaleY = Math.max(0.08, 1 - blink * 0.92);
        const eyeScaleHover = hovered ? 1.08 : 1.0;

        // Draw happy arched orange LED eyes (matching reference image)
        const eyeY = cy - 18 + oy;
        const eyeOffsetX = 96;

        [-1, 1].forEach((side) => {
            const ex = cx + side * eyeOffsetX + ox;
            fctx.save();
            fctx.translate(ex, eyeY);
            fctx.scale(eyeScaleHover, eyeScaleY * eyeScaleHover);

            // Outer LED glow
            fctx.shadowColor = '#ff7b00';
            fctx.shadowBlur = hovered ? 30 : 22;

            const grad = fctx.createLinearGradient(0, -52, 0, 36);
            grad.addColorStop(0, '#ffcc33');
            grad.addColorStop(0.5, '#ff8800');
            grad.addColorStop(1, '#ff5500');

            // Thick crescent / arch eye shape
            fctx.beginPath();
            fctx.arc(0, 12, 54, Math.PI * 1.06, Math.PI * 1.94, false);
            fctx.arc(0, 26, 28, Math.PI * 1.92, Math.PI * 1.08, true);
            fctx.closePath();
            fctx.fillStyle = grad;
            fctx.fill();

            // Crisp bright inner highlight dot on arch
            if (eyeScaleY > 0.4) {
                fctx.shadowBlur = 0;
                fctx.beginPath();
                fctx.ellipse(-18, -22, 11, 5, -0.5, 0, Math.PI * 2);
                fctx.fillStyle = 'rgba(255, 245, 200, 0.72)';
                fctx.fill();
            }
            fctx.restore();
        });

        // Cute glowing orange smile
        fctx.save();
        fctx.translate(cx + ox * 0.85, cy + 72 + oy * 0.85);
        fctx.shadowColor = '#ff6a00';
        fctx.shadowBlur = hovered ? 22 : 16;

        const mouthGrad = fctx.createLinearGradient(0, -10, 0, 34);
        mouthGrad.addColorStop(0, '#ff9900');
        mouthGrad.addColorStop(1, '#ff4d00');

        fctx.beginPath();
        fctx.moveTo(-42, -4);
        fctx.quadraticCurveTo(0, -10, 42, -4);
        fctx.quadraticCurveTo(44, 34, 0, 36);
        fctx.quadraticCurveTo(-44, 34, -42, -4);
        fctx.closePath();
        fctx.fillStyle = mouthGrad;
        fctx.fill();
        fctx.restore();

        faceTexture.needsUpdate = true;
    }

    // Cursor tracking across entire window
    window.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const dx = (e.clientX - centerX) / (window.innerWidth * 0.5);
        const dy = (e.clientY - centerY) / (window.innerHeight * 0.5);
        targetMouseX = Math.max(-1, Math.min(1, dx));
        targetMouseY = Math.max(-1, Math.min(1, -dy));
    }, { passive: true });

    container.addEventListener('mouseenter', () => { isHovered = true; });
    container.addEventListener('mouseleave', () => { isHovered = false; });

    // Animation loop
    let lastTime = performance.now();
    function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const t = now * 0.001;

        // Smooth cursor tracking
        currentLookX += (targetMouseX - currentLookX) * Math.min(1, dt * 8);
        currentLookY += (targetMouseY - currentLookY) * Math.min(1, dt * 8);

        // Smooth floating & gentle 3D tilt toward cursor
        botGroup.position.y = Math.sin(t * 2.1) * 0.09;
        botGroup.rotation.y = currentLookX * 0.34 + Math.sin(t * 1.1) * 0.04;
        botGroup.rotation.x = -currentLookY * 0.24 + Math.cos(t * 1.4) * 0.03;
        botGroup.rotation.z = Math.sin(t * 0.9) * 0.03;

        const targetScale = isHovered ? 1.07 : 1.0;
        botGroup.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, dt * 10));

        // Blinking state machine
        if (blinkState === 'open' && now >= nextBlinkTime) {
            blinkState = 'closing';
        } else if (blinkState === 'closing') {
            blinkAmount += dt * 11;
            if (blinkAmount >= 1) {
                blinkAmount = 1;
                blinkState = 'opening';
            }
        } else if (blinkState === 'opening') {
            blinkAmount -= dt * 9;
            if (blinkAmount <= 0) {
                blinkAmount = 0;
                blinkState = 'open';
                nextBlinkTime = now + 2600 + Math.random() * 2400;
            }
        }

        drawFace(currentLookX, currentLookY, blinkAmount, isHovered);
        renderer.render(scene, camera);
    }

    drawFace(0, 0, 0, false);
    requestAnimationFrame(animate);
})();
