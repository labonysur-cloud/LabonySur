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
    starGeo.computeBoundingBox();
    const frontZ = starGeo.boundingBox.max.z;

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
    const bezelGeo = new THREE.TorusGeometry(0.49, 0.034, 24, 64);
    const bezelMesh = new THREE.Mesh(bezelGeo, chromeMat);
    bezelMesh.position.set(0, -0.02, frontZ + 0.006);
    botGroup.add(bezelMesh);

    // 3. Obsidian Black Circular Face with Animated Orange LED Eyes
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 512;
    faceCanvas.height = 512;
    const fctx = faceCanvas.getContext('2d');

    const faceTexture = new THREE.CanvasTexture(faceCanvas);
    faceTexture.colorSpace = THREE.SRGBColorSpace;
    faceTexture.anisotropy = 4;

    const faceGeo = new THREE.CircleGeometry(0.48, 64);
    const faceMat = new THREE.MeshBasicMaterial({
        map: faceTexture,
        toneMapped: false
    });
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.set(0, -0.02, frontZ + 0.008);
    botGroup.add(faceMesh);

    // 4. Glossy Glass Dome Sheen over the Obsidian Face
    const glassGeo = new THREE.SphereGeometry(0.475, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.35);
    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x05070b,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        metalness: 0.05,
        roughness: 0.03,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        envMapIntensity: 1.6
    });
    const glassDome = new THREE.Mesh(glassGeo, glassMat);
    glassDome.rotation.x = Math.PI / 2;
    glassDome.scale.set(1, 0.25, 1);
    glassDome.position.set(0, -0.02, frontZ + 0.01);
    botGroup.add(glassDome);

    // Facial Expression State (3 distinct expressions: 'round', 'happy', 'wink')
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentLookX = 0;
    let currentLookY = 0;
    let isHovered = false;
    let blinkAmount = 0; // 0 = open, 1 = closed
    let nextBlinkTime = performance.now() + 2600;
    let blinkState = 'open'; // 'open' | 'closing' | 'opening'
    let forcedMood = null; // null | 'round' | 'happy' | 'wink'
    let autoWinkUntil = 0;
    let nextAutoWinkTime = performance.now() + 7500;

    window.setLoloMood = (mood, durationMs = 0) => {
        forcedMood = mood;
        if (durationMs > 0) {
            setTimeout(() => {
                if (forcedMood === mood) forcedMood = null;
            }, durationMs);
        }
    };

    function drawRoundEye(ex, ey, eyeScaleY, lookX, lookY, hovered) {
        fctx.save();
        fctx.translate(ex, ey);
        fctx.scale(hovered ? 1.06 : 1.0, eyeScaleY * (hovered ? 1.06 : 1.0));

        // Outer orange LED glow
        fctx.shadowColor = '#ff7b00';
        fctx.shadowBlur = hovered ? 30 : 22;

        const grad = fctx.createRadialGradient(0, -10, 6, 0, 0, 52);
        grad.addColorStop(0, '#ffd15c');
        grad.addColorStop(0.55, '#ff8800');
        grad.addColorStop(1, '#ff4d00');

        // Gol gol circular LED eye
        fctx.beginPath();
        fctx.arc(0, 0, 46, 0, Math.PI * 2);
        fctx.fillStyle = grad;
        fctx.fill();

        // Expressive pupil tracking cursor inside the round eye
        if (eyeScaleY > 0.32) {
            fctx.shadowBlur = 0;
            const px = lookX * 13;
            const py = -lookY * 10;

            fctx.beginPath();
            fctx.arc(px, py, 19, 0, Math.PI * 2);
            fctx.fillStyle = '#180900';
            fctx.fill();

            // Cute glossy LED catchlight
            fctx.beginPath();
            fctx.arc(px - 7, py - 8, 6.5, 0, Math.PI * 2);
            fctx.fillStyle = 'rgba(255, 245, 210, 0.9)';
            fctx.fill();
        }
        fctx.restore();
    }

    function drawArchEye(ex, ey, eyeScaleY, hovered) {
        fctx.save();
        fctx.translate(ex, ey);
        fctx.scale(hovered ? 1.08 : 1.0, eyeScaleY * (hovered ? 1.08 : 1.0));

        fctx.shadowColor = '#ff7b00';
        fctx.shadowBlur = hovered ? 30 : 22;

        const grad = fctx.createLinearGradient(0, -52, 0, 36);
        grad.addColorStop(0, '#ffcc33');
        grad.addColorStop(0.5, '#ff8800');
        grad.addColorStop(1, '#ff5500');

        fctx.beginPath();
        fctx.arc(0, 12, 52, Math.PI * 1.06, Math.PI * 1.94, false);
        fctx.arc(0, 26, 26, Math.PI * 1.92, Math.PI * 1.08, true);
        fctx.closePath();
        fctx.fillStyle = grad;
        fctx.fill();

        if (eyeScaleY > 0.4) {
            fctx.shadowBlur = 0;
            fctx.beginPath();
            fctx.ellipse(-16, -22, 10, 4.5, -0.5, 0, Math.PI * 2);
            fctx.fillStyle = 'rgba(255, 245, 200, 0.72)';
            fctx.fill();
        }
        fctx.restore();
    }

    function drawFace(lookX, lookY, blink, hovered, now) {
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

        // Determine active expression among the 3 effects
        let mood = 'round';
        if (forcedMood) {
            mood = forcedMood;
        } else if (hovered) {
            mood = 'happy';
        } else if (now < autoWinkUntil) {
            mood = 'wink';
        }

        const ox = lookX * 22;
        const oy = -lookY * 16;
        const eyeScaleY = Math.max(0.08, 1 - blink * 0.92);
        const eyeY = cy - 22 + oy;
        const eyeOffsetX = 92;

        // Effect 1: 'round' (Gol Gol Eyes) | Effect 2: 'happy' (Arched ^ ^ Eyes) | Effect 3: 'wink' (Playful Wink)
        if (mood === 'happy') {
            drawArchEye(cx - eyeOffsetX + ox, eyeY + 4, eyeScaleY, hovered);
            drawArchEye(cx + eyeOffsetX + ox, eyeY + 4, eyeScaleY, hovered);
        } else if (mood === 'wink') {
            drawRoundEye(cx - eyeOffsetX + ox, eyeY, eyeScaleY, lookX, lookY, hovered);
            drawArchEye(cx + eyeOffsetX + ox, eyeY + 4, 1.0, hovered);
        } else {
            drawRoundEye(cx - eyeOffsetX + ox, eyeY, eyeScaleY, lookX, lookY, hovered);
            drawRoundEye(cx + eyeOffsetX + ox, eyeY, eyeScaleY, lookX, lookY, hovered);
        }

        // Cute glowing orange smile (adapts slightly to mood)
        fctx.save();
        fctx.translate(cx + ox * 0.85, cy + 76 + oy * 0.85);
        fctx.shadowColor = '#ff6a00';
        fctx.shadowBlur = hovered ? 22 : 16;

        const mouthGrad = fctx.createLinearGradient(0, -10, 0, 34);
        mouthGrad.addColorStop(0, '#ff9900');
        mouthGrad.addColorStop(1, '#ff4d00');

        fctx.beginPath();
        if (mood === 'happy') {
            // Big joyful open smile
            fctx.moveTo(-44, -6);
            fctx.quadraticCurveTo(0, -12, 44, -6);
            fctx.quadraticCurveTo(46, 36, 0, 38);
            fctx.quadraticCurveTo(-46, 36, -44, -6);
        } else if (mood === 'wink') {
            // Cute cheeky smirk/smile
            fctx.moveTo(-34, 0);
            fctx.quadraticCurveTo(4, 28, 38, -4);
            fctx.quadraticCurveTo(22, 32, -10, 26);
            fctx.quadraticCurveTo(-30, 20, -34, 0);
        } else {
            // Sweet friendly smile for gol gol eyes
            fctx.moveTo(-32, 0);
            fctx.quadraticCurveTo(0, 26, 32, 0);
            fctx.quadraticCurveTo(20, 30, 0, 30);
            fctx.quadraticCurveTo(-20, 30, -32, 0);
        }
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

        // Periodic playful wink
        if (!forcedMood && !isHovered && now >= nextAutoWinkTime) {
            autoWinkUntil = now + 1300;
            nextAutoWinkTime = now + 6500 + Math.random() * 4000;
        }

        drawFace(currentLookX, currentLookY, blinkAmount, isHovered, now);
        renderer.render(scene, camera);
    }

    drawFace(0, 0, 0, false, performance.now());
    requestAnimationFrame(animate);
})();
